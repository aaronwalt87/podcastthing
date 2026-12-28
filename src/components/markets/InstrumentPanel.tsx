'use client'

import { useEffect, useRef, useState } from 'react'
import { summarizeTech, type Reference } from '@/lib/observatory'
import { pct, quoteTime } from '@/lib/format'
import type { StockQuote } from '@/types/stocks'
import s from './InstrumentPanel.module.css'

function Countdown({ symbol, at, now }: { symbol: string; at: number; now: number }) {
  const [clock, setClock] = useState(now)
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.floor((at - clock) / 1000)
  if (seconds <= 0) return <span>Scheduled time reached</span>
  const time = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
  return <div>Next earnings · {symbol}
    <strong>{Math.floor(seconds / 86400)}d {time.map(n => String(n).padStart(2, '0')).join(':')}</strong>
    {quoteTime(at)}
  </div>
}

export default function InstrumentPanel({ quotes, sector, select, reference, now }: {
  quotes: StockQuote[]; sector: string; select: (value: string) => void
  reference: Record<string, Reference>; now: number
}) {
  const { equities, up, down, flat, sectors } = summarizeTech(quotes)
  const previous = useRef(quotes)
  const [compared, setCompared] = useState(false)
  const [moves, setMoves] = useState<string[]>([])
  useEffect(() => {
    const old = previous.current
    if (old === quotes) return
    setCompared(true)
    previous.current = quotes
    setMoves(quotes.filter(q => old.some(p => p.symbol === q.symbol && p.price !== q.price &&
      q.updatedAt > p.updatedAt)).map(q => q.symbol))
  }, [quotes])
  if (!equities.length) return null
  const mover = equities.reduce((a,b) => Math.abs(a.changePercent) >= Math.abs(b.changePercent) ? a : b)
  const angle = 76 * (up - down) / equities.length
  const scale = Math.max(1, ...sectors.map(item => Math.abs(item.mean)))
  const next = equities.filter(q => reference[q.symbol]?.earnings)
    .sort((a,b) => reference[a.symbol].earnings! - reference[b.symbol].earnings!)[0]
  return <section className={s.panel} aria-label="Technology watchlist overview">
    <div className={s.gauge}>
      <h2>Watchlist breadth</h2>
      <svg viewBox="0 0 240 120" aria-hidden="true">
        {Array.from({length: 41}, (_,i) => <line key={i} x1="120" x2="120" y1="7" y2={i % 5 ? 15 : 24}
          stroke={i < 20 ? 'var(--signal-orange)' : i === 20 ? 'var(--screen-ink)' : 'var(--screen-blue)'}
          strokeWidth={i % 5 ? 2 : 4} transform={`rotate(${(i-20)*3.8} 120 110)`} />)}
        <path d="M120 18L116 110H124Z" fill="currentColor" className={s.needle} style={{transform:'rotate('+angle+'deg)'}} />
        <circle cx="120" cy="110" r="8" fill="var(--signal-orange)" />
        <text x="12" y="110">{down} ↓</text><text x="228" y="110" textAnchor="end">{up} ↑</text>
      </svg>
      <p>{down} down · {flat} flat · {up} up</p>
    </div>
    <div className={s.mixer}>
      <h2>Sector change <span>Equal weight</span></h2>
      <div className={s.bars}>
        {sectors.map(({name,mean}) => <button key={name} aria-label={name + " " + pct(mean)} aria-pressed={sector === name}
          onClick={() => select(name === sector ? 'All sectors' : name)}>
          <strong>{pct(mean)}</strong>
          <span className={s.track}><i style={{height: Math.abs(mean) / scale * 50 + '%',
            bottom: mean >= 0 ? '50%' : undefined, top: mean < 0 ? '50%' : undefined,
            backgroundColor: mean >= 0 ? 'var(--screen-blue)' : 'var(--signal-orange)'}} /></span>
          <span>{name === "Semiconductors" ? "Chips" : name}</span>
        </button>)}
      </div>
    </div>
    <div className={s.pulse}>
      <h2>Largest move</h2>
      <div><strong>{mover.symbol} {pct(mover.changePercent)}</strong>{mover.name}</div>
      {compared && <div key={now} className={moves.length ? s.changed : ''}>
        <strong>{moves.length ? moves.length + ' changed' : 'No changes'}</strong>
        {moves.length ? moves.join(' · ') : 'Since previous refresh'}
      </div>}
      {next && <Countdown key={next.symbol + reference[next.symbol].earnings} symbol={next.symbol} at={reference[next.symbol].earnings!} now={now} />}
    </div>
  </section>
}
