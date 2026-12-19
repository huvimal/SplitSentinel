import { clean, closest, type Match } from './near'

export interface Row { text: string; label: string; group: string }
export interface Audit {
  exact: Match[]; near: Match[]; /** Closest match has another label. */ conflict: Match[]
  groups: { name: string; train: number; test: number }[]
  repeats: { train: number; test: number }; /** Same text, several labels, inside the training set. */ unsure: { text: string; labels: string[] }[]
  leaked: Set<number>
}

const repeated = (rows: Row[]) => rows.length - new Set(rows.map((r) => clean(r.text))).size

export function audit(train: Row[], test: Row[], least: number): Audit {
  const found = closest(train.map((r) => r.text), test.map((r) => r.text), least)
  const exact: Match[] = [], near: Match[] = []
  for (const m of found) (clean(train[m.left]!.text) === clean(test[m.right]!.text) ? exact : near).push(m)
  near.sort((a, b) => b.score - a.score)
  const known = new Map<string, number>(), shared = new Map<string, { train: number; test: number }>()
  for (const r of train) if (r.group) known.set(r.group, (known.get(r.group) ?? 0) + 1)
  const leaked = new Set(found.map((m) => m.right))
  test.forEach((r, i) => {
    const n = r.group ? known.get(r.group) : undefined
    if (!n) return
    leaked.add(i)
    const g = shared.get(r.group) ?? { train: n, test: 0 }
    g.test++; shared.set(r.group, g)
  })
  const labels = new Map<string, Set<string>>()
  for (const r of train) if (r.label) { const k = clean(r.text), s = labels.get(k); if (s) s.add(r.label); else labels.set(k, new Set([r.label])) }
  return {
    exact, near, leaked, conflict: found.filter((m) => train[m.left]!.label && test[m.right]!.label && train[m.left]!.label !== test[m.right]!.label).sort((a, b) => b.score - a.score),
    groups: [...shared].map(([name, g]) => ({ name, ...g })).sort((a, b) => b.test - a.test),
    repeats: { train: repeated(train), test: repeated(test) },
    unsure: [...labels].filter(([, s]) => s.size > 1).map(([text, s]) => ({ text, labels: [...s] })),
  }
}

/** A small naive Bayes classifier on words and word pairs. Good enough to see whether leaked rows make a test easier. */
export function predict(train: Row[], test: Row[]): boolean[] {
  const features = (t: string) => { const w = clean(t).split(' '); return [...new Set([...w, ...w.slice(1).map((x, i) => `${w[i]} ${x}`)])] }
  const classes = new Map<string, { rows: number; total: number; counts: Map<string, number> }>(), all = new Set<string>()
  for (const r of train) {
    let c = classes.get(r.label)
    if (!c) classes.set(r.label, (c = { rows: 0, total: 0, counts: new Map() }))
    c.rows++
    for (const f of features(r.text)) { c.counts.set(f, (c.counts.get(f) ?? 0) + 1); c.total++; all.add(f) }
  }
  const smooth = 0.1, list = [...classes].map(([label, c]) => ({ label, prior: Math.log(c.rows / train.length), base: Math.log(c.total + smooth * all.size), counts: c.counts }))
  return test.map((r) => {
    const seen = features(r.text).filter((f) => all.has(f))
    let best = '', top = -Infinity
    for (const c of list) { let s = c.prior; for (const f of seen) s += Math.log((c.counts.get(f) ?? 0) + smooth) - c.base; if (s > top) { top = s; best = c.label } }
    return best === r.label
  })
}

export interface Effect { whole: number; clean: number; leaked: number; cleanRows: number; leakedRows: number }
/** Accuracy on all test rows, on those without a twin in training, and on the leaked ones. */
export function effect(train: Row[], test: Row[], leaked: Set<number>): Effect | null {
  if (!leaked.size || leaked.size === test.length || new Set(train.map((r) => r.label).filter(Boolean)).size < 2 || test.some((r) => !r.label)) return null
  const right = predict(train, test), share = (of: boolean[]) => of.filter(Boolean).length / of.length
  return { whole: share(right), clean: share(right.filter((_, i) => !leaked.has(i))), leaked: share(right.filter((_, i) => leaked.has(i))), cleanRows: test.length - leaked.size, leakedRows: leaked.size }
}
