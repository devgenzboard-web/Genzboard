import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket }

export const scenesRouter = new Hono<{ Bindings: Bindings }>()

const CreateSceneSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  location: z.string().optional(),
  timeOfDay: z.enum(['day', 'night', 'dusk', 'dawn', 'interior']).optional().default('day'),
  mood: z.string().optional(),
})

const UpdateSceneSchema = CreateSceneSchema.partial()

// POST /projects/:id/scenes — create scene
scenesRouter.post('/projects/:id/scenes', async (c) => {
  try {
    const projectId = c.req.param('id')
    const body = await c.req.json()
    const input = CreateSceneSchema.parse(body)
    const id = nanoid()
    const now = new Date().toISOString()

    // Get next scene number
    const last = await c.env.DB.prepare(
      'SELECT MAX(scene_number) as max_num FROM scenes WHERE project_id = ? AND deleted_at IS NULL'
    ).bind(projectId).first<{ max_num: number | null }>()
    const nextNumber = (last?.max_num ?? 0) + 1

    await c.env.DB.prepare(
      `INSERT INTO scenes (id, project_id, scene_number, title, description, location, time_of_day, mood, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id, projectId, nextNumber, input.title,
      input.description ?? null, input.location ?? null,
      input.timeOfDay, input.mood ?? null,
      now, now
    ).run()

    const scene = await c.env.DB.prepare('SELECT * FROM scenes WHERE id = ?').bind(id).first()
    return c.json({ success: true, data: scene }, 201)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// PATCH /:sceneId — update scene
scenesRouter.patch('/:sceneId', async (c) => {
  try {
    const { sceneId } = c.req.param()
    const body = await c.req.json()
    const input = UpdateSceneSchema.parse(body)
    const now = new Date().toISOString()

    const sets: string[] = ['updated_at = ?']
    const values: unknown[] = [now]

    if (input.title !== undefined)       { sets.push('title = ?');        values.push(input.title) }
    if (input.description !== undefined) { sets.push('description = ?');  values.push(input.description) }
    if (input.location !== undefined)    { sets.push('location = ?');     values.push(input.location) }
    if (input.timeOfDay !== undefined)   { sets.push('time_of_day = ?');  values.push(input.timeOfDay) }
    if (input.mood !== undefined)        { sets.push('mood = ?');         values.push(input.mood) }

    values.push(sceneId)
    await c.env.DB.prepare(`UPDATE scenes SET ${sets.join(', ')} WHERE id = ?`).bind(...values).run()

    const scene = await c.env.DB.prepare('SELECT * FROM scenes WHERE id = ?').bind(sceneId).first()
    return c.json({ success: true, data: scene })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// DELETE /:sceneId — soft delete
scenesRouter.delete('/:sceneId', async (c) => {
  try {
    const { sceneId } = c.req.param()
    const now = new Date().toISOString()
    await c.env.DB.prepare('UPDATE scenes SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, sceneId).run()
    return c.json({ success: true, data: { id: sceneId, deletedAt: now } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
