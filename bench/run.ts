/** Audits five public datasets, and checks how many close pairs the fast search misses against comparing every pair. */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { audit, effect, type Row } from '../src/engine/audit'
import { closest, jaccard, shingles } from '../src/engine/near'

const root = process.env.DATASETS ?? join(import.meta.dirname, 'cache')
const get = (repo: string, file: string) => {
  const dir = join(root, repo.split('/')[1]!)
  if (!existsSync(dir)) execFileSync('git', ['clone', '-q', '--depth', '1', `https://github.com/${repo}`, dir], { stdio: 'inherit' })
  return readFileSync(join(dir, file), 'utf8').replace(/\r/g, '').trim()
}
const pairs = (repo: string, dir: string, part: string): Row[] => { const label = get(repo, `${dir}/${part}/label`).split('\n'); return get(repo, `${dir}/${part}/seq.in`).split('\n').map((text, i) => ({ text, label: label[i]!, group: '' })) }
const banking = (part: string): Row[] => get('PolyAI-LDN/task-specific-datasets', `banking_data/${part}.csv`).split(/\n(?=[^\n]*,[\w?]+(?:\n|$))/).slice(1).map((l) => { const i = l.lastIndexOf(','); return { text: l.slice(0, i).replace(/^"|"$/g, ''), label: l.slice(i + 1), group: '' } })
const clinc = JSON.parse(get('clinc/oos-eval', 'data/data_full.json')) as Record<string, [string, string][]>
const rows = (part: string): Row[] => clinc[part]!.map(([text, label]) => ({ text, label, group: '' }))

const sets: [string, Row[], Row[]][] = [
  ['Banking77', banking('train'), banking('test')], ['CLINC150', rows('train'), rows('test')],
  ['ATIS', pairs('MiuLab/SlotGated-SLU', 'data/atis', 'train'), pairs('MiuLab/SlotGated-SLU', 'data/atis', 'test')],
  ['SNIPS', pairs('MiuLab/SlotGated-SLU', 'data/snips', 'train'), pairs('MiuLab/SlotGated-SLU', 'data/snips', 'test')],
  ['PhoATIS (Vietnamese)', pairs('VinAIResearch/JointIDSF', 'PhoATIS/syllable-level', 'train'), pairs('VinAIResearch/JointIDSF', 'PhoATIS/syllable-level', 'test')],
]
const LEAST = 0.8, pc = (x: number) => `${(100 * x).toFixed(1)}%`, table: string[] = [], recall: string[] = []
for (const [name, train, test] of sets) {
  const start = performance.now(), a = audit(train, test, LEAST), took = performance.now() - start, e = effect(train, test, a.leaked)
  table.push(`| ${name} | ${train.length.toLocaleString('en')} | ${test.length.toLocaleString('en')} | ${a.exact.length} | ${a.near.length} | ${pc(a.leaked.size / test.length)} | ${a.conflict.length} | ${e ? `${pc(e.whole)} → ${pc(e.clean)}` : 'n/a'} | ${(took / 1000).toFixed(1)} s |`)
  const left = train.map((r) => shingles(r.text)), right = test.map((r) => shingles(r.text))
  for (const least of [0.6, 0.8]) {
    const want = right.filter((b) => b.size && left.some((x) => jaccard(x, b) >= least)).length, got = closest(train.map((r) => r.text), test.map((r) => r.text), least).length
    recall.push(`| ${name} | ${least * 100}% | ${want} | ${got} |`)
  }
}
const report = `# Results

## Leaks in five public datasets

A test row counts as leaked when a training row is equal after removing case and punctuation, or shares at least ${LEAST * 100}% of its words and word pairs. The last accuracy is measured on the test rows that did not leak, with a small naive Bayes classifier.

| Dataset | Train rows | Test rows | Equal | Nearly equal | Leaked | Closest twin has another label | Accuracy, all → clean | Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${table.join('\n')}

## Does the fast search miss anything?

Test rows with a close training row, found by comparing every pair and by the app.

| Dataset | Shared words | All pairs | App |
| --- | ---: | ---: | ---: |
${recall.join('\n')}
`
console.log(report)
if (process.argv.includes('--save')) writeFileSync(new URL('../reports/benchmark.md', import.meta.url), report)
