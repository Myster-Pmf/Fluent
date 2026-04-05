/**
 * PlaybackBar — compact audio player for recording review.
 * Uses native HTML5 <audio> with a guard against the Chrome WebM Infinity-duration bug.
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { formatDuration } from '@/lib/utils';
import { useAudioStore } from '@/store/useAudioStore';

interface PlaybackBarProps {
  url: string;
  onRerecord?: () => void;
}

export function PlaybackBar({ url, onRerecord }: PlaybackBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isScrubbing = useRef(false);

  const { setPlaying: setGlobalPlaying } = useAudioStore();

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    setIsPlaying(false);
    setProgress(0);
    setDuration(0);
    setIsReady(false);

    audio.preload = 'metadata';
    audio.src = url;

    const applyDuration = (dur: number) => {
      setDuration(dur);
      setIsReady(true);
    };

    audio.onloadedmetadata = () => {
      if (audio.duration === Infinity) {
        // Chrome WebM duration bug: seek to end, then back to 0 to force correct duration
        audio.currentTime = 1e8;
        const fixDuration = () => {
          audio.ontimeupdate = null; // Remove temp handler
          audio.currentTime = 0;
          applyDuration(audio.duration);
          // Restore normal progress handler
          audio.ontimeupdate = onTimeUpdate;
        };
        audio.ontimeupdate = fixDuration;
      } else {
        applyDuration(audio.duration);
      }
    };

    const onTimeUpdate = () => {
      if (!isScrubbing.current && audioRef.current) {
        setProgress(audioRef.current.currentTime);
      }
    };

    audio.ontimeupdate = onTimeUpdate;

    audio.onended = () => {
      setIsPlaying(false);
      setProgress(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
      setGlobalPlaying(false);
    };

    audio.onerror = () => {
      if (!audio.src || audio.src === window.location.href) return;
      console.error('[PlaybackBar] Failed to load recording:', url, audio.error);
    };

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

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
        setGlobalPlaying(true, 'playback_bar');
      }).catch(err => {
        console.error('[PlaybackBar] Play failed:', err);
      });
    }
  }, [isPlaying, isReady, setGlobalPlaying]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    setProgress(time);
    isScrubbing.current = false;
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  return (
    <div className="flex w-full items-center gap-4 rounded-xl bg-bg-secondary px-4 py-3 shadow-sm border border-bg-tertiary">
      <button
        onClick={togglePlay}
        disabled={!isReady}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying
          ? <Pause size={18} fill="currentColor" />
          : <Play size={18} className="translate-x-[1px]" fill="currentColor" />
        }
      </button>

      <div className="flex flex-1 items-center gap-3">
        <span className="w-10 text-right font-mono text-sm text-text-muted">
          {formatDuration(progress)}
        </span>
        <input
          type="range"
          min="0"
          max={duration || 100}
          step="0.1"
          value={progress}
          disabled={!isReady}
          onChange={handleSeek}
          className="flex-1 disabled:opacity-50"
          aria-label="Seek"
        />
        <span className="w-10 font-mono text-sm text-text-muted">
          {isReady ? formatDuration(duration) : '…'}
        </span>
      </div>

      {onRerecord && (
        <button
          onClick={onRerecord}
          className="flex items-center gap-2 rounded-lg py-2 pl-3 pr-2 text-sm font-medium text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors border-l border-bg-tertiary ml-2"
          aria-label="Re-record"
        >
          <RotateCcw size={16} />
          <span className="hidden sm:inline">Rerecord</span>
        </button>
      )}
    </div>
  );
}
