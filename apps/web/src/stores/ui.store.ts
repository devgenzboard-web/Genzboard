import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface UIStore {
  selectedPanelId:   string | null
  activeSceneId:     string | null
  detailSidebarOpen: boolean
  isOnline:          boolean
  isSyncing:         boolean
  setSelectedPanel:  (id: string | null) => void
  setActiveScene:    (id: string | null) => void
  setDetailSidebar:  (open: boolean) => void
  setOnline:         (v: boolean) => void
  setSyncing:        (v: boolean) => void
}

export const useUIStore = create<UIStore>()(
  immer((set) => ({
    selectedPanelId:   null,
    activeSceneId:     null,
    detailSidebarOpen: false,
    isOnline:          navigator.onLine,
    isSyncing:         false,
    setSelectedPanel:  (id)   => set((s) => { s.selectedPanelId = id; s.detailSidebarOpen = id !== null }),
    setActiveScene:    (id)   => set((s) => { s.activeSceneId = id }),
    setDetailSidebar:  (open) => set((s) => { s.detailSidebarOpen = open }),
    setOnline:         (v)    => set((s) => { s.isOnline = v }),
    setSyncing:        (v)    => set((s) => { s.isSyncing = v }),
  }))
)
