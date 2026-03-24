import { nanoid } from 'nanoid'
import { db } from './schema'
import type {
  Channel, Character, WorldAsset,
  Project,
  CreateChannelInput, UpdateChannelInput,
  CreateProjectInput, UpdateProjectInput,
  CreateSceneInput, UpdatePanelInput,
  CreateCharacterInput, CreateWorldAssetInput,
  SyncOperation,
} from '@genzboard/types'

// ── Helpers ─────────────────────────────────────────────────

function now() {
  return new Date().toISOString()
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

async function queueSync(
  tableName: string,
  recordId: string,
  operation: SyncOperation,
  payload: Record<string, unknown> | null = null
) {
  await db.syncLog.add({
    id: nanoid(),
    tableName,
    recordId,
    operation,
    payload: payload ? JSON.stringify(payload) : null,
    synced: 0,
    createdAt: now(),
  })
}

export async function createChannel(input: CreateChannelInput): Promise<Channel> {
  const id = nanoid()
  const timestamp = now()
  const channel: Channel = {
    id,
    name: input.name,
    description: input.description ?? null,
    niche: input.niche ?? null,
    genre: input.genre ?? null,
    targetAudience: input.targetAudience ?? 'indo',
    logoUrl: input.logoUrl ?? null,
    logoR2Key: null,
    bgImageUrl: input.bgImageUrl ?? null,
    bgImageR2Key: null,
    brandColor: input.brandColor ?? '#e8614a',
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.channels.add(channel)
  void queueSync('channels', id, 'insert', channel as unknown as Record<string, unknown>).catch(() => {})
  return channel
}

export async function updateChannel(id: string, input: UpdateChannelInput): Promise<void> {
  const changes = { ...input, updatedAt: now() }
  await db.channels.update(id, changes)
  void queueSync('channels', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deleteChannel(id: string): Promise<void> {
  const timestamp = now()
  await db.channels.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('channels', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

// ── Project Actions ─────────────────────────────────────────

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const id = nanoid()
  const timestamp = now()
  const project: Project = {
    id,
    channelId: input.channelId,
    contentType: input.contentType,
    title: input.title,
    slug: slugify(input.title),
    description: input.description ?? null,
    platform: input.platform ?? 'youtube',
    status: 'draft',
    thumbnailUrl: null,
    thumbnailR2Key: null,
    logline: input.logline ?? null,
    premise: input.premise ?? null,
    mood: input.mood ?? null,
    colorPalette: input.colorPalette ?? [],
    targetDuration: input.targetDuration ?? 180,
    estimatedUploadDate: input.estimatedUploadDate ?? null,
    ytTitle: null,
    ytDescription: null,
    ytTags: [],
    ytCategory: null,
    ytVisibility: 'public',
    referenceLinks: [],
    internalNotes: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.projects.add(project)
  void queueSync('projects', id, 'insert', project as unknown as Record<string, unknown>).catch(() => {})
  return project
}

export async function updateProject(id: string, input: UpdateProjectInput) {
  const changes = { ...input, updatedAt: now() }
  await db.projects.update(id, changes)
  void queueSync('projects', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deleteProject(id: string) {
  const timestamp = now()
  await db.projects.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('projects', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

// ── Scene Actions ───────────────────────────────────────────

export async function createScene(projectId: string, input: CreateSceneInput) {
  const id = nanoid()
  const timestamp = now()

  // Auto-increment sceneNumber
  const existing = await db.scenes
    .where('projectId').equals(projectId)
    .filter((s) => s.deletedAt === null || s.deletedAt === undefined)
    .sortBy('sceneNumber')
  const nextNumber = existing.length > 0
    ? existing[existing.length - 1].sceneNumber + 1
    : 1

  const scene = {
    id,
    projectId,
    sceneNumber: nextNumber,
    title: input.title,
    description: input.description ?? null,
    location: input.location ?? null,
    timeOfDay: input.timeOfDay ?? 'day' as const,
    mood: input.mood ?? null,
    colorPalette: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.scenes.add(scene)
  void queueSync('scenes', id, 'insert', scene as unknown as Record<string, unknown>).catch(() => {})
  return scene
}

export async function updateScene(id: string, input: Partial<CreateSceneInput>) {
  const changes = { ...input, updatedAt: now() }
  await db.scenes.update(id, changes)
  void queueSync('scenes', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deleteScene(id: string) {
  const timestamp = now()
  await db.scenes.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('scenes', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

export async function reorderScenes(projectId: string, orderedIds: string[]) {
  await db.transaction('rw', db.scenes, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.scenes.update(orderedIds[i], { sceneNumber: i + 1, updatedAt: now() })
    }
  })
  // Note: reorder is local-only, full sync handled separately
  void projectId // used for context
}

// ── Panel Actions ───────────────────────────────────────────

export async function createPanel(sceneId: string, projectId: string) {
  const id = nanoid()
  const timestamp = now()

  const existing = await db.panels
    .where('sceneId').equals(sceneId)
    .filter((p) => p.deletedAt === null || p.deletedAt === undefined)
    .sortBy('panelNumber')
  const nextNumber = existing.length > 0
    ? existing[existing.length - 1].panelNumber + 1
    : 1

  const panel = {
    id,
    sceneId,
    projectId,
    panelNumber: nextNumber,
    shotType: 'medium' as const,
    cameraMove: 'static' as const,
    cameraAngle: 'eye_level' as const,
    actionDesc: null,
    dialog: null,
    voiceOver: null,
    sfx: null,
    musicNote: null,
    durationSec: 3.0,
    imageUrl: null,
    imageR2Key: null,
    imageType: 'none' as const,
    status: 'empty' as const,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.panels.add(panel)
  void queueSync('panels', id, 'insert', panel as unknown as Record<string, unknown>).catch(() => {})
  return panel
}

export async function updatePanel(id: string, input: UpdatePanelInput) {
  const changes = { ...input, updatedAt: now() }
  await db.panels.update(id, changes)
  void queueSync('panels', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deletePanel(id: string) {
  const timestamp = now()
  await db.panels.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('panels', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

export async function reorderPanels(sceneId: string, orderedIds: string[]) {
  await db.transaction('rw', db.panels, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.panels.update(orderedIds[i], { panelNumber: i + 1, updatedAt: now() })
    }
  })
  void sceneId
}

// ── Character Actions ───────────────────────────────────────

export async function createCharacter(channelId: string, input: CreateCharacterInput) {
  const id = nanoid()
  const timestamp = now()

  const existing = await db.characters
    .where('channelId').equals(channelId)
    .filter((c) => c.deletedAt === null || c.deletedAt === undefined)
    .toArray()

  const character: Character = {
    id,
    channelId,
    name: input.name,
    nickname: input.nickname ?? null,
    role: input.role ?? 'supporting' as const,
    description: input.description ?? null,
    colorTag: input.colorTag ?? '#e8614a',
    imageUrl: input.imageUrl ?? null,
    sortOrder: existing.length,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.characters.add(character)
  void queueSync('characters', id, 'insert', character as unknown as Record<string, unknown>).catch(() => {})
  return character
}

export async function updateCharacter(id: string, input: Partial<CreateCharacterInput>) {
  const changes = { ...input, updatedAt: now() }
  await db.characters.update(id, changes)
  void queueSync('characters', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deleteCharacter(id: string) {
  const timestamp = now()
  await db.characters.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('characters', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

// ── World Asset Actions ─────────────────────────────────────

export async function createWorldAsset(channelId: string, input: CreateWorldAssetInput) {
  const id = nanoid()
  const timestamp = now()

  const existing = await db.worldAssets
    .where('channelId').equals(channelId)
    .filter((a) => a.deletedAt === null || a.deletedAt === undefined)
    .toArray()

  const asset: WorldAsset = {
    id,
    channelId,
    type: input.type,
    title: input.title,
    description: input.description ?? null,
    imageUrl: input.imageUrl ?? null,
    imageR2Key: null,
    tags: input.tags ?? [],
    sortOrder: existing.length,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  }
  await db.worldAssets.add(asset)
  void queueSync('world_assets', id, 'insert', asset as unknown as Record<string, unknown>).catch(() => {})
  return asset
}

export async function updateWorldAsset(id: string, input: Partial<CreateWorldAssetInput>) {
  const changes = { ...input, updatedAt: now() }
  await db.worldAssets.update(id, changes)
  void queueSync('world_assets', id, 'update', changes as unknown as Record<string, unknown>).catch(() => {})
}

export async function deleteWorldAsset(id: string) {
  const timestamp = now()
  await db.worldAssets.update(id, { deletedAt: timestamp, updatedAt: timestamp })
  void queueSync('world_assets', id, 'delete', { deletedAt: timestamp }).catch(() => {})
}

// ── Panel ↔ Character Actions ───────────────────────────────

export async function setPanelCharacters(panelId: string, characterIds: string[]) {
  await db.transaction('rw', db.panelCharacters, async () => {
    await db.panelCharacters.where('panelId').equals(panelId).delete()
    for (const characterId of characterIds) {
      await db.panelCharacters.add({
        panelId,
        characterId,
        expression: null,
        position: null,
      })
    }
  })
}

// ── Sketch Actions ──────────────────────────────────────────

export async function saveSketch(
  panelId: string,
  canvasJson: string,
  thumbnailB64: string | null
) {
  const timestamp = now()
  const existing = await db.sketches.where('panelId').equals(panelId).first()

  if (existing) {
    await db.sketches.update(existing.id, {
      canvasJson,
      thumbnailB64,
      updatedAt: timestamp,
    })
  } else {
    await db.sketches.add({
      id: nanoid(),
      panelId,
      canvasJson,
      thumbnailB64,
      canvasWidth: 960,
      canvasHeight: 540,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
  }
}
