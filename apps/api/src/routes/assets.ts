import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket }

export const assetsRouter = new Hono<{ Bindings: Bindings }>()

const CreateAssetSchema = z.object({
  type: z.enum(['setting', 'prop', 'mood_ref', 'color_ref', 'sound_ref']),
  title: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

const UpdateAssetSchema = CreateAssetSchema.partial()

// POST /projects/:id/assets — create world asset
assetsRouter.post('/projects/:id/assets', async (c) => {
  try {
    const projectId = c.req.param('id')
    const body = await c.req.json()
    const input = CreateAssetSchema.parse(body)
    const id = nanoid()
    const now = new Date().toISOString()

    const last = await c.env.DB.prepare(
      'SELECT MAX(sort_order) as max_order FROM world_assets WHERE project_id = ? AND deleted_at IS NULL'
    ).bind(projectId).first<{ max_order: number | null }>()
    const nextOrder = (last?.max_order ?? -1) + 1

    await c.env.DB.prepare(
      `INSERT INTO world_assets (id, project_id, type, title, description, image_url, tags, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id, projectId, input.type, input.title,
      input.description ?? null, input.imageUrl ?? null,
      JSON.stringify(input.tags ?? []),
      nextOrder, now, now
    ).run()

    const asset = await c.env.DB.prepare('SELECT * FROM world_assets WHERE id = ?').bind(id).first()
    return c.json({ success: true, data: asset }, 201)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// PATCH /:assetId — update asset
assetsRouter.patch('/:assetId', async (c) => {
  try {
    const { assetId } = c.req.param()
    const body = await c.req.json()
    const input = UpdateAssetSchema.parse(body)
    const now = new Date().toISOString()

    const sets: string[] = ['updated_at = ?']
    const values: unknown[] = [now]

    if (input.type !== undefined)        { sets.push('type = ?');        values.push(input.type) }
    if (input.title !== undefined)       { sets.push('title = ?');       values.push(input.title) }
    if (input.description !== undefined) { sets.push('description = ?'); values.push(input.description) }
    if (input.imageUrl !== undefined)    { sets.push('image_url = ?');   values.push(input.imageUrl) }
    if (input.tags !== undefined)        { sets.push('tags = ?');        values.push(JSON.stringify(input.tags)) }

    values.push(assetId)
    await c.env.DB.prepare(`UPDATE world_assets SET ${sets.join(', ')} WHERE id = ?`).bind(...values).run()

    const asset = await c.env.DB.prepare('SELECT * FROM world_assets WHERE id = ?').bind(assetId).first()
    return c.json({ success: true, data: asset })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// DELETE /:assetId — soft delete
assetsRouter.delete('/:assetId', async (c) => {
  try {
    const { assetId } = c.req.param()
    const now = new Date().toISOString()
    await c.env.DB.prepare('UPDATE world_assets SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, assetId).run()
    return c.json({ success: true, data: { id: assetId, deletedAt: now } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
