import 'server-only'
import { acquireLock, getRedis } from './redis'
import { overlayTrades, parseTrade, type Trade } from './quote-feed'
import type { MarketSnapshot } from '@/types/stocks'

const CACHE = 'stocks:finazon:v1'
interface Batch { trades: Record<string, Trade>; fetchedAt: number; cursor: number }

export function publicFeedEnabled() {
  return process.env.FINAZON_PUBLIC_DISPLAY === 'true' && Boolean(process.env.FINAZON_API_KEY && getRedis())
}

async function snapshot(symbol: string) {
  const url = new URL('https://api.finazon.io/latest/finazon/us_stocks_essential/ticker_snapshot')
  url.searchParams.set('ticker', symbol)
  try {
    const response = await fetch(url, {
      headers: { Authorization: 'apikey ' + process.env.FINAZON_API_KEY },
      cache: 'no-store', signal: AbortSignal.timeout(4500), redirect: 'error',
    })
    return response.ok ? parseTrade(await response.json(), Date.now()) : null
  } catch {
    return null
  }
}

export async function withPublicQuotes(base: MarketSnapshot, tracked: Parameters<typeof overlayTrades>[1]) {
  const redis = getRedis()
  if (!redis || !publicFeedEnabled() || !tracked.length) return base
  let batch: Batch = { trades: {}, fetchedAt: 0, cursor: 0 }
  try {
    batch = await redis.get<Batch>(CACHE) ?? batch
    // One shared request budget across all pages and visitors. Never poll history here.
    if (base.marketState === 'REGULAR' && await acquireLock(CACHE + ':lock', 60)) {
      const limit = Number(process.env.FINAZON_SNAPSHOT_RPM ?? 2)
      const count = Math.min(tracked.length, Number.isInteger(limit) && limit > 0 ? limit : 2)
      const symbols = Array.from({ length: count }, (_, i) => tracked[(batch.cursor + i) % tracked.length].symbol)
      const results = await Promise.all(symbols.map(snapshot))
      const trades = { ...batch.trades }
      let fetchedAt = batch.fetchedAt
      results.forEach((trade, i) => {
        const symbol = symbols[i]
        if (trade && trade.updatedAt >= (trades[symbol]?.updatedAt ?? 0)) {
          trades[symbol] = trade
          fetchedAt = Date.now()
        }
      })
      batch = { trades, fetchedAt, cursor: (batch.cursor + count) % tracked.length }
      await redis.set(CACHE, batch, { ex: 86400 * 4 })
    }
    return overlayTrades(base, tracked, batch.trades, batch.fetchedAt)
  } catch {
    return base
  }
}
