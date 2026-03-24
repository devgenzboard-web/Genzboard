import { Hono } from 'hono'
import { nanoid } from 'nanoid'

type Bindings = { DB: D1Database; ASSETS: R2Bucket; R2_PUBLIC_URL: string }

export const uploadRouter = new Hono<{ Bindings: Bindings }>()

uploadRouter.post('/thumbnail', async (c) => {
  try {
    const formData = await c.req.formData()
    const file = formData.get('file') as File | null
    const type = (formData.get('type') as string) ?? 'project'

    if (!file) {
      return c.json({ success: false, data: null, error: 'No file provided' }, 400)
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const allowed = ['jpg', 'jpeg', 'png', 'webp']
    if (!allowed.includes(ext)) {
      return c.json({ success: false, data: null, error: 'File type not allowed' }, 400)
    }

    const key = `thumbnails/${type}/${nanoid()}.${ext}`
    const buffer = await file.arrayBuffer()

    await c.env.ASSETS.put(key, buffer, {
      httpMetadata: { contentType: file.type },
    })

    const url = `${c.env.R2_PUBLIC_URL}/${key}`
    return c.json({ success: true, data: { key, url } }, 201)
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})

uploadRouter.delete('/:key{.+}', async (c) => {
  try {
    const key = c.req.param('key')
    await c.env.ASSETS.delete(key)
    return c.json({ success: true, data: { key } })
  } catch (e) {
    return c.json({ success: false, data: null, error: String(e) }, 500)
  }
})
