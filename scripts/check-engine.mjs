import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
const revision = '14fa9be15081eda789a6e4d953df6e3b4c42f902'
const paths = [
  'LICENSE',
  'src/research-contract.ts',
  'src/dsh-alpha/factor.ts',
  'src/dsh-ml/metrics.ts',
  'src/dsh-ml/factor-corr.ts',
  'src/dsh-risk/risk.ts',
  'src/dsh-risk/options.ts',
  'src/dsh-risk/bond.ts',
  'src/dsh-execution/fund.ts',
]
for (const path of paths) {
  const source = execFileSync('git', ['-C', resolve(process.argv[2]), 'show', revision + ':' + path])
  const local = readFileSync('src/core/' + path.replace(/^src\//, ''))
  if (source.toString().replaceAll('\r\n', '\n') !== local.toString().replaceAll('\r\n', '\n'))
    throw Error(path)
}
console.log('Verified', paths.length, 'core inputs at', revision)
