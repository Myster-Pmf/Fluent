import { useState, useRef, useEffect } from 'react';
import { Howl } from 'howler';
import { Play, Pause, Rewind, FastForward, Repeat } from 'lucide-react';
import { formatDuration, cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { useAudioStore } from '@/store/useAudioStore';

interface AudioPlayerProps {
  url: string;
  title: string;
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
  
  const howlRef = useRef<Howl | null>(null);
  const rafRef = useRef<number>(0);
  const isScrubbing = useRef(false);

  const { isPlaying: globalPlaying, setPlaying: setGlobalPlaying } = useAudioStore();

  useEffect(() => {
    // Unload previous if URL changes
    if (howlRef.current) {
      howlRef.current.unload();
    }

    howlRef.current = new Howl({
      src: [url],
      html5: true, // Force HTML5 Audio to allow streaming large files
      onload: () => {
        setDuration(howlRef.current?.duration() || 0);
      },
      onend: () => {
        setIsPlaying(false);
        setGlobalPlaying(false);
        onEnded?.();
      },
      onplay: () => {
        setIsPlaying(true);
        setGlobalPlaying(true, 'main_player');
        
        // Start RAF loop for progress tracking
        const step = () => {
          if (!howlRef.current) return;
          const seek = howlRef.current.seek() as number;
          
          if (!isScrubbing.current) {
            setProgress(seek);
            onTimeUpdate?.(seek);
            
            // Handle loop region
            if (loopRegion && seek >= loopRegion.end) {
              howlRef.current.seek(loopRegion.start);
            }
          }
          
          if (howlRef.current.playing()) {
            rafRef.current = requestAnimationFrame(step);
          }
        };
        rafRef.current = requestAnimationFrame(step);
      },
      onpause: () => {
        setIsPlaying(false);
        cancelAnimationFrame(rafRef.current);
      },
      onstop: () => {
        setIsPlaying(false);
        setGlobalPlaying(false);
        cancelAnimationFrame(rafRef.current);
      }
    });

    return () => {
      if (howlRef.current) {
        howlRef.current.unload();
      }
      cancelAnimationFrame(rafRef.current);
    };
  }, [url, loopRegion, onEnded, onTimeUpdate, setGlobalPlaying]);

  // Handle global play state changes (stop if another player starts)
  useEffect(() => {
    if (globalPlaying && isPlaying && howlRef.current) {
      // If we are definitely playing but something else triggered global state, we would pause
      // The store handles activePlayerId, but we'll use a simpler heuristic for now
      // This is handled by Howler being global-ish if configured, or we can just ignore for the main player
    }
  }, [globalPlaying, isPlaying]);

  const togglePlay = () => {
    if (!howlRef.current) return;
    if (isPlaying) {
      howlRef.current.pause();
    } else {
      howlRef.current.play();
    }
  };

  const skip = (amount: number) => {
    if (!howlRef.current) return;
    const current = howlRef.current.seek() as number;
    let next = current + amount;
    next = Math.max(0, Math.min(next, duration));
    howlRef.current.seek(next);
    setProgress(next);
  };

  const cycleSpeed = () => {
    const nextIndex = (SPEEDS.indexOf(speed) + 1) % SPEEDS.length;
    const nextSpeed = SPEEDS[nextIndex];
    setSpeed(nextSpeed);
    if (howlRef.current) {
      howlRef.current.rate(nextSpeed);
    }
  };

  const handleSeekStart = () => {
    isScrubbing.current = true;
  };

  const handleSeekEnd = (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => {
    isScrubbing.current = false;
    const time = Number((e.target as HTMLInputElement).value);
    if (howlRef.current) {
      howlRef.current.seek(time);
      if (!isPlaying) {
        setProgress(time);
      }
    }
  };

  const handleSeekMove = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProgress(Number(e.target.value));
  };

  const toggleLoop = () => {
    if (loopRegion) {
      setLoopRegion(null);
    } else {
      // Set to 5 seconds back to 5 seconds forward
      const start = Math.max(0, progress - 5);
      const end = Math.min(duration, progress + 5);
      setLoopRegion({ start, end });
    }
  };

  return (
    <div className="w-full flex flex-col items-center bg-bg-secondary rounded-2xl p-6 shadow-sm border border-bg-tertiary">
      <div className="text-center mb-6">
        <h3 className="font-display font-semibold text-lg line-clamp-1">{title}</h3>
      </div>

      {/* Progress Bar */}
      <div className="w-full flex items-center gap-4 mb-8">
        <span className="font-mono text-sm text-text-muted w-12 text-right">
          {formatDuration(progress)}
        </span>
        
        <div className="flex-1 relative flex items-center h-4">
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={progress}
            onMouseDown={handleSeekStart}
            onTouchStart={handleSeekStart}
            onChange={handleSeekMove}
            onMouseUp={handleSeekEnd}
            onTouchEnd={handleSeekEnd}
            className="w-full absolute z-10 opacity-0 cursor-pointer h-full border-none"
          />
          
          {/* Custom Track */}
          <div className="w-full h-2 bg-bg-tertiary rounded-full overflow-hidden absolute">
            <div 
              className="h-full bg-accent" 
              style={{ width: `${(progress / (duration || 1)) * 100}%` }}
            />
          </div>
          
          {/* Loop Region Marker */}
          {loopRegion && (
            <div 
              className="absolute h-2 bg-warning/40 z-0"
              style={{
                left: `${(loopRegion.start / duration) * 100}%`,
                width: `${((loopRegion.end - loopRegion.start) / duration) * 100}%`
              }}
            />
          )}

          {/* Custom Thumb */}
          <div 
            className="w-4 h-4 bg-accent rounded-full absolute z-0 pointer-events-none shadow"
            style={{ left: `calc(${(progress / (duration || 1)) * 100}% - 8px)` }}
          />
        </div>

        <span className="font-mono text-sm text-text-muted w-12">
          {formatDuration(duration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between w-full max-w-sm">
        <button 
          onClick={cycleSpeed}
          className="w-12 h-10 rounded-xl bg-bg-tertiary/50 text-text-secondary font-medium text-sm hover:bg-bg-tertiary transition-colors"
        >
          {speed}x
        </button>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => skip(-15)}
            className="p-3 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Rewind 15s"
          >
            <Rewind size={24} />
          </button>
          
          <button 
            onClick={togglePlay}
            className="w-16 h-16 rounded-full bg-accent text-white flex items-center justify-center shadow-md shadow-accent/20 hover:scale-105 active:scale-95 transition-all"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="translate-x-[2px]" />}
          </button>
          
          <button 
            onClick={() => skip(15)}
            className="p-3 text-text-secondary hover:text-text-primary transition-colors"
            aria-label="Skip 15s"
          >
            <FastForward size={24} />
          </button>
        </div>

        <button 
          onClick={toggleLoop}
          className={cn('w-12 h-10 rounded-xl flex items-center justify-center transition-colors', {
            'bg-warning border border-warning-light text-bg-primary': loopRegion !== null,
            'bg-bg-tertiary/50 text-text-secondary hover:bg-bg-tertiary': loopRegion === null
          })}
          aria-label="Toggle loop"
        >
          <Repeat size={18} />
        </button>
      </div>

      {loopRegion && (
        <div className="mt-4 flex items-center gap-2 animate-fade-in-up">
          <Badge variant="warning">Loop Active</Badge>
          <span className="text-xs text-text-muted font-mono">
            {formatDuration(loopRegion.start)} - {formatDuration(loopRegion.end)}
          </span>
        </div>
      )}
    </div>
  );
}
