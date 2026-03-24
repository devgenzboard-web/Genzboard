// ============================================================
// @framedraft/types — Shared TypeScript interfaces
// Used by both apps/web and apps/api
// ============================================================

// ── Enums ──────────────────────────────────────────────────

export type TargetAudience = 'indo' | 'international'
export type ContentType    = 'short' | 'long'

export interface Channel {
  id:             string
  name:           string
  description:    string | null
  niche:          string | null
  genre:          string | null
  targetAudience: TargetAudience
  logoUrl:        string | null
  logoR2Key:      string | null
  bgImageUrl:     string | null
  bgImageR2Key:   string | null
  brandColor:     string
  createdAt:      string
  updatedAt:      string
  deletedAt:      string | null
}

export interface CreateChannelInput {
  name:            string
  description?:    string
  niche?:          string
  genre?:          string
  targetAudience?: TargetAudience
  logoUrl?:        string
  bgImageUrl?:     string
  brandColor?:     string
}

export interface UpdateChannelInput extends Partial<CreateChannelInput> {}

export type ProjectStatus = 'draft' | 'in_progress' | 'review' | 'published'
export type ProjectPlatform = 'animation' | 'youtube' | 'instagram' | 'tiktok' | 'film' | 'other'
export type ProjectMood = 'dark' | 'thriller' | 'emotional' | 'atmospheric' | 'tense' | 'fun' | 'epic' | 'calm'
export type YtVisibility = 'public' | 'private' | 'unlisted'

export type CharacterRole = 'protagonist' | 'deuteragonist' | 'antagonist' | 'supporting' | 'extra'

export type WorldAssetType = 'setting' | 'prop' | 'mood_ref' | 'color_ref' | 'sound_ref'

export type TimeOfDay = 'day' | 'night' | 'dusk' | 'dawn' | 'interior'

export type ShotType =
  | 'extreme_wide' | 'wide' | 'medium_wide' | 'medium' | 'medium_close'
  | 'close_up' | 'extreme_close' | 'pov' | 'over_shoulder'
  | 'two_shot' | 'insert' | 'cutaway'

export type CameraMove =
  | 'static' | 'pan' | 'tilt' | 'zoom_in' | 'zoom_out' | 'tracking' | 'handheld'

export type CameraAngle =
  | 'eye_level' | 'low' | 'high' | 'dutch' | 'birds_eye' | 'worms_eye'

export type PanelStatus = 'empty' | 'draft' | 'review' | 'final'
export type ImageType   = 'none' | 'url' | 'upload' | 'sketch'
export type ScriptMode  = 'compiled' | 'manual'

export type CharacterExpression =
  | 'neutral' | 'happy' | 'angry' | 'sad' | 'scared' | 'surprised' | string

export type CharacterPosition = 'left' | 'center' | 'right' | 'background' | 'offscreen'

// ── Domain Models ──────────────────────────────────────────

export interface Project {
  id:                   string
  channelId:            string
  contentType:          ContentType
  title:                string
  slug:                 string
  description:          string | null
  platform:             ProjectPlatform
  status:               ProjectStatus
  thumbnailUrl:         string | null
  thumbnailR2Key:       string | null
  logline:              string | null
  premise:              string | null
  mood:                 ProjectMood | null
  colorPalette:         string[]
  targetDuration:       number
  estimatedUploadDate:  string | null
  // YouTube / distribution
  ytTitle:              string | null
  ytDescription:        string | null
  ytTags:               string[]
  ytCategory:           string | null
  ytVisibility:         YtVisibility
  referenceLinks:       { url: string; label: string }[]
  internalNotes:        string | null
  createdAt:            string
  updatedAt:            string
  deletedAt:            string | null
}

export interface ProjectSummary extends Pick<Project, 'id' | 'title' | 'status' | 'platform'> {
  sceneCount:       number
  panelCount:       number
  totalDurationSec: number
  completionPct:    number
}

export interface ProjectCardData {
  id:                   string
  channelId:            string
  contentType:          ContentType
  title:                string
  description:          string | null
  platform:             ProjectPlatform
  status:               ProjectStatus
  thumbnailUrl:         string | null
  colorPalette:         string[] | undefined
  updatedAt:            string | undefined
  estimatedUploadDate:  string | null
  sceneCount:           number
  panelCount:           number
  totalDurationSec:     number
  completionPct:        number
}

export interface Character {
  id:          string
  channelId:   string
  name:        string
  nickname:    string | null
  role:        CharacterRole
  description: string | null
  colorTag:    string              // hex color
  imageUrl:    string | null
  sortOrder:   number
  createdAt:   string
  updatedAt:   string
  deletedAt:   string | null
}

export interface WorldAsset {
  id:          string
  channelId:   string
  type:        WorldAssetType
  title:       string
  description: string | null
  imageUrl:    string | null
  imageR2Key:  string | null
  tags:        string[]
  sortOrder:   number
  createdAt:   string
  updatedAt:   string
  deletedAt:   string | null
}

export interface Scene {
  id:           string
  projectId:    string
  sceneNumber:  number
  title:        string
  description:  string | null
  location:     string | null
  timeOfDay:    TimeOfDay
  mood:         string | null
  colorPalette: string[] | null    // override project palette
  createdAt:    string
  updatedAt:    string
  deletedAt:    string | null
}

export interface SceneSummary extends Pick<Scene, 'id' | 'projectId' | 'sceneNumber' | 'title'> {
  panelCount:       number
  totalDurationSec: number
  finalCount:       number
}

export interface Panel {
  id:           string
  sceneId:      string
  projectId:    string
  panelNumber:  number
  shotType:     ShotType
  cameraMove:   CameraMove
  cameraAngle:  CameraAngle
  actionDesc:   string | null
  dialog:       string | null
  voiceOver:    string | null
  sfx:          string | null
  musicNote:    string | null
  durationSec:  number
  imageUrl:     string | null
  imageR2Key:   string | null
  imageType:    ImageType
  status:       PanelStatus
  createdAt:    string
  updatedAt:    string
  deletedAt:    string | null
}

export interface PanelCharacter {
  panelId:     string
  characterId: string
  expression:  CharacterExpression | null
  position:    CharacterPosition   | null
}

export interface PanelAsset {
  panelId: string
  assetId: string
}

export interface Sketch {
  id:           string
  panelId:      string
  canvasJson:   string             // Fabric.js serialized JSON
  thumbnailB64: string | null      // base64 PNG ~200x113
  canvasWidth:  number
  canvasHeight: number
  createdAt:    string
  updatedAt:    string
}

export interface Script {
  id:        string
  projectId: string
  mode:      ScriptMode
  content:   string | null         // TipTap JSON (manual mode only)
  updatedAt: string
}

// ── Sync (IndexedDB only, not in D1) ──────────────────────

export type SyncOperation = 'insert' | 'update' | 'delete'

export interface SyncLogEntry {
  id:        string
  tableName: string
  recordId:  string
  operation: SyncOperation
  payload:   string | null         // JSON snapshot
  synced:    0 | 1                 // 0=false 1=true (Dexie can't index booleans)
  createdAt: string
}

// ── API Request / Response shapes ─────────────────────────

export interface ApiResponse<T> {
  success: boolean
  data:    T | null
  error:   string | null
}

export interface CreateProjectInput {
  channelId:            string
  contentType:          ContentType
  title:                string
  description?:         string
  platform?:            ProjectPlatform
  logline?:             string
  premise?:             string
  mood?:                ProjectMood
  colorPalette?:        string[]
  targetDuration?:      number
  estimatedUploadDate?: string
}

export interface UpdateProjectInput {
  title?:               string
  description?:         string | null
  platform?:            ProjectPlatform
  status?:              ProjectStatus
  logline?:             string | null
  premise?:             string | null
  mood?:                ProjectMood | null
  colorPalette?:        string[]
  targetDuration?:      number
  estimatedUploadDate?: string | null
  thumbnailUrl?:        string | null
  thumbnailR2Key?:      string | null
  // YouTube / distribution
  ytTitle?:             string | null
  ytDescription?:       string | null
  ytTags?:              string[]
  ytCategory?:          string | null
  ytVisibility?:        YtVisibility
  referenceLinks?:      { url: string; label: string }[]
  internalNotes?:       string | null
}

export interface CreateSceneInput {
  title:        string
  description?: string
  location?:    string
  timeOfDay?:   TimeOfDay
  mood?:        string
}

export interface CreatePanelInput {
  shotType?:    ShotType
  cameraMove?:  CameraMove
  cameraAngle?: CameraAngle
  actionDesc?:  string
  dialog?:      string
  voiceOver?:   string
  sfx?:         string
  musicNote?:   string
  durationSec?: number
  status?:      PanelStatus
}

export interface UpdatePanelInput extends Partial<CreatePanelInput> {
  imageUrl?:    string
  imageR2Key?:  string
  imageType?:   ImageType
}

export interface CreateCharacterInput {
  name:         string
  nickname?:    string
  role?:        CharacterRole
  description?: string
  colorTag?:    string
  imageUrl?:    string
}

export interface CreateWorldAssetInput {
  type:         WorldAssetType
  title:        string
  description?: string
  imageUrl?:    string
  tags?:        string[]
}

// ── UI State helpers ──────────────────────────────────────

export interface PanelWithCharacters extends Panel {
  characters: Character[]
}

export interface SceneWithPanels extends Scene {
  panels: PanelWithCharacters[]
}

export interface ProjectWithScenes extends Project {
  scenes:     SceneWithPanels[]
  characters: Character[]
  assets:     WorldAsset[]
}

// ── Constants (re-exported for convenience) ───────────────

export const SHOT_TYPE_LABELS: Record<ShotType, string> = {
  extreme_wide:  'Extreme Wide',
  wide:          'Wide Shot',
  medium_wide:   'Med Wide',
  medium:        'Medium',
  medium_close:  'Med Close',
  close_up:      'Close Up',
  extreme_close: 'Extreme CU',
  pov:           'POV',
  over_shoulder: 'Over Shoulder',
  two_shot:      'Two Shot',
  insert:        'Insert',
  cutaway:       'Cutaway',
}

export const CAMERA_MOVE_LABELS: Record<CameraMove, string> = {
  static:   'Static',
  pan:      'Pan',
  tilt:     'Tilt',
  zoom_in:  'Zoom In',
  zoom_out: 'Zoom Out',
  tracking: 'Tracking',
  handheld: 'Handheld',
}

export const PANEL_STATUS_LABELS: Record<PanelStatus, string> = {
  empty:  'Empty',
  draft:  'Draft',
  review: 'Review',
  final:  'Final',
}

export const PANEL_STATUS_COLORS: Record<PanelStatus, string> = {
  empty:  '#303038',
  draft:  '#9d99ff',
  review: '#f0a050',
  final:  '#1d9e75',
}

export const CAMERA_ANGLE_LABELS: Record<CameraAngle, string> = {
  eye_level: 'Eye Level',
  low:       'Low Angle',
  high:      'High Angle',
  dutch:     'Dutch Angle',
  birds_eye: "Bird's Eye",
  worms_eye: "Worm's Eye",
}
