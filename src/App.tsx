import { useEffect, useMemo, useRef, useState } from 'react'
import type { Done, Job } from './audit.worker'
import { guess, rowsOf, type Columns } from './columns'
import type { Audit, Row } from './engine/audit'
import { texts, type Lang } from './i18n'
import { parseTable, save, type Table } from './table'

type Side = 'train' | 'test'
type T = (typeof texts)['vi']
const firstLang = (): Lang => ((new URLSearchParams(location.search).get('lang') ?? navigator.language).startsWith('en') ? 'en' : 'vi')

export default function App() {
  const [lang, setLang] = useState(firstLang), t = texts[lang]
  const [tables, setTables] = useState<Record<Side, Table | null>>({ train: null, test: null })
  const [columns, setColumns] = useState<Columns>({ text: '', label: '', group: '' }), [least, setLeast] = useState(0.8)
  const [done, setDone] = useState<Done | null>(null), [problem, setProblem] = useState(false), [busy, setBusy] = useState(false)
  const worker = useRef<Worker | null>(null), job = useRef(0)

  useEffect(() => { document.documentElement.lang = lang; document.title = `SplitSentinel: ${t.title}` }, [lang, t])
  useEffect(() => {
    const w = new Worker(new URL('./audit.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }: MessageEvent<Done>) => { if (data.id === job.current) { setDone(data); setBusy(false) } }
    worker.current = w
    return () => w.terminate()
  }, [])
  const both = (next: Record<Side, Table | null>) => { setTables(next); setDone(null); if (next.train && next.test) setColumns(guess(next.train, next.test)) }
  const load = async () => {
    const [train, test] = await Promise.all((['train', 'test'] as const).map(async (n) => parseTable(await (await fetch(`./${n}.csv`)).text(), `${n}.csv`)))
    both({ train: train!, test: test! })
  }
  const started = useRef(false)
  useEffect(() => { if (!started.current) { started.current = true; void load().catch(() => setProblem(true)) } }, [])

  const rows = useMemo(() => tables.train && tables.test && columns.text ? { train: rowsOf(tables.train, columns), test: rowsOf(tables.test, columns) } : null, [tables, columns])
  useEffect(() => { if (!rows) return; setBusy(true); worker.current!.postMessage({ id: ++job.current, ...rows, least } satisfies Job) }, [rows, least])

  const open = async (side: Side, file?: File) => {
    if (!file) return
    try { if (file.size > 60e6) throw new Error(); both({ ...tables, [side]: parseTable(await file.text(), file.name) }); setProblem(false) } catch { setProblem(true) }
  }
  const names = tables.train && tables.test ? tables.train.columns.filter((c) => tables.test!.columns.includes(c)) : []
  const a = done?.audit

  return (
    <div>
      <header>
        <div className="bar"><strong>SplitSentinel</strong><button className="link" lang={t.switchTo} onClick={() => setLang(t.switchTo)}>{t.switch}</button></div>
        <h1>{t.title}</h1><p className="lead">{t.lead}</p>
      </header>
      <section className="split">
        <Half side="train" table={tables.train} t={t} onFile={(f) => void open('train', f)} />
        <div className="gap" aria-live="polite">{rows && a && <Threads audit={a} train={rows.train.length} test={rows.test.length} />}
          <p className={a?.leaked.size ? 'verdict bad' : 'verdict'}>{busy || !a || !rows ? t.working : a.leaked.size ? t.leaks(t.n(a.leaked.size), t.p(a.leaked.size / rows.test.length)) : t.clean}</p></div>
        <Half side="test" table={tables.test} t={t} onFile={(f) => void open('test', f)} />
      </section>
      {problem && <p role="alert" className="problem">{t.problem}</p>}
      <main>
        <form className="settings" onSubmit={(e) => e.preventDefault()}>
          {(['text', 'label', 'group'] as const).map((k) => <label key={k}>{t[k]}<select value={columns[k]} onChange={(e) => setColumns({ ...columns, [k]: e.target.value })}>{k !== 'text' && <option value="">{t.none}</option>}{names.map((c) => <option key={c}>{c}</option>)}</select></label>)}
          <label>{t.least} <b>{t.p(least)}</b><input type="range" min="0.5" max="0.95" step="0.05" value={least} onChange={(e) => setLeast(+e.target.value)} /></label>
        </form>
        {a && rows && <Report a={a} effect={done.effect} rows={rows} test={tables.test!} t={t} />}
        <footer><p>{t.private} <button className="link" onClick={() => void load()}>{t.sample}</button></p><a href="https://github.com/huvimal/SplitSentinel">{t.code}</a></footer>
      </main>
    </div>
  )
}

function Half({ side, table, t, onFile }: { side: Side; table: Table | null; t: T; onFile: (f?: File) => void }) {
  const input = useRef<HTMLInputElement>(null), [over, setOver] = useState(false)
  return (
    <div className={`half ${side}${over ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files[0]) }}>
      <h2>{t[side]}</h2><p>{table ? <><b>{table.name}</b><br />{t.rows(t.n(table.rows.length))}</> : t.drop}</p>
      <button onClick={() => input.current!.click()}>{t.open}</button><input ref={input} data-testid={side} type="file" hidden accept=".csv,.tsv,.json,.jsonl,.txt" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}

/** A thread for every leaked row, from its place in the training file to its place in the test file. */
function Threads({ audit, train, test }: { audit: Audit; train: number; test: number }) {
  const pairs = [...audit.exact, ...audit.near], step = Math.max(1, Math.ceil(pairs.length / 160))
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{pairs.filter((_, i) => i % step === 0).map((m) => { const y1 = (100 * (m.left + 0.5)) / train, y2 = (100 * (m.right + 0.5)) / test; return <path key={m.right} d={`M0 ${y1}C50 ${y1} 50 ${y2} 100 ${y2}`} /> })}</svg>
}

function Report({ a, effect, rows, test, t }: { a: Audit; effect: Done['effect']; rows: Record<Side, Row[]>; test: Table; t: T }) {
  const extra = [a.repeats.train && t.repTrain(t.n(a.repeats.train)), a.repeats.test && t.repTest(t.n(a.repeats.test)), a.unsure.length && t.unsure(t.n(a.unsure.length))].filter((x): x is string => !!x)
  const list = () => [['kind', 'shared', 'train_row', 'train_text', 'train_label', 'test_row', 'test_text', 'test_label'], ...(['exact', 'near'] as const).flatMap((k) => a[k].map((m) => { const l = rows.train[m.left]!, r = rows.test[m.right]!; return [k, m.score.toFixed(2), m.left + 1, l.text, l.label, m.right + 1, r.text, r.label] }))]
  return <>
    {a.leaked.size > 0 && <p className="saves"><button className="solid" onClick={() => save(`${test.name}-clean.csv`, [test.columns, ...test.rows.filter((_, i) => !a.leaked.has(i))])}>{t.save}</button><button onClick={() => save('leaked-rows.csv', list())}>{t.report}</button></p>}
    {(['exact', 'near'] as const).map((k) => a[k].length > 0 && <Pairs key={k} title={t.why[k]} hint={t.whyHint[k]} list={a[k]} rows={rows} t={t} showScore={k === 'near'} />)}
    {a.groups.length > 0 && <section><h2>{t.why.group} <span>{t.n(a.groups.length)}</span></h2><p className="hint">{t.whyHint.group}</p><ul className="groups">{a.groups.slice(0, 12).map((g) => <li key={g.name}><b>{g.name}</b> {t.groupRow(t.n(g.train), t.n(g.test))}</li>)}</ul></section>}
    <section className="effect"><h2>{t.effect}</h2>{effect ? <><p className="hint">{t.effectHint}</p><dl>{([['whole', effect.whole, effect.cleanRows + effect.leakedRows], ['cleaned', effect.clean, effect.cleanRows], ['leaked', effect.leaked, effect.leakedRows]] as const).map(([k, v, n]) => <div key={k}><dt>{t[k]} <small>{t.rows(t.n(n))}</small></dt><dd><span className="meter"><span style={{ width: `${v * 100}%` }} /></span>{t.p(v)}</dd></div>)}</dl></> : <p className="hint">{rows.test.some((r) => !r.label) ? t.noEffect : t.clean}</p>}</section>
    <section><h2>{t.also}</h2>{extra.length ? <ul className="extra">{extra.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="hint">{t.nothing}</p>}</section>
  </>
}

function Pairs({ title, hint, list, rows, t, showScore }: { title: string; hint: string; list: Audit['exact']; rows: Record<Side, Row[]>; t: T; showScore: boolean }) {
  const [limit, setLimit] = useState(5)
  return <section><h2>{title} <span>{t.n(list.length)}</span></h2><p className="hint">{hint}</p>
    <ol className="pairs">{list.slice(0, limit).map((m) => { const l = rows.train[m.left]!, r = rows.test[m.right]!; return <li key={m.right}>
      <p className="left">{l.text}<small>{l.label}</small></p><p className="mid">{showScore && t.shares(t.p(m.score))}{l.label !== r.label && <em>{t.differ}</em>}</p><p className="right">{r.text}<small>{r.label}</small></p></li> })}</ol>
    {list.length > limit && <button className="link" onClick={() => setLimit(limit + 20)}>{t.more}</button>}</section>
}
