import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsStore {
  anthropicKey: string;
  openaiKey: string;
  setAnthropicKey: (key: string) => void;
  setOpenaiKey: (key: string) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      anthropicKey: '',
      openaiKey: '',
      setAnthropicKey: (key) => set({ anthropicKey: key }),
      setOpenaiKey: (key) => set({ openaiKey: key }),
    }),
    { name: 'kdp-settings' }
  )
);
