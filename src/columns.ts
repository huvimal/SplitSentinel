import type { Row } from './engine/audit'
import type { Table } from './table'

export interface Columns { text: string; label: string; group: string }

/** Guesses which column holds the text, the label and the source of a row. The person can change it. */
export function guess(train: Table, test: Table): Columns {
  const shared = train.columns.filter((c) => test.columns.includes(c)), all = shared.length ? shared : train.columns
  const look = all.map((name) => { const at = train.columns.indexOf(name), v = train.rows.slice(0, 2000).map((r) => r[at]!); return { name, length: v.reduce((n, x) => n + x.length, 0) / v.length, kinds: new Set(v).size, n: v.length } })
  const text = [...look].sort((a, b) => b.length - a.length)[0]?.name ?? ''
  const group = look.find((c) => c.name !== text && /(?:user|customer|session|source|document|doc|group|author|patient|khách|nguồn)(?:_?id)?$/i.test(c.name))?.name ?? ''
  const label = look.find((c) => c.name !== text && c.name !== group && /^(?:label|intent|category|class|target|nhãn|loại)$/i.test(c.name))?.name ?? look.find((c) => c.name !== text && c.name !== group && c.kinds > 1 && c.kinds < Math.max(3, c.n / 4))?.name ?? ''
  return { text, label, group }
}
export function rowsOf(t: Table, c: Columns): Row[] {
  const [x, y, g] = [c.text, c.label, c.group].map((n) => t.columns.indexOf(n)) as [number, number, number]
  return t.rows.map((r) => ({ text: r[x] ?? '', label: r[y] ?? '', group: (r[g] ?? '').trim() }))
}
