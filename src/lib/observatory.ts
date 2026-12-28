import type { StockQuote } from '@/types/stocks'

export interface Reference {
  cap?: number
  asOf?: string
  earnings?: number
}

export function readReference(raw: string | undefined, now: number): Record<string, Reference> {
  if (!raw) return {}
  try {
    const data = JSON.parse(raw)
    const result: Record<string, Reference> = {}
    for (const [symbol, value] of Object.entries(data)) {
      if (!/^[A-Z.]{1,10}$/.test(symbol) || !value || typeof value !== 'object') continue
      const { cap, asOf, earnings } = value as Record<string, unknown>
      const entry: Reference = {}
      if (typeof cap === 'number' && Number.isFinite(cap) && cap > 0 && typeof asOf === 'string'
        && /^\d{4}-\d{2}-\d{2}$/.test(asOf) && Date.parse(asOf) <= now
        && new Date(asOf).toISOString().startsWith(asOf)) {
        entry.cap = cap
        entry.asOf = asOf
      }
      if (typeof earnings === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(earnings)
        && Date.parse(earnings) > now && new Date(earnings).toISOString().startsWith(earnings.slice(0,16))) {
        entry.earnings = Date.parse(earnings)
      }
      result[symbol] = entry
    }
    return result
  } catch { return {} }
}

export function summarizeTech(quotes: StockQuote[]) {
  const groups = new Map<string, number[]>()
  const equities = quotes.filter(q => q.sector !== 'Index' && Number.isFinite(q.changePercent))
  let up = 0, down = 0
  for (const q of equities) {
    if (q.changePercent > 0) up++
    if (q.changePercent < 0) down++
    const values = groups.get(q.sector) ?? []
    values.push(q.changePercent)
    groups.set(q.sector, values)
  }
  const sectors = Array.from(groups, ([name, values]) => ({
    name, mean: values.reduce((sum, n) => sum + n, 0) / values.length,
  }))
  return { equities, up, down, flat: equities.length - up - down, sectors }
}
