import type { Database } from 'sql.js'
import { RESOURCES } from '../ide/catalog.ts'

// Synthetic records loaded into an isolated SQLite database only on explicit request.
export const demoSql = `
CREATE TABLE catalog_item(item_id TEXT PRIMARY KEY,display_name TEXT,item_type TEXT,canonical_url TEXT);
CREATE TABLE catalog_item_module_link(item_id TEXT,module_key TEXT,PRIMARY KEY(item_id,module_key));
CREATE TABLE catalog_entry(item_id TEXT,code_license TEXT,integration_status TEXT,runtime_status TEXT,observed_at TEXT,source_url TEXT);
CREATE TABLE catalog_link(item_id TEXT,link_type TEXT,label TEXT,url TEXT);
CREATE TABLE research_publication(item_id TEXT,title TEXT,publication_year INTEGER);
CREATE TABLE module_release(module_key TEXT,version TEXT,release_status TEXT);
CREATE TABLE contribution_record(contributor_login TEXT,contribution_title TEXT,merged_at TEXT);
INSERT INTO catalog_item VALUES
 ('a','SQLite','Database','https://sqlite.org/'),
 ('b','Factor research example','Paper','https://arxiv.org/'),
 ('c','NumPy','Package','https://pypi.org/project/numpy/'),
 ('d','SciPy','Library','https://scipy.org/'),
 ('e','DSH Quant','Repository','https://github.com/pengpengyi92/dsh-quant');
INSERT INTO catalog_item_module_link VALUES ('a','PDAT'),('b','PAAT'),('c','PCPT'),('d','PRT'),('e','PET'),('c','PRT');
INSERT INTO catalog_entry SELECT item_id,'UNREVIEWED','DEMO','NOT_RUN','2026-01-01',canonical_url FROM catalog_item;
INSERT INTO catalog_link SELECT item_id,'OFFICIAL_WEBSITE',display_name,canonical_url FROM catalog_item;
INSERT INTO catalog_link VALUES ('a','API_DOCUMENTATION','SQLite API','https://sqlite.org/c3ref/intro.html'),('c','PACKAGE','PyPI','https://pypi.org/project/numpy/'),('e','REPOSITORY','GitHub','https://github.com/pengpengyi92/dsh-quant');
INSERT INTO research_publication VALUES ('b','Factor research example',2026);
INSERT INTO module_release VALUES ('PDAT','demo','EXAMPLE');
INSERT INTO contribution_record VALUES ('demo-user','Example contribution','2026-01-01');
CREATE VIEW v_module_catalog AS SELECT * FROM catalog_item JOIN catalog_item_module_link USING(item_id);
CREATE VIEW v_module_catalog_links AS SELECT * FROM v_module_catalog JOIN catalog_link USING(item_id);
CREATE VIEW v_module_research_papers AS SELECT * FROM research_publication JOIN catalog_item_module_link USING(item_id);
CREATE VIEW v_contribution_history AS SELECT * FROM contribution_record;
`

// Preserve the public snapshot and its "resources" queries in the opt-in demo.
// No part of this function runs against an imported file.
export function loadDemo(db: Database) {
  db.run(demoSql)
  db.run(`ALTER TABLE catalog_item ADD COLUMN description TEXT;
    CREATE TABLE resources(name TEXT,module_key TEXT,category TEXT,status TEXT,url TEXT);`)
  for (const r of RESOURCES) {
    const url = r.links[0]?.url ?? null
    db.run('INSERT INTO resources VALUES(?,?,?,?,?)', [r.name, r.module, r.category, r.status, url])
    db.run('INSERT INTO catalog_item VALUES(?,?,?,?,?)', [r.id, r.name, r.category, url, r.description])
    db.run('INSERT INTO catalog_item_module_link VALUES(?,?)', [r.id, r.module])
    db.run('INSERT INTO catalog_entry VALUES(?,?,?,?,?,?)', [
      r.id,
      'UNREVIEWED',
      r.status,
      'NOT_RUN',
      null,
      url,
    ])
    if (r.category === 'Academic Paper')
      db.run('INSERT INTO research_publication VALUES(?,?,NULL)', [r.id, r.name])
    for (const link of r.links)
      db.run('INSERT INTO catalog_link VALUES(?,?,?,?)', [r.id, link.type, link.label, link.url])
  }
}
