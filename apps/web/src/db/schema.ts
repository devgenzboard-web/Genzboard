import Dexie, { type EntityTable, type Table } from 'dexie'
import { nanoid } from 'nanoid'
import type {
  Channel, Project, Character, WorldAsset, Scene, Panel,
  PanelCharacter, PanelAsset, Sketch, Script, SyncLogEntry
} from '@genzboard/types'

export class GenzboardDB extends Dexie {
  channels!:        EntityTable<Channel, 'id'>
  projects!:        EntityTable<Project, 'id'>
  characters!:      EntityTable<Character, 'id'>
  worldAssets!:     EntityTable<WorldAsset, 'id'>
  scenes!:          EntityTable<Scene, 'id'>
  panels!:          EntityTable<Panel, 'id'>
  panelCharacters!: Table<PanelCharacter>
  panelAssets!:     Table<PanelAsset>
  sketches!:        EntityTable<Sketch, 'id'>
  scripts!:         EntityTable<Script, 'id'>
  syncLog!:         EntityTable<SyncLogEntry, 'id'>

  constructor() {
    super('genzboard_v4')
    this.version(1).stores({
      channels:        '&id, deletedAt',
      projects:        '&id, channelId, contentType, status, updatedAt',
      characters:      '&id, projectId, role',
      worldAssets:     '&id, projectId, type',
      scenes:          '&id, projectId, sceneNumber, [projectId+sceneNumber]',
      panels:          '&id, sceneId, projectId, status, [sceneId+panelNumber]',
      panelCharacters: '[panelId+characterId], panelId, characterId',
      panelAssets:     '[panelId+assetId], panelId, assetId',
      sketches:        '&id, &panelId',
      scripts:         '&id, &projectId',
      syncLog:         '&id, synced, tableName',
    })

    this.version(2).stores({
      channels:        '&id, deletedAt',
      projects:        '&id, channelId, contentType, status, updatedAt',
      characters:      '&id, channelId, role',
      worldAssets:     '&id, channelId, type',
      scenes:          '&id, projectId, sceneNumber, [projectId+sceneNumber]',
      panels:          '&id, sceneId, projectId, status, [sceneId+panelNumber]',
      panelCharacters: '[panelId+characterId], panelId, characterId',
      panelAssets:     '[panelId+assetId], panelId, assetId',
      sketches:        '&id, &panelId',
      scripts:         '&id, &projectId',
      syncLog:         '&id, synced, tableName',
    }).upgrade(tx => {
      return tx.table('characters').toCollection().modify(char => {
        if ((char as any).projectId && !(char as any).channelId) {
          (char as any).channelId = (char as any).projectId
          delete (char as any).projectId
        }
      }).then(() => {
        return tx.table('worldAssets').toCollection().modify(asset => {
          if ((asset as any).projectId && !(asset as any).channelId) {
            (asset as any).channelId = (asset as any).projectId
            delete (asset as any).projectId
          }
        })
      })
    })
  }
}

export const db = new GenzboardDB()

db.on('ready', async () => {
  try {
    const count = await db.channels.count()
    if (count === 0) {
      const now = new Date().toISOString()
      const channelId = nanoid()
      const projId = nanoid()

      await db.channels.add({
        id: channelId,
        name: 'Demo Channel',
        description: 'Channel demo untuk eksplorasi Genzboard',
        niche: 'Animation',
        genre: 'Tutorial',
        targetAudience: 'indo',
        logoUrl: null,
        logoR2Key: null,
        bgImageUrl: null,
        bgImageR2Key: null,
        brandColor: '#e8614a',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })

      await db.projects.add({
        id: projId,
        channelId,
        contentType: 'long',
        title: 'The Lost Signal',
        slug: 'the-lost-signal',
        description: 'Seorang insinyur menemukan sinyal misterius yang mengancam eksistensi AI.',
        platform: 'youtube',
        status: 'in_progress',
        thumbnailUrl: null,
        thumbnailR2Key: null,
        logline: 'Seorang insinyur menemukan sinyal misterius yang mengancam eksistensi AI.',
        premise: null,
        mood: 'dark',
      colorPalette: ['#e8614a', '#d85a30', '#0d8a5e'],
        targetDuration: 300,
        estimatedUploadDate: null,
        ytTitle: null,
        ytDescription: null,
        ytTags: [],
        ytCategory: null,
        ytVisibility: 'public',
        referenceLinks: [],
        internalNotes: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })

      const chars = [
      { name: 'Reza', nickname: 'RZ', role: 'protagonist' as const, colorTag: '#e8614a' },
        { name: 'Mira', nickname: 'MR', role: 'deuteragonist' as const, colorTag: '#d85a30' },
        { name: 'Nano', nickname: 'NA', role: 'antagonist' as const, colorTag: '#f0a050' },
      ]
      const charIds: string[] = []
      for (let i = 0; i < chars.length; i++) {
        const id = nanoid()
        charIds.push(id)
        await db.characters.add({
          id, channelId: channelId, ...chars[i], description: null,
          imageUrl: null, sortOrder: i, createdAt: now, updatedAt: now, deletedAt: null,
        })
      }

      const sceneId = nanoid()
      await db.scenes.add({
        id: sceneId, projectId: projId, sceneNumber: 1, title: 'Opening',
        description: null, location: null, timeOfDay: 'night', mood: 'atmospheric',
        colorPalette: null, createdAt: now, updatedAt: now, deletedAt: null,
      })

      const panels = [
        { shot: 'extreme_wide' as const, action: 'Kota futuristik dari udara.', status: 'final' as const, dur: 4.5 },
        { shot: 'medium' as const, action: 'Reza berdiri di tepi atap.', status: 'final' as const, dur: 3.0 },
        { shot: 'close_up' as const, action: 'Wajah Reza - mata penuh determinasi.', status: 'review' as const, dur: 2.5 },
        { shot: 'pov' as const, action: 'Layar perangkat - sinyal aneh berkedip.', status: 'draft' as const, dur: 3.5 },
      ]
      for (let i = 0; i < panels.length; i++) {
        const panelId = nanoid()
        await db.panels.add({
          id: panelId, sceneId, projectId: projId, panelNumber: i + 1,
          shotType: panels[i].shot, cameraMove: 'static', cameraAngle: 'eye_level',
          actionDesc: panels[i].action, dialog: null, voiceOver: null, sfx: null, musicNote: null,
          durationSec: panels[i].dur, imageUrl: null, imageR2Key: null, imageType: 'none',
          status: panels[i].status, createdAt: now, updatedAt: now, deletedAt: null,
        })
        if (i < 2) {
          await db.panelCharacters.add({
            panelId, characterId: charIds[0], expression: null, position: 'center',
          })
        }
      }
    }
  } catch (err) {
    console.warn('Seed data failed, skipping:', err)
  }
})
