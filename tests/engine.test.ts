import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { guess, rowsOf } from '../src/columns'
import { audit, effect, predict, type Row } from '../src/engine/audit'
import { closest, jaccard, shingles } from '../src/engine/near'
import { parseTable } from '../src/table'

const row = (text: string, label = 'a', group = ''): Row => ({ text, label, group })

describe('near', () => {
  test('case, punctuation, spacing and accent form do not matter', () => expect(closest(['Mất thẻ, phải làm sao?'], ['mất thẻ phải làm  SAO'.normalize('NFD')], 0.99)).toEqual([{ left: 0, right: 0, score: 1 }]))
  test('the closest of several is chosen', () => expect(closest(['a b c d e', 'a b c d e f', 'x y'], ['a b c d e f g'], 0.5)[0]!.left).toBe(1))
  test('different and empty texts do not match', () => expect(closest(['one two', ''], ['three four', '', '!!!'], 0.5)).toEqual([]))
  test('the search finds what comparing every pair finds', () => {
    let seed = 1; const r = (n: number) => (seed = (seed * 48271) % 2147483647) % n, make = () => Array.from({ length: 4 + r(8) }, () => `w${r(40)}`).join(' ')
    const left = Array.from({ length: 300 }, make), right = left.slice(0, 80).map((t) => `${t} w${r(40)}`), a = left.map(shingles)
    expect(closest(left, right, 0.6).length).toBe(right.filter((t) => a.some((x) => jaccard(x, shingles(t)) >= 0.6)).length)
  })
})

describe('audit', () => {
  const train = [row('where is my order', 'ship', 'u1'), row('where is my order', 'lost', 'u1'), row('refund please now thanks', 'money', 'u2')]
  const test1 = [row('Where is my order?', 'ship', 'u9'), row('something new entirely', 'ship', 'u2'), row('fresh words here', 'ship', '')]
  const a = audit(train, test1, 0.8)
  test('finds equal rows, shared sources and unsure labels', () => { expect(a.exact).toHaveLength(1); expect(a.groups).toEqual([{ name: 'u2', train: 1, test: 1 }]); expect([...a.leaked].sort()).toEqual([0, 1]); expect(a.unsure[0]!.labels).toEqual(['ship', 'lost']); expect(a.repeats).toEqual({ train: 1, test: 0 }) })
  test('rows without a source never share one', () => expect(audit([row('a b c')], [row('d e f')], 0.8).leaked.size).toBe(0))
})

test('the classifier learns, and the effect needs labels and clean rows', () => {
  const train = [...Array(5)].flatMap((_, i) => [row(`pay card bill ${i}`, 'money'), row(`ship box late ${i}`, 'ship')])
  expect(predict(train, [row('card bill', 'money'), row('late box', 'ship')])).toEqual([true, true])
  expect(effect(train, [row('card bill', 'money'), row('late box', 'ship')], new Set([0]))).toMatchObject({ whole: 1, clean: 1, leaked: 1, cleanRows: 1 })
  expect(effect(train, [row('x', '')], new Set())).toBeNull()
})

describe('files', () => {
  test('quotes, line breaks and semicolons', () => expect(parseTable('\ufefftext;y\r\n"a;""b""\nc";1\r\n\r\n', 'x.csv')).toEqual({ name: 'x', columns: ['text', 'y'], rows: [['a;"b"\nc', '1']] }))
  test('json, json lines and text', () => { expect(parseTable('[{"t":"a","n":1},{"t":"b"}]', 'x.json').rows).toEqual([['a', '1'], ['b', '']]); expect(parseTable('{"t":"a"}\n{"t":"b"}', 'x.jsonl').rows).toHaveLength(2); expect(parseTable('a\n\nb', 'x.txt').rows).toEqual([['a'], ['b']]) })
  test('refuses what is not a table', () => { expect(() => parseTable('', 'x.csv')).toThrow(); expect(() => parseTable('{bad', 'x.json')).toThrow(); expect(() => parseTable('a\0b', 'x.csv')).toThrow() })
  test('the sample holds the planted leaks and no others', () => {
    const [train, test1] = ['train', 'test'].map((n) => parseTable(readFileSync(`public/${n}.csv`, 'utf8'), `${n}.csv`)) as [ReturnType<typeof parseTable>, ReturnType<typeof parseTable>], c = guess(train, test1)
    expect(c).toEqual({ text: 'text', label: 'label', group: 'customer_id' })
    const a = audit(rowsOf(train, c), rowsOf(test1, c), 0.8)
    expect(a.exact).toHaveLength(6); expect(a.near.length).toBeGreaterThanOrEqual(3); expect(a.groups).toHaveLength(2); expect(a.unsure).toHaveLength(1)
  })
})
