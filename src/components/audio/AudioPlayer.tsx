/**
 * AudioPlayer — custom audio player using native HTML5 <audio>.
 * Replaces Howler.js to avoid blob-URL format sniffing issues and
 * the setTimeout performance violations from Howler's internal polling.
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Rewind, FastForward, Repeat } from 'lucide-react';
import { formatDuration, cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { useAudioStore } from '@/store/useAudioStore';

interface AudioPlayerProps {
  url: string;
  title: string;
  /** Ignored — kept for API compatibility. Native audio detects format from Blob MIME type. */
  format?: string;
  onTimeUpdate?: (time: number) => void;
  onEnded?: () => void;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];

export function AudioPlayer({ url, title, onTimeUpdate, onEnded }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loopRegion, setLoopRegion] = useState<{ start: number; end: number } | null>(null);
  const [isReady, setIsReady] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isScrubbing = useRef(false);
  const loopRegionRef = useRef(loopRegion);
  loopRegionRef.current = loopRegion;

  const { setPlaying: setGlobalPlaying } = useAudioStore();

  // Rebuild audio element when URL changes
  useEffect(() => {
    // Tear down previous instance
    const prev = audioRef.current;
    if (prev) {
      prev.pause();
      prev.removeAttribute('src');
      prev.load();
    }

    setIsPlaying(false);
    setProgress(0);
    setDuration(0);
    setIsReady(false);

    const audio = new Audio();
    audioRef.current = audio;

    // Allow large blobs to load
    audio.preload = 'metadata';
    audio.src = url;

    audio.onloadedmetadata = () => {
      // Chrome bug: WebM recorded blobs report Infinity duration
      if (audio.duration === Infinity) {
        audio.currentTime = 1e8;
        const fix = () => {
          audio.ontimeupdate = null;
          audio.currentTime = 0;
          setDuration(audio.duration);
          setIsReady(true);
        };
        audio.ontimeupdate = fix;
      } else {
        setDuration(audio.duration);
        setIsReady(true);
      }
    };

    audio.ontimeupdate = () => {
      if (isScrubbing.current) return;
      const t = audio.currentTime;
      setProgress(t);
      onTimeUpdate?.(t);

      // Enforce loop region
      const region = loopRegionRef.current;
      if (region && t >= region.end) {
        audio.currentTime = region.start;
      }
    };

    audio.onended = () => {
      setIsPlaying(false);
      setGlobalPlaying(false);
      onEnded?.();
    };

    audio.onerror = () => {
      // Ignore if src is empty (we just cleared it)
      if (!audio.src || audio.src === window.location.href) return;
      console.error('[AudioPlayer] Failed to load audio:', url, audio.error);
      setIsReady(false);
    };

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Sync speed changes without rebuilding
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !isReady) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      setGlobalPlaying(false);
    } else {
      audio.play().then(() => {
        setIsPlaying(true);
        setGlobalPlaying(true, 'main_player');
      }).catch(err => {
        console.error('[AudioPlayer] Play failed:', err);
      });
    }
  }, [isPlaying, isReady, setGlobalPlaying]);

  const skip = useCallback((amount: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = Math.max(0, Math.min(audio.currentTime + amount, duration));
    audio.currentTime = next;
    setProgress(next);
  }, [duration]);

  const cycleSpeed = () => {
    setSpeed(prev => SPEEDS[(SPEEDS.indexOf(prev) + 1) % SPEEDS.length]);
  };

  const handleSeekStart = () => { isScrubbing.current = true; };

  const handleSeekMove = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProgress(Number(e.target.value));
  };

  const handleSeekEnd = (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => {
    isScrubbing.current = false;
    const time = Number((e.target as HTMLInputElement).value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  };

  const toggleLoop = () => {
    if (loopRegion) {
      setLoopRegion(null);
    } else {
      const start = Math.max(0, progress - 5);
      const end = Math.min(duration, progress + 5);
      setLoopRegion({ start, end });
    }
  };

  return (
    <div className="w-full min-w-0 flex flex-col items-center bg-bg-secondary rounded-2xl p-4 sm:p-6 shadow-sm border border-bg-tertiary overflow-hidden">
      <div className="text-center mb-4 sm:mb-6 w-full min-w-0">
        <h3 className="font-display font-semibold text-base sm:text-lg line-clamp-1 px-2">{title}</h3>
        {!isReady && (
          <p className="text-xs text-text-muted mt-1 animate-pulse">Loading audio…</p>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full min-w-0 flex items-center gap-2 sm:gap-4 mb-6 sm:mb-8">
        <span className="font-mono text-xs sm:text-sm text-text-muted w-9 sm:w-12 text-right shrink-0">
          {formatDuration(progress)}
        </span>

        <div className="flex-1 min-w-0 relative flex items-center h-4">
          <input
            type="range"
            min="0"
            max={duration || 100}
            step="0.1"
            value={progress}
            disabled={!isReady}
            onMouseDown={handleSeekStart}
            onTouchStart={handleSeekStart}
            onChange={handleSeekMove}
            onMouseUp={handleSeekEnd}
            onTouchEnd={handleSeekEnd}
            className="w-full absolute z-10 opacity-0 cursor-pointer h-full border-none disabled:cursor-not-allowed"
          />

          {/* Track */}
          <div className="w-full h-2 bg-bg-tertiary rounded-full overflow-hidden absolute">
            <div
              className="h-full bg-accent transition-none"
              style={{ width: `${(progress / (duration || 1)) * 100}%` }}
            />
          </div>

          {/* Loop Region */}
          {loopRegion && duration > 0 && (
            <div
              className="absolute h-2 bg-warning/40 z-0"
              style={{
                left: `${(loopRegion.start / duration) * 100}%`,
                width: `${((loopRegion.end - loopRegion.start) / duration) * 100}%`,
              }}
            />
          )}

          {/* Thumb */}
          <div
            className="w-4 h-4 bg-accent rounded-full absolute z-0 pointer-events-none shadow"
            style={{ left: `calc(${(progress / (duration || 1)) * 100}% - 8px)` }}
          />
        </div>

        <span className="font-mono text-xs sm:text-sm text-text-muted w-9 sm:w-12 shrink-0">
          {formatDuration(duration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between w-full max-w-sm min-w-0">
        <button
          onClick={cycleSpeed}
          className="w-10 h-9 sm:w-12 sm:h-10 rounded-xl bg-bg-tertiary/50 text-text-secondary font-medium text-xs sm:text-sm hover:bg-bg-tertiary transition-colors shrink-0"
        >
          {speed}x
        </button>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => skip(-15)}
            disabled={!isReady}
            className="p-2 sm:p-3 text-text-secondary hover:text-text-primary transition-colors disabled:opacity-40"
            aria-label="Rewind 15s"
          >
            <Rewind size={22} />
          </button>

          <button
            onClick={togglePlay}
            disabled={!isReady}
            className={cn(
              'w-14 h-14 sm:w-16 sm:h-16 rounded-full text-white flex items-center justify-center shadow-md transition-all shrink-0',
              isReady
                ? 'bg-accent shadow-accent/20 hover:scale-105 active:scale-95'
                : 'bg-accent/40 cursor-not-allowed'
            )}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying
              ? <Pause size={28} fill="currentColor" />
              : <Play size={28} fill="currentColor" className="translate-x-[2px]" />
            }
          </button>

          <button
            onClick={() => skip(15)}
            disabled={!isReady}
            className="p-2 sm:p-3 text-text-secondary hover:text-text-primary transition-colors disabled:opacity-40"
            aria-label="Skip 15s"
          >
            <FastForward size={22} />
          </button>
        </div>

        <button
          onClick={toggleLoop}
          disabled={!isReady}
          className={cn('w-10 h-9 sm:w-12 sm:h-10 rounded-xl flex items-center justify-center transition-colors disabled:opacity-40 shrink-0', {
            'bg-warning border border-warning-light text-bg-primary': loopRegion !== null,
            'bg-bg-tertiary/50 text-text-secondary hover:bg-bg-tertiary': loopRegion === null,
          })}
          aria-label="Toggle loop"
        >
          <Repeat size={16} />
        </button>
      </div>

      {loopRegion && (
        <div className="mt-4 flex items-center gap-2">
          <Badge variant="warning">Loop Active</Badge>
          <span className="text-xs text-text-muted font-mono">
            {formatDuration(loopRegion.start)} – {formatDuration(loopRegion.end)}
          </span>
        </div>
      )}
    </div>
  );
}
