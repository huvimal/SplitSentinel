import { audit, effect, type Audit, type Effect, type Row } from './engine/audit'

export type Job = { id: number; train: Row[]; test: Row[]; least: number }
export type Done = { id: number; audit: Audit; effect: Effect | null }
onmessage = ({ data: { id, train, test, least } }: MessageEvent<Job>) => { const a = audit(train, test, least); postMessage({ id, audit: a, effect: effect(train, test, a.leaked) } satisfies Done) }
