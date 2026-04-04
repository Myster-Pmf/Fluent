import { create } from 'zustand';

interface AudioState {
  isRecording: boolean;
  isPlaying: boolean;
  activePlayerId: string | null;

  setRecording: (isRecording: boolean) => void;
  setPlaying: (isPlaying: boolean, playerId?: string | null) => void;
  stopAllAudio: () => void;
}

export const useAudioStore = create<AudioState>((set) => ({
  isRecording: false,
  isPlaying: false,
  activePlayerId: null,

  setRecording: (isRecording) => set({ isRecording }),
  
  setPlaying: (isPlaying, playerId = null) => set({ 
    isPlaying,
    activePlayerId: isPlaying ? playerId : null
  }),

  stopAllAudio: () => set({ isPlaying: false, activePlayerId: null }),
}));
