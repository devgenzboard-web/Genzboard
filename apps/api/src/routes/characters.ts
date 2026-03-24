import { Hono } from 'hono'
import { z } from 'zod'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket }

export const charactersRouter = new Hono<{ Bindings: Bindings }>()

const CreateCharacterSchema = z.object({
  name: z.string().min(1),
  nickname: z.string().optional(),
  role: z.enum(['protagonist', 'deuteragonist', 'antagonist', 'supporting', 'extra']).optional().default('supporting'),
  description: z.string().optional(),
  colorTag: z.string().optional().default('#6c63ff'),
  imageUrl: z.string().optional(),
})

const UpdateCharacterSchema = CreateCharacterSchema.partial()

// POST /projects/:id/characters — create character
charactersRouter.post('/projects/:id/characters', async (c) => {
  try {
    const projectId = c.req.param('id')
    const body = await c.req.json()
    const input = CreateCharacterSchema.parse(body)
    const id = nanoid()
    const now = new Date().toISOString()

    // Get next sort_order
    const last = await c.env.DB.prepare(
      'SELECT MAX(sort_order) as max_order FROM characters WHERE project_id = ? AND deleted_at IS NULL'
    ).bind(projectId).first<{ max_order: number | null }>()
    const nextOrder = (last?.max_order ?? -1) + 1

    await c.env.DB.prepare(
      `INSERT INTO characters (id, project_id, name, nickname, role, description, color_tag, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id, projectId, input.name, input.nickname ?? null,
      input.role, input.description ?? null, input.colorTag,
      nextOrder, now, now
    ).run()

    const character = await c.env.DB.prepare('SELECT * FROM characters WHERE id = ?').bind(id).first()
    return c.json({ success: true, data: character }, 201)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// PATCH /:charId — update character
charactersRouter.patch('/:charId', async (c) => {
  try {
    const { charId } = c.req.param()
    const body = await c.req.json()
    const input = UpdateCharacterSchema.parse(body)
    const now = new Date().toISOString()

    const sets: string[] = ['updated_at = ?']
    const values: unknown[] = [now]

    if (input.name !== undefined)        { sets.push('name = ?');        values.push(input.name) }
    if (input.nickname !== undefined)    { sets.push('nickname = ?');    values.push(input.nickname) }
    if (input.role !== undefined)        { sets.push('role = ?');        values.push(input.role) }
    if (input.description !== undefined) { sets.push('description = ?'); values.push(input.description) }
    if (input.colorTag !== undefined)    { sets.push('color_tag = ?');   values.push(input.colorTag) }
    if (input.imageUrl !== undefined)    { sets.push('image_url = ?');   values.push(input.imageUrl) }

    values.push(charId)
    await c.env.DB.prepare(`UPDATE characters SET ${sets.join(', ')} WHERE id = ?`).bind(...values).run()

    const character = await c.env.DB.prepare('SELECT * FROM characters WHERE id = ?').bind(charId).first()
    return c.json({ success: true, data: character })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

// DELETE /:charId — soft delete
charactersRouter.delete('/:charId', async (c) => {
  try {
    const { charId } = c.req.param()
    const now = new Date().toISOString()
    await c.env.DB.prepare('UPDATE characters SET deleted_at = ?, updated_at = ? WHERE id = ?').bind(now, now, charId).run()
    return c.json({ success: true, data: { id: charId, deletedAt: now } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
