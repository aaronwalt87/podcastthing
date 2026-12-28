'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { usePlayer, usePlayerClock } from '@/context/PlayerContext'
import Sparkline from '@/components/markets/Sparkline'
import { MARKET_STATE_LABEL, type MarketSnapshot } from '@/types/stocks'
import type { Episode } from '@/types/episode'
import { duration, pct, quoteTime, timeAgo } from '@/lib/format'
import type { NewsItem } from '@/types/news'
import EpisodeArtwork from '@/components/podcasts/EpisodeArtwork'
import styles from './Console.module.css'

const CHANNELS = [
  { name: 'News', label: 'Reading room', href: '/news', code: '01' },
  { name: 'Markets', label: 'Market board', href: '/markets', code: '02' },
  { name: 'Podcasts', label: 'Listening list', href: '/podcasts', code: '03' },
]

const SEGMENTS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
const PATHS = {
  a: 'M8 2h24l4 4-4 4H8L4 6Z', b: 'M34 10l4-4 3 5-3 22-4 3-3-4Z',
  c: 'M31 40l4-4 3 4-3 23-4 4-3-5Z', d: 'M4 64h24l4 5-4 4H4l-4-4Z',
  e: 'M3 38l4 4-3 21-4 4-3-5 3-21Z', f: 'M7 10l3 4-3 19-4 4-3-4 3-22Z',
  g: 'M8 33h22l4 4-4 4H8l-4-4Z',
}

function SegmentNumber({ value }: { value: string }) {
  return <svg viewBox="0 0 96 78" className={styles.digits} aria-hidden="true">
    {value.split('').map((digit, i) => <g key={i} transform={`translate(${i * 49 + 4},0)`}>
      {Object.entries(PATHS).map(([segment, d]) => <path key={segment} d={d} fill="currentColor" opacity={SEGMENTS[Number(digit)].includes(segment) ? 1 : .065} />)}
    </g>)}
  </svg>
}

export interface ConsoleProps {
  news: NewsItem[]
  episodes: Episode[]
  snapshot: MarketSnapshot
  now: number
}

function Arrow() {
  return <svg aria-hidden="true" width="0.8em" height="0.8em" viewBox="0 0 16 16" className="inline-block">
    <path d="M2 14 14 2M3 2h11v11" stroke="currentColor" fill="none" strokeWidth="1.8" />
  </svg>
}

function Position() {
  const { currentTime, duration: total } = usePlayerClock()
  const { seekTo } = usePlayer()
  return <label className={styles.position}>{duration(currentTime)}
    <input type="range" aria-label="Playback position" min={0} max={total || 1} disabled={!total}
      value={Math.min(currentTime, total || 1)} onChange={e => seekTo(Number(e.target.value))} />
    {duration(total)}
  </label>
}

export default function Console({ news, episodes, snapshot, now }: ConsoleProps) {
  const [channel, setChannel] = useState(0)
  const [positions, setPositions] = useState([0, 0, 0])
  const player = usePlayer()
  const current = player.currentEpisode
  const list = current ? [current, ...episodes.filter(item => item.id !== current.id)] : episodes
  const count = [news.length, snapshot.quotes.length, list.length][channel]
  const index = Math.min(positions[channel], Math.max(0, count - 1))
  const article = news[index]
  const quote = snapshot.quotes[index]
  const episode = list[index]
  const active = !!episode && current?.id === episode.id
  const playable = episode?.audioUrl.trim()
  const saved = episode && player.progressFor(episode.id)
  const selected = CHANNELS[channel]
  const action = active && player.isLoading ? 'Loading…' : active && player.isPlaying ? 'Pause' :
    active && player.error ? 'Retry' : active || saved ? 'Resume' : 'Play episode'

  useEffect(() => {
    try {
      const last = Number(localStorage.getItem('aw01:channel'))
      if (last === 1 || last === 2) setChannel(last)
    } catch { /* Storage is optional. */ }
  }, [])

  function select(i: number) {
    setChannel(i)
    try { localStorage.setItem('aw01:channel', String(i)) } catch { /* Session only. */ }
  }
  function tune(i: number) {
    setPositions(old => old.map((value, key) => key === channel ? i : value))
  }
  function play() {
    if (!episode || !playable) return
    if (active && player.isPlaying) player.pause()
    else {
      player.play(episode, episodes.some(item => item.id === episode.id) ? episodes : list)
      tune(0)
    }
  }

  return <div className={styles.instrument} data-console>
    <div className={styles.face}>
      <div className={styles.brand}>AW–01<sup>●</sup></div>
      <div className={styles.serial}>Aaron Walters<br />Wisconsin, US</div>
      <div className={styles.grille} aria-hidden="true" />
      <label className={styles.tuner}>
        <span className={styles.dial} style={{'--angle': (count > 1 ? -135 + 270 * index / (count - 1) : 0) + 'deg'} as CSSProperties}>
          <input type="range" aria-label={'Tune ' + selected.name} min={0} max={Math.max(1, count - 1)}
            value={index} disabled={count < 2} onChange={e => tune(Number(e.target.value))}
            aria-valuetext={count ? (index + 1) + ' of ' + count : 'Empty'} />
        </span>
        Tune
      </label>
    </div>
    <div className={styles.deck}>
      <div className={styles.display}>
        <div className={styles.line}><span>{selected.label}</span><span>{count ? String(index + 1).padStart(2, '0') : '00'} / {String(count).padStart(2,'0')}</span></div>
        <div className={styles.readout} key={channel} aria-live="polite">
          {channel === 2 && episode ? <div className={styles.cover}><EpisodeArtwork episode={episode} size="sm" /></div> : <SegmentNumber value={selected.code} />}
          <div className={styles.content}>
            {channel === 0 && (article ? <>
              <span>{article.source} · {timeAgo(article.publishedAt, now)}</span>
              <a href={article.link} target="_blank" rel="noopener noreferrer">{article.title} <Arrow /></a>
            </> : <strong>No headlines available</strong>)}
            {channel === 1 && (quote ? <>
              <span>{quote.source === 'finazon' ? 'Finazon / IEX' : quote.source === 'stooq' ? 'Daily close' : 'Finnhub'} · {quoteTime(quote.updatedAt, quote.source === 'stooq')}</span>
              <strong>{quote.symbol}  ${quote.price.toFixed(2)}</strong>
              <span>{pct(quote.changePercent)} · {MARKET_STATE_LABEL[snapshot.marketState]}</span>
              {quote.history.length > 1 && <Sparkline id="console-market" points={quote.history} color="var(--screen-blue)" width={240} height={34} fill={false} />}
            </> : <strong>Quotes unavailable</strong>)}
            {channel === 2 && <>
              <span>{episode?.showName}</span>
              <strong>{episode?.title || 'No episodes available'}</strong>
              <span>{!playable ? 'No audio' : active && player.error ? 'Audio unavailable' : active && player.isPlaying ? 'Playing' : saved ? 'Resume at ' + duration(saved) : 'Ready to play'}</span>
            </>}
          </div>
        </div>
        {channel === 2 && active ? <Position /> : <div className={styles.scale} aria-hidden="true">
          <i style={{left: (count > 1 ? 100 * index / (count - 1) : 0) + '%'}} />
        </div>}
      </div>
      <div className={styles.bank}>
        <div className={styles.pads} role="group" aria-label="Console channel">
          {CHANNELS.map((c,i) => <button key={c.code} aria-pressed={channel === i} onClick={() => select(i)}>
            <span>{c.code}</span>{c.name}
          </button>)}
        </div>
        <div className={styles.transport}>
          <button disabled={count < 2} aria-label="Previous item" onClick={() => tune((index + count - 1) % count)}>←</button>
          <button disabled={count < 2} aria-label="Next item" onClick={() => tune((index + 1) % count)}>→</button>
          <button onClick={() => window.dispatchEvent(new Event('signal:open-palette'))}>Search</button>
        </div>
        {channel === 2 ? <button className={styles.action} disabled={!playable || (active && player.isLoading)} onClick={play}>{action}</button>
          : <Link className={styles.action} href={selected.href}>{channel ? 'Open markets' : 'Read news'} <Arrow /></Link>}
      </div>
    </div>
    <div className={styles.footer}>
      {channel === 2 ? <>
        <label>Volume <input type="range" min="0" max="1" step="0.05" value={player.muted ? 0 : player.volume}
          onChange={e => { if (player.muted) player.toggleMute(); player.setVolume(Number(e.target.value)) }} /></label>
        <button onClick={player.toggleMute}>{player.muted ? 'Unmute' : 'Mute'}</button>
        <Link href="/podcasts">Archive <Arrow /></Link>
      </> : <><span>AW–01 / REV. 02</span><a href="#signal">Explore the collection ↓</a></>}
    </div>
  </div>
}
