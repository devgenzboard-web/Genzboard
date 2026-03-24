import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { projectsRouter } from './routes/projects'
import { scenesRouter } from './routes/scenes'
import { panelsRouter } from './routes/panels'
import { charactersRouter } from './routes/characters'
import { assetsRouter } from './routes/assets'
import { syncRouter } from './routes/sync'
import { channelsRouter } from './routes/channels'
import { uploadRouter } from './routes/upload'

type Bindings = { DB: D1Database; ASSETS: R2Bucket; R2_PUBLIC_URL: string }

const app = new Hono<{ Bindings: Bindings }>()

app.use('*', cors({
  origin: ['http://localhost:6173', 'http://localhost:5173', 'https://genzboard.pages.dev']
}))
app.use('*', logger())

app.route('/api/projects',   projectsRouter)
app.route('/api/scenes',     scenesRouter)
app.route('/api/panels',     panelsRouter)
app.route('/api/characters', charactersRouter)
app.route('/api/assets',     assetsRouter)
app.route('/api/sync',       syncRouter)
app.route('/api/channels',   channelsRouter)
app.route('/api/upload',     uploadRouter)

app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }))
app.notFound((c) => c.json({ success: false, data: null, error: 'Not found' }, 404))

export default app
