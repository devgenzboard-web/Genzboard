import { Hono } from 'hono'
import { z } from 'zod'

type Bindings = { DB: D1Database; ASSETS: R2Bucket }

export const syncRouter = new Hono<{ Bindings: Bindings }>()

const SyncEntrySchema = z.object({
  id: z.string(),
  tableName: z.string(),
  recordId: z.string(),
  operation: z.enum(['insert', 'update', 'delete']),
  payload: z.string().nullable(),
  synced: z.boolean(),
  createdAt: z.string(),
})

const SyncPushSchema = z.object({
  entries: z.array(SyncEntrySchema),
})

// Table name mapping (camelCase → snake_case)
const TABLE_MAP: Record<string, string> = {
  projects: 'projects',
  characters: 'characters',
  worldAssets: 'world_assets',
  world_assets: 'world_assets',
  scenes: 'scenes',
  panels: 'panels',
  panelCharacters: 'panel_characters',
  panel_characters: 'panel_characters',
  panelAssets: 'panel_assets',
  panel_assets: 'panel_assets',
  sketches: 'sketches',
  scripts: 'scripts',
}

// POST /push — receive array of SyncLogEntry, apply to D1
syncRouter.post('/push', async (c) => {
  try {
    const body = await c.req.json()
    const { entries } = SyncPushSchema.parse(body)

    let synced = 0
    let failed = 0

    for (const entry of entries) {
      try {
        const tableName = TABLE_MAP[entry.tableName] ?? entry.tableName
        const payload = entry.payload ? JSON.parse(entry.payload) : null

        if (entry.operation === 'insert' && payload) {
          const columns = Object.keys(payload)
          const placeholders = columns.map(() => '?').join(', ')
          const values = Object.values(payload)

          await c.env.DB.prepare(
            `INSERT OR IGNORE INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders})`
          ).bind(...values).run()
        } else if (entry.operation === 'update' && payload) {
          const sets = Object.keys(payload)
            .filter((k) => k !== 'id')
            .map((k) => `${k} = ?`)
          const values = Object.keys(payload)
            .filter((k) => k !== 'id')
            .map((k) => payload[k])

          values.push(entry.recordId)
          await c.env.DB.prepare(
            `UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = ?`
          ).bind(...values).run()
        } else if (entry.operation === 'delete') {
          const now = new Date().toISOString()
          await c.env.DB.prepare(
            `UPDATE ${tableName} SET deleted_at = ?, updated_at = ? WHERE id = ?`
          ).bind(now, now, entry.recordId).run()
        }

        synced++
      } catch {
        failed++
      }
    }

    return c.json({ success: true, data: { synced, failed } })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return c.json({ success: false, data: null, error: e.errors[0].message }, 400)
    }
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
