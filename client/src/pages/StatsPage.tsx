import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { formatTokens } from '@/lib/routing'

type Range = '24h' | '7d' | '30d'
const RANGES: { key: Range; label: string }[] = [
  { key: '24h', label: '24 hours' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
]

interface Summary {
  totalRequests: number
  successRate: number
  totalInputTokens: number
  totalOutputTokens: number
  avgLatencyMs: number
}
interface Point { timestamp: string; requests: number; successCount: number; failureCount: number }
interface ModelRow {
  platform: string
  modelId: string
  providerId: string | number
  displayName: string
  requests: number
  successRate: number
  avgLatencyMs: number
  totalInputTokens: number
  totalOutputTokens: number
}

const pad = (n: number) => String(n).padStart(2, '0')

// The API returns only buckets that had traffic; fill the quiet ones with zero.
function fill(points: Point[], range: Range) {
  const hourly = range === '24h'
  const count = hourly ? 24 : range === '7d' ? 7 : 30
  const found = new Map(points.map(p => [p.timestamp, p]))
  return Array.from({ length: count }, (_, i) => {
    const d = new Date()
    if (hourly) d.setHours(d.getHours() - (count - 1 - i))
    else d.setDate(d.getDate() - (count - 1 - i))
    const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    const key = hourly ? `${day}T${pad(d.getHours())}:00:00` : day
    const label = hourly ? `${pad(d.getHours())}:00` : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
    const p = found.get(key)
    return { key, label, ok: p?.successCount ?? 0, failed: p?.failureCount ?? 0 }
  })
}

export default function StatsPage() {
  const [range, setRange] = useState<Range>('7d')
  const live = { refetchInterval: 15_000 }
  const summary = useQuery<Summary>({ queryKey: ['stats', 'summary', range], queryFn: () => apiFetch(`/api/analytics/summary?range=${range}`), ...live })
  const timeline = useQuery<Point[]>({
    queryKey: ['stats', 'timeline', range],
    queryFn: () => apiFetch(`/api/analytics/timeline?range=${range}&tzOffset=${-new Date().getTimezoneOffset()}`),
    ...live,
  })
  const models = useQuery<ModelRow[]>({ queryKey: ['stats', 'models', range], queryFn: () => apiFetch(`/api/analytics/by-model?range=${range}`), ...live })

  const s = summary.data
  const bars = fill(timeline.data ?? [], range)
  const peak = Math.max(1, ...bars.map(b => b.ok + b.failed))
  const top = (models.data ?? []).slice(0, 8)
  const most = Math.max(1, ...top.map(m => m.requests))
  const empty = s?.totalRequests === 0

  const cards = [
    { label: 'Requests', value: s ? s.totalRequests.toLocaleString() : '–' },
    { label: 'Success rate', value: s && !empty ? `${s.successRate}%` : '–' },
    { label: 'Tokens used', value: s ? formatTokens(s.totalInputTokens + s.totalOutputTokens) : '–' },
    { label: 'Average reply time', value: s && !empty ? `${(s.avgLatencyMs / 1000).toFixed(1)}s` : '–' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">How your AI is doing</h1>
          <p className="text-sm text-muted-foreground">Updates every 15 seconds.</p>
        </div>
        <div className="inline-flex gap-1 rounded-xl border bg-card p-1">
          {RANGES.map(r => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              aria-pressed={range === r.key}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${range === r.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {(summary.isError || timeline.isError || models.isError) && (
        <p role="alert" className="text-sm text-destructive">Couldn't load stats. Retrying shortly.</p>
      )}

      {empty && (
        <section className="rounded-3xl border bg-card p-5 text-sm">
          No requests in this period. <Link to="/keys" className="font-semibold text-primary underline">Add a provider key</Link>, then{' '}
          <Link to="/playground" className="font-semibold text-primary underline">send a message</Link>.
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(c => (
          <section key={c.label} className="rounded-3xl border bg-card p-5 transition-transform hover:-translate-y-0.5">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{c.value}</p>
          </section>
        ))}
      </div>

      <section className="rounded-3xl border bg-card p-5">
        <div className="mb-4 flex items-center gap-4 text-xs text-muted-foreground">
          <h2 className="me-auto text-sm font-semibold text-foreground">Requests over time</h2>
          <span className="flex items-center gap-1.5"><i className="size-2 rounded-sm bg-primary" />Succeeded</span>
          <span className="flex items-center gap-1.5"><i className="size-2 rounded-sm bg-destructive" />Failed</span>
        </div>
        <div className="flex h-40 items-end gap-1">
          {bars.map(b => (
            <div key={b.key} title={`${b.label}: ${b.ok} succeeded, ${b.failed} failed`} className="flex h-full flex-1 flex-col justify-end rounded hover:bg-muted">
              <div className="rounded-t bg-destructive transition-all duration-500" style={{ height: `${(b.failed / peak) * 100}%` }} />
              <div className="bg-primary transition-all duration-500" style={{ height: `${(b.ok / peak) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>{bars[0]?.label}</span>
          <span>{bars[bars.length - 1]?.label}</span>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <h2 className="mb-4 text-sm font-semibold">Most used models</h2>
        {top.length === 0 && <p className="text-sm text-muted-foreground">Nothing to show yet.</p>}
        <ul className="space-y-4">
          {top.map(m => (
            <li key={`${m.platform}:${m.providerId}:${m.modelId}`}>
              <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
                <span className="font-medium">{m.displayName}</span>
                <span className="text-xs text-muted-foreground">{m.platform}</span>
                <span className="ms-auto text-xs text-muted-foreground tabular-nums">
                  {m.requests} requests · {m.successRate}% ok · {formatTokens(m.totalInputTokens + m.totalOutputTokens)} tokens · {(m.avgLatencyMs / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${(m.requests / most) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
