import test from 'node:test'
import assert from 'node:assert/strict'
import init from 'sql.js'
import { inspect, query } from '../src/database/engine.ts'
import { readOnly, formatSql, serialize, starters } from '../src/database/sql.ts'
import { preview, details } from '../src/database/browse.ts'
import { demoSql } from '../src/database/demo.ts'
import { maxRows } from '../src/database/types.ts'
const SQL = await init()
const db = new SQL.Database()
db.run(demoSql)
const schema = inspect(db)
test('single read statement only, including comments, CTEs and quoted function names', () => {
  for (const s of [
    'insert into x values(1)',
    'update x set y=0',
    'delete from x',
    'create table x(k)',
    'drop table x',
    'alter table x rename to y',
    'replace into x values(1)',
    'attach database 1 as x',
    'detach x',
    'pragma query_only=0',
    'select 1;-- x\ndelete from x',
    'with x as(select 1) delete from x',
    'select "load_extension"(1)',
    "select 'load_extension'('x')",
    'select load_extension /*…*/ (1)',
    'select 1\0;select 2',
    'vacuum into x',
    'select * from pragma_table_info(1)',
  ])
    assert.throws(() => readOnly(s), s)
  assert.equal(
    query(db, "-- ok\n with x as (select 'a;delete' as a) select a from x;").rows[0][0],
    'a;delete',
  )
  assert.throws(() => db.run('DELETE FROM catalog_item'), /readonly/i)
  assert.throws(() => query(db, 'SELECT missing_column FROM catalog_item'), /no such column/)
})
test('observed schema, PK, index, views and broken legacy view', () => {
  const d = new SQL.Database()
  d.run(
    'CREATE TABLE "old""table"(k INTEGER PRIMARY KEY,b TEXT); CREATE INDEX ix ON "old""table"(b); CREATE VIEW broken AS SELECT * FROM missing;',
  )
  const [rel, broken] = inspect(d)
  assert.equal(rel.columns[0].pk, 1)
  assert.equal(rel.columns[1].type, 'TEXT')
  assert.deepEqual(rel.indexes, ['ix'])
  assert.equal(rel.count, 0)
  assert.match(broken.error, /missing/)
  assert.equal(schema.find((r) => r.name === 'v_module_catalog').count, 6)
  for (const [, sql] of starters) assert.ok(query(db, sql).rows.length)
  d.close()
})
test('typed links, explicit multi-module relationships and bound filters', () => {
  const table = schema.find((r) => r.name === 'catalog_item')
  const find = (module, search) => {
    const { sql, params } = preview(schema, table, { module, search, sort: 1, desc: true, page: 0 })
    return query(db, sql, params)
  }
  const g = find('PDAT', 'c3ref')
  assert.equal(g.rows.length, 1)
  assert.equal(find('PRT', 'NumPy').rows.length, 1)
  assert.equal(find('PET', 'NumPy').rows.length, 0)
  assert.equal(find('', "x' OR 1=1 --").rows.length, 0)
  assert.throws(() => preview([table], table, { module: 'PDAT', search: '' }), /ownership/)
  const related = details(schema, g.columns, g.rows[0]).map((p) => [
    p.title,
    query(db, p.sql, p.params).rows.length,
  ])
  assert.deepEqual(Object.fromEntries(related), {
    catalog_item: 1,
    catalog_entry: 1,
    catalog_link: 2,
    catalog_item_module_link: 1,
    research_publication: 0,
  })
})
test('row and data limits, quoted literals, safe exports', () => {
  const g = query(db, 'WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq) SELECT n FROM seq')
  assert.equal(g.rows.length, maxRows)
  assert.ok(g.truncated)
  assert.throws(() => query(db, "select printf('%2100000s','x')"), /too large/)
  const s = formatSql("select 'where from; and' as x from catalog_item")
  assert.match(s, /'where from; and'/)
  const exportGrid = query(db, "select '=test' as a, 'a,b' as b, -2 as c")
  assert.equal(serialize(exportGrid, 'csv'), '"a","b","c"\r\n"\'=test","a,b","-2"')
  assert.deepEqual(JSON.parse(serialize(exportGrid, 'json')).rows, exportGrid.rows)
})
