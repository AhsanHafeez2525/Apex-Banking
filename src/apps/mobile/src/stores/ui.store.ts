import { create } from 'zustand';

interface UiState {
  isPrivacyOverlayVisible: boolean;
  setPrivacyOverlayVisible: (value: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isPrivacyOverlayVisible: false,
  setPrivacyOverlayVisible: (value) => set({ isPrivacyOverlayVisible: value }),
}));
