import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { ContentType } from '@genzboard/types'

interface ProjectStore {
  activeProjectId: string | null
  activeChannelId: string | null
  activeContentType: ContentType | null
  setActiveProjectId: (id: string | null) => void
  setActiveChannelId: (id: string | null) => void
  setActiveContentType: (type: ContentType | null) => void
}

export const useProjectStore = create<ProjectStore>()(
  immer((set) => ({
    activeProjectId: null,
    activeChannelId: null,
    activeContentType: null,
    setActiveProjectId: (id) => set((s) => { s.activeProjectId = id }),
    setActiveChannelId: (id) => set((s) => { s.activeChannelId = id }),
    setActiveContentType: (type) => set((s) => { s.activeContentType = type }),
  }))
)
