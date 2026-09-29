import { create } from 'zustand'

export type TabState = 'instructions' | 'code' | 'preview'

interface WorkspaceState {
  code: string
  starterCode: string
  instructions: string
  assertions: any[]
  questId: string
  xpBounty: number
  track: 'A' | 'B'
  title: string
  activeMobileTab: TabState
  triggerSubmit: number
  triggerRun: number
  editorFontSize: number
  soundEnabled: boolean
  setEditorFontSize: (size: number) => void
  setSoundEnabled: (enabled: boolean) => void
  setTriggerSubmit: () => void
  setTriggerRun: () => void
  setCode: (code: string) => void
  setStarterCode: (code: string) => void
  setActiveMobileTab: (tab: TabState) => void
  setQuestData: (data: Partial<WorkspaceState>) => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => {
  const store = {
    code: '',
    starterCode: '',
    instructions: '',
    assertions: [],
    questId: '',
    xpBounty: 20,
    track: 'B' as 'B' | 'A', // default
    title: '',
    activeMobileTab: 'instructions' as TabState,
    triggerSubmit: 0,
    triggerRun: 0,
    editorFontSize: 14,
    soundEnabled: true,
    setEditorFontSize: (size: number) => set({ editorFontSize: size }),
    setSoundEnabled: (enabled: boolean) => set({ soundEnabled: enabled }),
    setTriggerSubmit: () => set((state) => ({ triggerSubmit: state.triggerSubmit + 1 })),
    setTriggerRun: () => set((state) => ({ triggerRun: state.triggerRun + 1 })),
    setCode: (code: string) => set({ code }),
    setStarterCode: (code: string) => set({ starterCode: code }),
    setActiveMobileTab: (tab: TabState) => set({ activeMobileTab: tab }),
    setQuestData: (data: Partial<WorkspaceState>) => set({ ...data })
  };
  if (typeof window !== 'undefined') {
    (window as any).__store = { set };
  }
  return store;
})
