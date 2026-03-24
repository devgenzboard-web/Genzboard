import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket; R2_PUBLIC_URL: string }

export const channelsRouter = new Hono<{ Bindings: Bindings }>()

const ChannelSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  niche: z.string().max(100).optional(),
  genre: z.string().max(100).optional(),
  targetAudience: z.enum(['indo', 'international']).optional().default('indo'),
  logoUrl: z.string().url().optional(),
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#0C2C55'),
})

channelsRouter.get('/', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM channels WHERE deleted_at IS NULL ORDER BY created_at DESC'
    ).all()
    return c.json({ success: true, data: results })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

channelsRouter.post('/', async (c) => {
  try {
    const body = await c.req.json()
    const input = ChannelSchema.parse(body)
    const id = nanoid()
    const now = new Date().toISOString()
    await c.env.DB.prepare(
      `INSERT INTO channels (id, name, description, niche, genre, target_audience, logo_url, brand_color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      input.name,
      input.description ?? null,
      input.niche ?? null,
      input.genre ?? null,
      input.targetAudience,
      input.logoUrl ?? null,
      input.brandColor,
      now,
      now
    ).run()
    return c.json({ success: true, data: { id } }, 201)
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

channelsRouter.put('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    const input = ChannelSchema.partial().parse(body)
    const now = new Date().toISOString()
    const entries = Object.entries(input)
    if (entries.length === 0) {
      return c.json({ success: true, data: { id } })
    }
    const fields = entries
      .map(([k]) => {
        const col = k.replace(/([A-Z])/g, '_$1').toLowerCase()
        return `${col} = ?`
      })
      .join(', ')
    const values = [...entries.map(([, v]) => v), now, id]
    await c.env.DB.prepare(
      `UPDATE channels SET ${fields}, updated_at = ? WHERE id = ? AND deleted_at IS NULL`
    ).bind(...values).run()
    return c.json({ success: true, data: { id } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

channelsRouter.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const now = new Date().toISOString()
    await c.env.DB.prepare(
      'UPDATE channels SET deleted_at = ?, updated_at = ? WHERE id = ?'
    ).bind(now, now, id).run()
    return c.json({ success: true, data: { id } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
