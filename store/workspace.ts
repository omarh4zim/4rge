import { create } from 'zustand';

/**
 * Editor preferences shared by the item workspace and Settings → Editor.
 * Item content and drafts live in the item page itself (keyed by item id).
 */
interface WorkspaceState {
  editorFontSize: number;
  soundEnabled: boolean;
  setEditorFontSize: (size: number) => void;
  setSoundEnabled: (enabled: boolean) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  editorFontSize: 14,
  soundEnabled: false, // muted by default (doc 04)
  setEditorFontSize: (size) => set({ editorFontSize: size }),
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
}));
