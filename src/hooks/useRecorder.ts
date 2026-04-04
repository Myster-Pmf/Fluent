import { useState, useRef, useCallback } from 'react';
import { startRecording, assembleRecording } from '@/lib/audio';
import { useAudioStore } from '@/store/useAudioStore';

interface UseRecorderResult {
  isRecording: boolean;
  blob: Blob | null;
  durationSeconds: number;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  reset: () => void;
  stream: MediaStream | null;
}

export function useRecorder(): UseRecorderResult {
  const [isRecording, setIsRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const { setRecording: setGlobalRecording } = useAudioStore();

  const start = useCallback(async () => {
    try {
      const { recorder, stream: mediaStream } = await startRecording();
      
      recorderRef.current = recorder;
      chunksRef.current = [];
      setStream(mediaStream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(100); // collect chunks every 100ms
      setIsRecording(true);
      setGlobalRecording(true);
      
      startTimeRef.current = Date.now();
      timerRef.current = window.setInterval(() => {
        setDurationSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);

    } catch (e) {
      console.error('Failed to start recording', e);
      setIsRecording(false);
      setGlobalRecording(false);
    }
  }, [setGlobalRecording]);

  const stop = useCallback(() => {
    return new Promise<void>((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        resolve();
        return;
      }

      recorder.onstop = () => {
        if (chunksRef.current.length > 0) {
          const finalBlob = assembleRecording(chunksRef.current, recorder.mimeType);
          setBlob(finalBlob);
        }
        
        // Clean up stream tracks immediately
        if (stream) {
          stream.getTracks().forEach(t => t.stop());
          setStream(null);
        }

        setIsRecording(false);
        setGlobalRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
        resolve();
      };

      recorder.stop();
    });
  }, [stream, setGlobalRecording]);

  const reset = useCallback(() => {
    setBlob(null);
    setDurationSeconds(0);
    chunksRef.current = [];
  }, []);

  return { isRecording, blob, durationSeconds, start, stop, reset, stream };
}
