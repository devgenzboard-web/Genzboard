import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket; R2_PUBLIC_URL: string }

export const projectsRouter = new Hono<{ Bindings: Bindings }>()

const CreateProjectSchema = z.object({
  channelId: z.string().min(1),
  contentType: z.enum(['short', 'long']),
  title: z.string().min(1).max(150),
  description: z.string().max(1000).optional(),
  platform: z.enum(['animation', 'youtube', 'instagram', 'tiktok', 'film', 'other']).optional(),
  logline: z.string().max(240).optional(),
  premise: z.string().max(5000).optional(),
  mood: z.enum(['dark', 'thriller', 'emotional', 'atmospheric', 'tense', 'fun', 'epic', 'calm']).optional(),
  colorPalette: z.array(z.string()).optional(),
  targetDuration: z.number().int().min(15).max(7200).optional(),
  estimatedUploadDate: z.string().optional(),
})

const UpdateProjectSchema = z.object({
  title: z.string().min(1).max(150).optional(),
  description: z.string().max(1000).nullable().optional(),
  platform: z.enum(['animation', 'youtube', 'instagram', 'tiktok', 'film', 'other']).optional(),
  status: z.enum(['draft', 'in_progress', 'review', 'published']).optional(),
  logline: z.string().max(240).nullable().optional(),
  premise: z.string().max(5000).nullable().optional(),
  mood: z.enum(['dark', 'thriller', 'emotional', 'atmospheric', 'tense', 'fun', 'epic', 'calm']).nullable().optional(),
  colorPalette: z.array(z.string()).optional(),
  targetDuration: z.number().int().min(15).max(7200).optional(),
  estimatedUploadDate: z.string().nullable().optional(),
  thumbnailUrl: z.string().nullable().optional(),
  thumbnailR2Key: z.string().nullable().optional(),
})

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')

projectsRouter.get('/', async (c) => {
  try {
    const { results } = await c.env.DB
      .prepare('SELECT * FROM projects WHERE deleted_at IS NULL ORDER BY updated_at DESC')
      .all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.post('/', async (c) => {
  try {
    const body = await c.req.json()
    const input = CreateProjectSchema.parse(body)

    const id = nanoid()
    const now = new Date().toISOString()
    const slug = slugify(input.title)

    await c.env.DB.prepare(
      `INSERT INTO projects (
        id, channel_id, content_type, title, slug, description,
        platform, status, thumbnail_url, thumbnail_r2_key,
        logline, premise, mood, color_palette, target_duration,
        estimated_upload_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      input.channelId,
      input.contentType,
      input.title,
      slug,
      input.description ?? null,
      input.platform ?? 'youtube',
      'draft',
      null,
      null,
      input.logline ?? null,
      input.premise ?? null,
      input.mood ?? null,
      JSON.stringify(input.colorPalette ?? []),
      input.targetDuration ?? 180,
      input.estimatedUploadDate ?? null,
      now,
      now
    ).run()

    return c.json({ success: true, data: { id } }, 201)
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.get('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const row = await c.env.DB.prepare(
      'SELECT * FROM projects WHERE id = ? AND deleted_at IS NULL LIMIT 1'
    ).bind(id).first()

    if (!row) return c.json({ success: false, data: null, error: 'Not found' }, 404)
    return c.json({ success: true, data: row })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.patch('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    const input = UpdateProjectSchema.parse(body)

    const entries = Object.entries(input)
    if (entries.length === 0) {
      return c.json({ success: true, data: { id } })
    }

    const setParts = entries.map(([k]) => {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase()
      return `${col} = ?`
    })
    const values = entries.map(([k, v]) => {
      if (k === 'colorPalette') return JSON.stringify(v)
      return v
    })

    const now = new Date().toISOString()
    await c.env.DB.prepare(
      `UPDATE projects SET ${setParts.join(', ')}, updated_at = ? WHERE id = ? AND deleted_at IS NULL`
    ).bind(...values, now, id).run()

    return c.json({ success: true, data: { id } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const now = new Date().toISOString()
    await c.env.DB.prepare('UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ?')
      .bind(now, now, id)
      .run()
    return c.json({ success: true, data: { id } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.get('/:id/scenes', async (c) => {
  try {
    const id = c.req.param('id')
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM scenes WHERE project_id = ? AND deleted_at IS NULL ORDER BY scene_number ASC'
    ).bind(id).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.get('/:id/characters', async (c) => {
  try {
    const id = c.req.param('id')
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM characters WHERE project_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC'
    ).bind(id).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.get('/:id/world-assets', async (c) => {
  try {
    const id = c.req.param('id')
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM world_assets WHERE project_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC'
    ).bind(id).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

projectsRouter.get('/:id/panels', async (c) => {
  try {
    const id = c.req.param('id')
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM panels WHERE project_id = ? AND deleted_at IS NULL ORDER BY created_at ASC'
    ).bind(id).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
