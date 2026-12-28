'use client'

import { memo } from 'react'
import { usePlayer, usePlayerClock } from '@/context/PlayerContext'
import Spotlight from '@/components/ui/Spotlight'
import PlayButton from './PlayButton'
import EpisodeArtwork from './EpisodeArtwork'
import TranscriptLink from './TranscriptLink'
import { duration, longDate } from '@/lib/format'
import type { Episode } from '@/types/episode'
import styles from './Podcast.module.css'

interface EpisodeCardProps {
  episode: Episode
  queue?: Episode[]
  /** Wide, image-forward treatment used for the lead episode. */
  featured?: boolean
  /** Running order, so a lead card followed by an index starting at 02 reads. */
  indexLabel?: number
}

function Bar({ ratio, live }: { ratio: number; live: boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[3px] bg-ink-700" aria-hidden="true">
      <div
        className="h-full transition-[width] duration-300 ease-out"
        style={{
          width: `${Math.min(Math.max(ratio, 0) * 100, 100)}%`,
          background: live ? 'var(--ember)' : 'var(--ink-600)',
        }}
      />
    </div>
  )
}

/**
 * Live position for the episode currently playing. Split into its own component
 * so the ~4Hz clock subscription exists on exactly one card, not on all of them.
 */
function LiveResumeBar() {
  const { currentTime, duration } = usePlayerClock()
  if (duration <= 0) return null
  return <Bar ratio={currentTime / duration} live />
}

/** Thin bar showing how far into the episode the listener already is. */
function ResumeBar({ episode, isCurrent }: { episode: Episode; isCurrent: boolean }) {
  const { progressFor } = usePlayer()

  if (isCurrent) return <LiveResumeBar />
  // Duration is unknown for anything not loaded, so a started episode gets a
  // full marker rather than a misleading ratio.
  return progressFor(episode.id) > 0 ? <Bar ratio={1} live={false} /> : null
}

function Transport({ episode, queue, active }: { episode: Episode; queue?: Episode[]; active: boolean }) {
  const { isPlaying, isLoading, skip, pause, play, progressFor, seekTo } = usePlayer()
  const { currentTime, duration: total } = usePlayerClock()
  const playing = active && isPlaying
  const elapsed = active ? currentTime : progressFor(episode.id)
  return <div className={styles.transport}>
    <div className={styles.counter}>
      <span>{duration(elapsed)}</span>
      <input type="range" aria-label="Seek in featured episode" disabled={!active || !total}
        min={0} max={active && total ? total : 1} value={active && total ? Math.min(currentTime, total) : 0}
        onChange={event => seekTo(Number(event.target.value))} />
      <span>{active && total ? duration(total) : '–:––'}</span>
    </div>
    <button disabled={!active || !total} onClick={() => skip(-15)} aria-label="Back 15 seconds">−15</button>
    <button disabled={active && isLoading} onClick={() => playing ? pause() : play(episode, queue)}>
      {active && isLoading ? 'Loading…' : playing ? 'Pause' : elapsed > 0 ? 'Resume' : 'Play'}
    </button>
    <button disabled={!active || !total} onClick={() => skip(30)} aria-label="Forward 30 seconds">+30</button>
  </div>
}

function EpisodeCard({ episode, queue, featured = false, indexLabel }: EpisodeCardProps) {
  const { currentEpisode, isPlaying } = usePlayer()
  const isCurrent = currentEpisode?.id === episode.id

  return (
    <Spotlight className="h-full">
      <article
        className={`${styles.card} panel group relative flex h-full overflow-hidden transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 ${
          featured ? 'flex-col md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-stretch' : 'flex-col'
        }`}
        style={isCurrent ? { borderColor: 'var(--ember)' } : undefined}
        aria-current={isCurrent ? 'true' : undefined}
      >
        <div
          className={`${styles.artworkWell} relative overflow-hidden bg-ink-800 ${
            featured ? `${styles.featuredWell} aspect-square md:aspect-auto` : 'aspect-[16/10]'
          }`}
        >
          <EpisodeArtwork
            episode={episode}
            size={featured ? 'lg' : 'md'}
            className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />

          {episode.thumbnailUrl && <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, transparent 55%, var(--scrim) 100%)',
            }}
          />}

          {!featured && <div className="absolute bottom-3 left-3 flex items-center gap-3">
            <PlayButton
              episode={episode}
              queue={queue}
              size="md"
            />
            {isCurrent && (
              // Opaque backdrop: chips sit over arbitrary remote artwork, where
              // a translucent fill can land at 3.3:1.
              <span className="chip chip-accent" style={{ background: 'var(--ink-900)' }}>
                {isPlaying ? 'Playing' : 'Paused'}
              </span>
            )}
          </div>}

          {/* Featured cards carry the category in their meta row instead. */}
          {episode.category && !featured && (
            <span className="chip absolute right-3 top-3" style={{ background: 'var(--ink-900)' }}>
              {episode.category}
            </span>
          )}

          <ResumeBar episode={episode} isCurrent={isCurrent} />
        </div>

        <div
          className={`flex flex-col gap-2 ${
            featured ? 'p-6 md:justify-center md:p-8' : 'flex-1 p-4'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {featured && indexLabel !== undefined && (
              <span className="num text-[11px] text-paper-3">
                {String(indexLabel).padStart(2, '0')}
                <span aria-hidden="true" className="ml-2.5 text-paper-3">·</span>
              </span>
            )}
            <span className="num text-[11px] uppercase tracking-wider text-paper-2">
              {episode.showName}
            </span>
            <span aria-hidden="true" className="hidden h-2.5 w-px bg-hair-2 sm:block" />
            <time
              className="num text-[11px] text-paper-3"
              dateTime={new Date(episode.addedAt).toISOString()}
            >
              {longDate(episode.addedAt)}
            </time>
            {episode.audioUrl.trim().length === 0 && (
              <>
                <span aria-hidden="true" className="text-paper-3">·</span>
                <span className="num text-[11px] text-paper-3">No audio</span>
              </>
            )}
          </div>

          <h3
            className={`clamp-3 font-medium leading-snug text-paper ${
              featured ? 'display text-3xl md:text-[38px] md:leading-[1.08]' : 'clamp-2 text-lg'
            }`}
          >
            {episode.title}
          </h3>

          {episode.description && (
            <p
              className={`leading-relaxed text-paper-2 ${
                featured ? 'clamp-3 max-w-[46ch] text-[14px]' : 'clamp-2 text-[13px]'
              }`}
            >
              {episode.description}
            </p>
          )}

          {featured && episode.audioUrl.trim() && <Transport episode={episode} queue={queue} active={isCurrent} />}

          {/* 1.2.1 is a per-item criterion: one disclosed episode does not
              carry the rest. Rendered on every card, featured or not — and the
              row collapses entirely when there is nothing to put in it. */}
          {(episode.transcriptUrl || episode.sourceUrl || (featured && episode.category)) && (
            <div
              className={`flex flex-wrap items-center gap-3 ${
                featured ? 'mt-auto max-w-[46ch] justify-between pt-5' : 'pt-1'
              }`}
            >
              <TranscriptLink episode={episode} />
              {featured && episode.category && <span className="chip">{episode.category}</span>}
            </div>
          )}
        </div>
      </article>
    </Spotlight>
  )
}

export default memo(EpisodeCard)
