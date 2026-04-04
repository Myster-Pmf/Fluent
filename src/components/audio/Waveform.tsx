import { useEffect, useRef } from 'react';
import { getWaveformData } from '@/lib/audio';

interface WaveformProps {
  analyser: AnalyserNode | null;
  dataArray: Uint8Array<ArrayBuffer> | null;
  isRecording: boolean;
  width?: number | string;
  height?: number;
  barCount?: number;
}

export function Waveform({ analyser, dataArray, isRecording, width = '100%', height = 64, barCount = 40 }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle responsive width
    let currentWidth = typeof width === 'number' ? width : canvas.parentElement?.clientWidth || 300;
    canvas.width = currentWidth;
    canvas.height = height;

    const draw = () => {
      // Clear background
      ctx.clearRect(0, 0, currentWidth, height);

      // Bar styling
      const barWidth = (currentWidth / barCount) - 2;
      ctx.fillStyle = isRecording ? '#E8673A' : '#A09D98'; // accent : text-muted
      ctx.lineCap = 'round';

      if (analyser && dataArray && isRecording) {
        // Draw live data
        const bars = getWaveformData(analyser, dataArray as Uint8Array<ArrayBuffer>);
        
        bars.forEach((ampl, i) => {
          // Add a min height so quiet audio still shows bars
          const mappedHeight = Math.max(height * ampl * 1.5, 4);
          const x = i * (currentWidth / barCount);
          const y = (height - mappedHeight) / 2; // Center vertically

          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, mappedHeight, 4);
          ctx.fill();
        });
      } else {
        // Draw idle state (flat line of dots)
        for (let i = 0; i < barCount; i++) {
          const x = i * (currentWidth / barCount);
          const y = (height - 4) / 2;
          
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, 4, 4);
          ctx.fill();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();

    // Handle resize
    const handleResize = () => {
      if (typeof width !== 'number' && canvas.parentElement) {
        currentWidth = canvas.parentElement.clientWidth;
        canvas.width = currentWidth;
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [analyser, dataArray, isRecording, width, height, barCount]);

  return (
    <canvas 
      ref={canvasRef} 
      className="block w-full"
      style={{ width, height: `${height}px` }} 
    />
  );
}
