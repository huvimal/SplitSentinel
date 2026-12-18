/** Finds texts that say almost the same thing without comparing every pair: MinHash signatures in bands, then an exact check. */
export const clean = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Word pairs and single words. Short sentences would have too few word triples to compare. */
export function shingles(text: string): Set<number> {
  const words = clean(text).split(' ').filter(Boolean), out = new Set<number>()
  words.forEach((w, i) => { out.add(hash(w)); if (i) out.add(hash(`${words[i - 1]} ${w}`)) })
  return out
}
export function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12
  return h >>> 0
}
export function jaccard(a: Set<number>, b: Set<number>): number {
  const [small, large] = a.size < b.size ? [a, b] : [b, a]
  let both = 0
  for (const x of small) if (large.has(x)) both++
  return a.size + b.size ? both / (a.size + b.size - both) : 0
}

const ROWS = 3, BANDS = 40, MIXES = Array.from({ length: ROWS * BANDS }, (_, i) => [hash(`a${i}`) | 1, hash(`b${i}`)] as const)
/** With 40 bands of 3, a pair that shares 60% is found 99.995% of the time and one that shares 40% about 93%. */
function bands(set: Set<number>): string[] {
  const low = MIXES.map(([a, b]) => { let m = 0xffffffff; for (const x of set) { let h = Math.imul(x ^ b, a) >>> 0; h = (h ^ (h >>> 15)) >>> 0; if (h < m) m = h } return m })
  return Array.from({ length: BANDS }, (_, i) => `${i}:${low.slice(i * ROWS, i * ROWS + ROWS).join(',')}`)
}

export interface Match { left: number; right: number; score: number }

/** For every text on the right, its closest text on the left, when they share at least `least` of their words. */
export function closest(left: string[], right: string[], least: number): Match[] {
  const a = left.map(shingles), b = right.map(shingles), shelf = new Map<string, number[]>()
  a.forEach((set, i) => { if (set.size) for (const k of bands(set)) { const s = shelf.get(k); if (s) s.push(i); else shelf.set(k, [i]) } })
  return b.flatMap((set, right) => {
    if (!set.size) return []
    const seen = new Set<number>()
    let best: Match | null = null
    for (const k of bands(set)) for (const i of shelf.get(k) ?? []) {
      if (seen.has(i)) continue
      seen.add(i)
      const score = jaccard(a[i]!, set)
      if (score >= least && (!best || score > best.score)) best = { left: i, right, score }
    }
    return best ? [best] : []
  })
}
