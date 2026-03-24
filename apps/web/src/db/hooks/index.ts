import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../schema'
import type { Channel, ProjectSummary } from '@genzboard/types'

export function useChannels(): Channel[] | undefined {
  return useLiveQuery(
    () => db.channels
      .filter((c) => c.deletedAt === null || c.deletedAt === undefined)
      .sortBy('createdAt'),
    []
  )
}

export function useChannel(id: string | null | undefined): Channel | undefined {
  return useLiveQuery(
    () => (id ? db.channels.get(id) : undefined),
    [id]
  )
}

/** All projects where deletedAt is null, sorted by updatedAt desc */
export function useProjects(channelId?: string, contentType?: string) {
  return useLiveQuery(
    () => {
      const query = db.projects.filter((p) =>
        (p.deletedAt === null || p.deletedAt === undefined) &&
        (!channelId || p.channelId === channelId) &&
        (!contentType || p.contentType === contentType)
      )
      return query.sortBy('updatedAt').then((arr) => arr.reverse())
    },
    [channelId, contentType]
  )
}

/** Single project by id */
export function useProject(id: string | null | undefined) {
  return useLiveQuery(
    () => (id ? db.projects.get(id) : undefined),
    [id]
  )
}

/** Projects with computed summary fields */
export function useProjectSummaries(channelId?: string, contentType?: string): ProjectSummary[] | undefined {
  return useLiveQuery(async () => {
    const projects = await db.projects
      .filter((p) =>
        (p.deletedAt === null || p.deletedAt === undefined) &&
        (!channelId || p.channelId === channelId) &&
        (!contentType || p.contentType === contentType)
      )
      .sortBy('updatedAt')
      .then((arr) => arr.reverse())

    const summaries: ProjectSummary[] = []

    for (const p of projects) {
      const scenes = await db.scenes
        .where('projectId').equals(p.id)
        .filter((s) => s.deletedAt === null || s.deletedAt === undefined)
        .toArray()

      const panels = await db.panels
        .where('projectId').equals(p.id)
        .filter((pa) => pa.deletedAt === null || pa.deletedAt === undefined)
        .toArray()

      const totalDurationSec = panels.reduce((sum, pa) => sum + pa.durationSec, 0)
      const finalCount = panels.filter((pa) => pa.status === 'final').length
      const completionPct = panels.length === 0
        ? 0
        : Math.round((finalCount / panels.length) * 100)

      summaries.push({
        id: p.id,
        title: p.title,
        status: p.status,
        platform: p.platform,
        sceneCount: scenes.length,
        panelCount: panels.length,
        totalDurationSec: Math.round(totalDurationSec * 10) / 10,
        completionPct,
      })
    }

    return summaries
  }, [channelId, contentType])
}

/** Scenes for a project, sorted by sceneNumber */
export function useScenes(projectId: string | null | undefined) {
  return useLiveQuery(
    () => projectId
      ? db.scenes
          .where('projectId').equals(projectId)
          .filter((s) => s.deletedAt === null || s.deletedAt === undefined)
          .sortBy('sceneNumber')
      : [],
    [projectId]
  )
}

/** Panels for a scene, sorted by panelNumber */
export function usePanelsByScene(sceneId: string | null | undefined) {
  return useLiveQuery(
    () => sceneId
      ? db.panels
          .where('sceneId').equals(sceneId)
          .filter((p) => p.deletedAt === null || p.deletedAt === undefined)
          .sortBy('panelNumber')
      : [],
    [sceneId]
  )
}

/** Characters for a channel, sorted by sortOrder */
export function useCharacters(channelId: string | null | undefined) {
  return useLiveQuery(
    () => channelId
      ? db.characters
          .where('channelId').equals(channelId)
          .filter((c) => c.deletedAt === null || c.deletedAt === undefined)
          .sortBy('sortOrder')
      : [],
    [channelId]
  )
}

/** World assets for a channel, sorted by sortOrder */
export function useWorldAssets(channelId: string | null | undefined) {
  return useLiveQuery(
    () => channelId
      ? db.worldAssets
          .where('channelId').equals(channelId)
          .filter((a) => a.deletedAt === null || a.deletedAt === undefined)
          .sortBy('sortOrder')
      : [],
    [channelId]
  )
}

/** Sketch for a specific panel */
export function useSketch(panelId: string | null | undefined) {
  return useLiveQuery(
    () => panelId
      ? db.sketches.where('panelId').equals(panelId).first()
      : undefined,
    [panelId]
  )
}

/** Pending sync log entries (synced = false) */
export function usePendingSync() {
  return useLiveQuery(
    () => db.syncLog.where('synced').equals(0).toArray(),
    []
  )
}
