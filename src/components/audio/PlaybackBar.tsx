import { useState, useRef, useEffect } from 'react';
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const { isPlaying: globalPlaying, setPlaying: setGlobalPlaying } = useAudioStore();

  useEffect(() => {
    audioRef.current = new Audio(url);
    
    audioRef.current.onloadedmetadata = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.duration === Infinity) {
        // Fix for Chrome WebM duration bug
        audio.currentTime = 1e101;
        audio.ontimeupdate = () => {
          audio.ontimeupdate = null;
          audio.currentTime = 0;
          setDuration(audio.duration);
        };
      } else {
        setDuration(audio.duration);
      }
    };
    
    audioRef.current.ontimeupdate = () => {
      if (audioRef.current) {
        setProgress(audioRef.current.currentTime);
      }
    };
    
    audioRef.current.onended = () => {
      setIsPlaying(false);
      setProgress(0);
      setGlobalPlaying(false);
    };

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [url, setGlobalPlaying]);

  // Pause if another audio starts playing globally
  useEffect(() => {
    if (globalPlaying && isPlaying) {
      const isMe = audioRef.current && !audioRef.current.paused;
      if (!isMe && audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  }, [globalPlaying, isPlaying]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      setGlobalPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
      setGlobalPlaying(true, 'playback_bar');
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  };

  return (
    <div className="flex w-full items-center gap-4 rounded-xl bg-bg-secondary px-4 py-3 shadow-sm border border-bg-tertiary">
      <button
        onClick={togglePlay}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-transform hover:scale-105 active:scale-95"
      >
        {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} className="translate-x-[1px]" fill="currentColor" />}
      </button>

      <div className="flex flex-1 items-center gap-3">
        <span className="w-10 text-right font-mono text-sm text-text-muted">
          {formatDuration(progress)}
        </span>
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={progress}
          onChange={handleSeek}
          className="flex-1"
        />
        <span className="w-10 font-mono text-sm text-text-muted">
          {formatDuration(duration)}
        </span>
      </div>

      {onRerecord && (
        <button
          onClick={onRerecord}
          className="flex items-center gap-2 rounded-lg py-2 pl-3 pr-2 text-sm font-medium text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors border-l border-bg-tertiary ml-2"
        >
          <RotateCcw size={16} />
          <span className="hidden sm:inline">Rerecord</span>
        </button>
      )}
    </div>
  );
}
