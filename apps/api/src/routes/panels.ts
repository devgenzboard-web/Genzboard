import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket }

export const panelsRouter = new Hono<{ Bindings: Bindings }>()

const CreatePanelSchema = z.object({
  shotType: z.string().optional().default('medium'),
  cameraMove: z.string().optional().default('static'),
  cameraAngle: z.string().optional().default('eye_level'),
  actionDesc: z.string().optional(),
  dialog: z.string().optional(),
  voiceOver: z.string().optional(),
  sfx: z.string().optional(),
  musicNote: z.string().optional(),
  durationSec: z.number().optional().default(3.0),
  status: z.enum(['empty', 'draft', 'review', 'final']).optional().default('empty'),
})

const UpdatePanelSchema = CreatePanelSchema.partial().extend({
  imageUrl: z.string().optional(),
  imageR2Key: z.string().optional(),
  imageType: z.enum(['none', 'url', 'upload', 'sketch']).optional(),
})

// GET /scenes/:sceneId/panels — list panels for scene
panelsRouter.get('/scenes/:sceneId/panels', async (c) => {
  try {
    const { sceneId } = c.req.param()
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM panels WHERE scene_id = ? AND deleted_at IS NULL ORDER BY panel_number'
    ).bind(sceneId).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// POST /scenes/:sceneId/panels — create panel
panelsRouter.post('/scenes/:sceneId/panels', async (c) => {
  try {
    const { sceneId } = c.req.param()
    const body = await c.req.json()
    const input = CreatePanelSchema.parse(body)
    const id = nanoid()
    const now = new Date().toISOString()

    // Get project_id from scene
    const scene = await c.env.DB.prepare('SELECT project_id FROM scenes WHERE id = ?').bind(sceneId).first<{ project_id: string }>()
    if (!scene) return c.json({ success: false, data: null, error: 'Scene not found' }, 404)

    // Get next panel number
    const last = await c.env.DB.prepare(
      'SELECT MAX(panel_number) as max_num FROM panels WHERE scene_id = ? AND deleted_at IS NULL'
    ).bind(sceneId).first<{ max_num: number | null }>()
    const nextNumber = (last?.max_num ?? 0) + 1

    await c.env.DB.prepare(
      `INSERT INTO panels (id, scene_id, project_id, panel_number, shot_type, camera_move, camera_angle,
       action_desc, dialog, voice_over, sfx, music_note, duration_sec, image_type, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', ?, ?, ?)`
    ).bind(
      id, sceneId, scene.project_id, nextNumber,
      input.shotType, input.cameraMove, input.cameraAngle,
      input.actionDesc ?? null, input.dialog ?? null, input.voiceOver ?? null,
      input.sfx ?? null, input.musicNote ?? null, input.durationSec,
      input.status, now, now
    ).run()

    const panel = await c.env.DB.prepare('SELECT * FROM panels WHERE id = ?').bind(id).first()
    return c.json({ success: true, data: panel }, 201)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// PATCH /:panelId — update panel
panelsRouter.patch('/:panelId', async (c) => {
  try {
    const { panelId } = c.req.param()
    const body = await c.req.json()
    const input = UpdatePanelSchema.parse(body)
    const now = new Date().toISOString()

    const sets: string[] = ['updated_at = ?']
    const values: unknown[] = [now]

    if (input.shotType !== undefined)    { sets.push('shot_type = ?');    values.push(input.shotType) }
    if (input.cameraMove !== undefined)  { sets.push('camera_move = ?');  values.push(input.cameraMove) }
    if (input.cameraAngle !== undefined) { sets.push('camera_angle = ?'); values.push(input.cameraAngle) }
    if (input.actionDesc !== undefined)  { sets.push('action_desc = ?');  values.push(input.actionDesc) }
    if (input.dialog !== undefined)      { sets.push('dialog = ?');       values.push(input.dialog) }
    if (input.voiceOver !== undefined)   { sets.push('voice_over = ?');   values.push(input.voiceOver) }
    if (input.sfx !== undefined)         { sets.push('sfx = ?');          values.push(input.sfx) }
    if (input.musicNote !== undefined)   { sets.push('music_note = ?');   values.push(input.musicNote) }
    if (input.durationSec !== undefined) { sets.push('duration_sec = ?'); values.push(input.durationSec) }
    if (input.status !== undefined)      { sets.push('status = ?');       values.push(input.status) }
    if (input.imageUrl !== undefined)    { sets.push('image_url = ?');    values.push(input.imageUrl) }
    if (input.imageR2Key !== undefined)  { sets.push('image_r2_key = ?'); values.push(input.imageR2Key) }
    if (input.imageType !== undefined)   { sets.push('image_type = ?');   values.push(input.imageType) }

    values.push(panelId)
    await c.env.DB.prepare(`UPDATE panels SET ${sets.join(', ')} WHERE id = ?`).bind(...values).run()

    const panel = await c.env.DB.prepare('SELECT * FROM panels WHERE id = ?').bind(panelId).first()
    return c.json({ success: true, data: panel })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// DELETE /:panelId — soft delete
panelsRouter.delete('/:panelId', async (c) => {
  try {
    const { panelId } = c.req.param()
    const now = new Date().toISOString()
    await c.env.DB.prepare('UPDATE panels SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, panelId).run()
    return c.json({ success: true, data: { id: panelId, deletedAt: now } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
