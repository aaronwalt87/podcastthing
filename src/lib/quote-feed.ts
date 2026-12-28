import type { MarketSnapshot, StockQuote } from '@/types/stocks'

export interface Trade {
  price: number
  previousClose: number
  updatedAt: number
}

export function parseTrade(raw: unknown, now: number): Trade | null {
  const data = raw as { lt?: { p?: unknown; tm?: unknown }; p1d?: { c?: unknown } } | null
  const numeric = (value: unknown) =>
    typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN
  const price = numeric(data?.lt?.p)
  const previousClose = numeric(data?.p1d?.c)
  const updatedAt = numeric(data?.lt?.tm)
  if (![price, previousClose, updatedAt].every(n => Number.isFinite(n) && n > 0)) return null
  if (updatedAt < now - 7 * 86400000 || updatedAt > now + 60000) return null
  return { price, previousClose, updatedAt }
}

// Keep provider timestamps and daily series independent of cache refresh time.
export function overlayTrades(base: MarketSnapshot, tracked: Pick<StockQuote, 'name' | 'symbol' | 'sector'>[],
  trades: Record<string, Trade>, fetchedAt: number): MarketSnapshot {
  const quotes: StockQuote[] = []
  for (const item of tracked) {
    const prior = base.quotes.find(q => q.symbol === item.symbol)
    const trade = trades[item.symbol]
    if (!trade || (prior && prior.updatedAt >= trade.updatedAt)) {
      if (prior) quotes.push(prior)
      continue
    }
    const change = trade.price - trade.previousClose
    quotes.push({ history: [], ...item, ...prior, ...trade, change,
      changePercent: 100 * change / trade.previousClose, source: 'finazon',
      marketState: base.marketState, fetchedAt })
  }
  return { ...base, quotes, updatedAt: Math.max(base.updatedAt, fetchedAt),
    advancers: quotes.filter(q => q.change > 0).length,
    decliners: quotes.filter(q => q.change < 0).length }
}
