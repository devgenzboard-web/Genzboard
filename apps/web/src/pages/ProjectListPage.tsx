import { useMemo, useState, useRef } from 'react'
import { NavLink, useLocation, useNavigate, useParams, type NavigateFunction } from 'react-router-dom'
import { createProject, updateProject } from '../db/actions'
import { useChannel, useProjects, useProjectSummaries } from '../db/hooks'
import { formatDuration } from '../lib/formatDuration'
import type { ContentType, ProjectCardData, ProjectMood, ProjectPlatform } from '@genzboard/types'

const PLATFORMS: ProjectPlatform[] = ['youtube', 'animation', 'tiktok', 'instagram', 'film', 'other']
const MOODS: ProjectMood[] = ['epic', 'dark', 'thriller', 'emotional', 'atmospheric', 'tense', 'fun', 'calm']
const SWATCHES = ['#0d9488', '#14b8a6', '#4ade80', '#34d399', '#fb923c', '#f87171', '#6366f1', '#8b5cf6', '#3b82f6', '#e8614a', '#fbbf24', '#ec4899']

function formatDate(input: string | null) {
  if (!input) return '-'
  const d = new Date(input)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' })
}

function timeAgo(input?: string) {
  if (!input) return '-'
  const diff = Date.now() - new Date(input).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function hexRgba(hex: string, alpha: number): string {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#1e293b'
  const r = parseInt(h.slice(1, 3), 16)
  const g = parseInt(h.slice(3, 5), 16)
  const b = parseInt(h.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  draft:       { bg: '#f1f5f9',              color: '#94a3b8' },
  in_progress: { bg: 'rgba(13,148,136,0.1)', color: '#0d9488' },
  review:      { bg: 'rgba(234,88,12,0.1)',  color: '#ea580c' },
  published:   { bg: 'rgba(34,197,94,0.1)',  color: '#16a34a' },
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft', in_progress: 'In Progress', review: 'Review', published: 'Published',
}

function getProgressColor(status: string): string {
  if (status === 'published') return '#16a34a'
  if (status === 'review') return '#ea580c'
  if (status === 'in_progress') return '#0d9488'
  return '#cbd5e1'
}

function getStatusGlow(status: string, hovered: boolean): string {
  if (!hovered) return '0 1px 3px rgba(0,0,0,0.04)'
  if (status === 'published') return '0 8px 24px rgba(34,197,94,0.12), 0 0 0 1px rgba(34,197,94,0.2)'
  if (status === 'review') return '0 8px 24px rgba(234,88,12,0.12), 0 0 0 1px rgba(234,88,12,0.2)'
  if (status === 'in_progress') return '0 8px 24px rgba(13,148,136,0.12), 0 0 0 1px rgba(13,148,136,0.2)'
  return '0 8px 24px rgba(0,0,0,0.06)'
}

function getStatusBorder(status: string, hovered: boolean): string {
  if (!hovered) return '1px solid #e2e8f0'
  if (status === 'published') return '1px solid rgba(34,197,94,0.35)'
  if (status === 'review') return '1px solid rgba(234,88,12,0.35)'
  if (status === 'in_progress') return '1px solid rgba(13,148,136,0.35)'
  return '1px solid #cbd5e1'
}

function StatusPill({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.draft
  return (
    <span style={{ fontSize: 8, fontWeight: 700, padding: '3px 8px', borderRadius: 5, flexShrink: 0, whiteSpace: 'nowrap', background: s.bg, color: s.color }}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

type ProjectCardRenderProps = {
  card: ProjectCardData; index: number; cid: string | undefined; navigate: NavigateFunction
}

function ShortProjectCard({ card, index, cid, navigate }: ProjectCardRenderProps) {
  const doneColor = getProgressColor(card.status)
  const fallbackColor = card.colorPalette?.[0] ?? '#94a3b8'
  const [hovered, setHovered] = useState(false)
  const thumbRef = useRef<HTMLInputElement>(null)

  const handleThumbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation(); const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = () => { updateProject(card.id, { thumbnailUrl: String(reader.result) }); e.target.value = '' }
    reader.readAsDataURL(file)
  }

  return (
    <button type="button"
      onClick={() => navigate(`/channels/${cid}/short/${card.id}/board`)}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 14, overflow: 'hidden', cursor: 'pointer',
        border: getStatusBorder(card.status, hovered), transition: 'all 0.2s',
        background: 'transparent', textAlign: 'left',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        boxShadow: getStatusGlow(card.status, hovered), padding: 0,
      }}
    >
      <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: '9/16' }}>
        {card.thumbnailUrl ? (
          <img src={card.thumbnailUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={card.title} />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${fallbackColor}, ${hexRgba(fallbackColor, 0.4)})` }}>
            <div style={{ position: 'absolute', width: 90, height: 90, top: -15, right: -10, borderRadius: '50%', background: hexRgba(fallbackColor, 0.28), filter: 'blur(25px)', pointerEvents: 'none' }} />
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.55))' }} />
        <div style={{ position: 'absolute', bottom: 32, left: 8, right: 8, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', borderRadius: 10, padding: '8px 10px', opacity: hovered ? 1 : 0, transform: hovered ? 'translateY(0)' : 'translateY(6px)', transition: 'all 0.2s ease' }}>
          <p style={{ fontSize: 11, fontWeight: 800, color: 'white', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.title}</p>
          <p style={{ fontSize: 8, color: 'rgba(255,255,255,0.5)', margin: '2px 0 0' }}>{card.sceneCount} scenes · {card.panelCount} panels</p>
        </div>
        {hovered && (
          <div onClick={e => { e.stopPropagation(); thumbRef.current?.click() }} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', fontSize: 9, color: 'rgba(255,255,255,0.7)', cursor: 'pointer', zIndex: 5 }}>📷<input ref={thumbRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleThumbUpload} /></div>
        )}
        <span style={{ position: 'absolute', top: 8, left: 8, fontSize: 8, fontWeight: 800, padding: '2px 8px', borderRadius: 4, background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.75)' }}>{String(index + 1).padStart(2, '0')}</span>
        <span style={{ position: 'absolute', bottom: 8, right: 8, fontSize: 8, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.85)' }}>{formatDuration(card.totalDurationSec ?? 0)}</span>
      </div>

      <div style={{ background: '#ffffff', padding: '10px 11px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
          <h3 style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', lineHeight: 1.3, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, margin: 0 }}>{card.title}</h3>
          <StatusPill status={card.status} />
        </div>
        <p style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.4, minHeight: 26, margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{card.description ?? 'No description yet.'}</p>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
          {[
            { val: card.sceneCount ?? 0, label: 'Scenes' },
            { val: card.panelCount ?? 0, label: 'Panels' },
            { val: `${card.completionPct ?? 0}%`, label: 'Done', color: doneColor },
          ].map(({ val, label, color }, i) => (
            <div key={label} style={{ flex: 1, textAlign: 'center', borderLeft: i > 0 ? '1px solid #e2e8f0' : 'none' }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: color ?? '#1e293b', lineHeight: 1 }}>{val}</div>
              <div style={{ fontSize: 7, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2, color: '#94a3b8' }}>{label}</div>
            </div>
          ))}
        </div>
        <div style={{ height: 3, background: '#e2e8f0', borderRadius: 2, overflow: 'hidden', marginBottom: 8 }}>
          <div style={{ height: '100%', borderRadius: 2, transition: 'all 0.3s', width: `${card.completionPct ?? 0}%`, background: doneColor }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 8, color: '#94a3b8' }}>Est. {card.estimatedUploadDate ? formatDate(card.estimatedUploadDate) : '—'}</span>
          <span style={{ fontSize: 8, color: '#94a3b8' }}>{timeAgo(card.updatedAt)}</span>
        </div>
      </div>
    </button>
  )
}

function LongProjectCard({ card, index, cid, navigate }: ProjectCardRenderProps) {
  const doneColor = getProgressColor(card.status)
  const fallbackColor = card.colorPalette?.[0] ?? '#94a3b8'
  const [hovered, setHovered] = useState(false)
  const thumbRef = useRef<HTMLInputElement>(null)

  const handleThumbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation(); const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = () => { updateProject(card.id, { thumbnailUrl: String(reader.result) }); e.target.value = '' }
    reader.readAsDataURL(file)
  }

  return (
    <button type="button"
      onClick={() => navigate(`/channels/${cid}/long/${card.id}/board`)}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 14, overflow: 'hidden', cursor: 'pointer',
        border: getStatusBorder(card.status, hovered), transition: 'all 0.2s',
        background: 'transparent', textAlign: 'left',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        boxShadow: getStatusGlow(card.status, hovered), padding: 0,
      }}
    >
      <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: '16/9' }}>
        {card.thumbnailUrl ? (
          <img src={card.thumbnailUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={card.title} />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${fallbackColor}, ${hexRgba(fallbackColor, 0.4)})` }}>
            <div style={{ position: 'absolute', width: 140, height: 140, top: -35, right: -18, borderRadius: '50%', background: hexRgba(fallbackColor, 0.28), filter: 'blur(30px)', pointerEvents: 'none' }} />
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.55))' }} />
        <div style={{ position: 'absolute', bottom: 32, left: 10, right: 10, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', borderRadius: 10, padding: '8px 12px', opacity: hovered ? 1 : 0, transform: hovered ? 'translateY(0)' : 'translateY(6px)', transition: 'all 0.2s ease' }}>
          <p style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.title}</p>
          <p style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', margin: '2px 0 0' }}>{card.sceneCount} scenes · {card.panelCount} panels · {formatDuration(card.totalDurationSec ?? 0)}</p>
        </div>
        {hovered && (
          <div onClick={e => { e.stopPropagation(); thumbRef.current?.click() }} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', fontSize: 9, color: 'rgba(255,255,255,0.7)', cursor: 'pointer', zIndex: 5 }}>📷<input ref={thumbRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleThumbUpload} /></div>
        )}
        <span style={{ position: 'absolute', top: 8, left: 8, fontSize: 8, fontWeight: 800, padding: '2px 8px', borderRadius: 4, background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.75)' }}>{String(index + 1).padStart(2, '0')}</span>
        <span style={{ position: 'absolute', bottom: 8, right: 8, fontSize: 8, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.85)' }}>{formatDuration(card.totalDurationSec ?? 0)}</span>
      </div>

      <div style={{ background: '#ffffff', padding: '12px 14px 14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
          <h3 style={{ fontSize: 13, fontWeight: 800, color: '#1e293b', lineHeight: 1.3, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, margin: 0 }}>{card.title}</h3>
          <StatusPill status={card.status} />
        </div>
        <p style={{ fontSize: 10, color: '#94a3b8', lineHeight: 1.4, margin: '0 0 10px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.description ?? 'No description yet.'}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', alignItems: 'center', marginBottom: 10 }}>
          {[
            { val: card.sceneCount ?? 0, label: 'Scenes' },
            { val: card.panelCount ?? 0, label: 'Panels' },
            { val: `${card.completionPct ?? 0}%`, label: 'Done', color: doneColor },
            { val: formatDuration(card.totalDurationSec ?? 0), label: 'Duration' },
          ].map(({ val, label, color }, i) => (
            <div key={label} style={{ textAlign: 'center', borderLeft: i > 0 ? '1px solid #e2e8f0' : 'none' }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: color ?? '#1e293b', lineHeight: 1 }}>{val}</div>
              <div style={{ fontSize: 7, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2, color: '#94a3b8' }}>{label}</div>
            </div>
          ))}
        </div>
        <div style={{ height: 3, background: '#e2e8f0', borderRadius: 2, overflow: 'hidden', marginBottom: 8 }}>
          <div style={{ height: '100%', borderRadius: 2, transition: 'all 0.3s', width: `${card.completionPct ?? 0}%`, background: doneColor }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 8, color: '#94a3b8' }}>Est. {card.estimatedUploadDate ? formatDate(card.estimatedUploadDate) : '—'}</span>
          <span style={{ fontSize: 8, color: '#94a3b8' }}>{timeAgo(card.updatedAt)}</span>
        </div>
      </div>
    </button>
  )
}

export const ProjectListPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { cid } = useParams<{ cid: string }>()
  const contentType: ContentType = location.pathname.includes('/short') ? 'short' : 'long'

  const channel = useChannel(cid)
  const projects = useProjects(cid, contentType)
  const summaries = useProjectSummaries(cid, contentType)

  const [openModal, setOpenModal] = useState(false)
  const [creating, setCreating] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [platform, setPlatform] = useState<ProjectPlatform>('youtube')
  const [estimatedUploadDate, setEstimatedUploadDate] = useState('')
  const [mood, setMood] = useState<ProjectMood | null>(null)
  const [palette, setPalette] = useState<string[]>([SWATCHES[0]])

  const cards: ProjectCardData[] = useMemo(() => {
    const summariesById = new Map((summaries ?? []).map((s) => [s.id, s]))
    return (projects ?? []).map((p) => {
      const s = summariesById.get(p.id)
      return {
        id: p.id, channelId: p.channelId, contentType: p.contentType,
        title: p.title, description: p.description, platform: p.platform,
        status: p.status, thumbnailUrl: p.thumbnailUrl, colorPalette: p.colorPalette,
        updatedAt: p.updatedAt, estimatedUploadDate: p.estimatedUploadDate,
        sceneCount: s?.sceneCount ?? 0, panelCount: s?.panelCount ?? 0,
        totalDurationSec: s?.totalDurationSec ?? 0, completionPct: s?.completionPct ?? 0,
      }
    })
  }, [projects, summaries])

  const toggleColor = (value: string) => {
    setPalette((prev) => {
      if (prev.includes(value)) { const next = prev.filter((v) => v !== value); return next.length === 0 ? [value] : next }
      if (prev.length >= 5) return prev
      return [...prev, value]
    })
  }

  const handleCreateProject = async () => {
    if (!title.trim() || !cid || creating) return
    setCreating(true)
    try {
      const project = await createProject({
        channelId: cid, contentType, title: title.trim(),
        description: description.trim() || undefined, platform,
        mood: mood ?? undefined, colorPalette: palette,
        estimatedUploadDate: estimatedUploadDate || undefined,
      })
      setOpenModal(false); setTitle(''); setDescription(''); setPlatform('youtube')
      setEstimatedUploadDate(''); setMood(null); setPalette([SWATCHES[0]])
      navigate(`/channels/${cid}/${contentType}/${project.id}/board`)
    } finally { setCreating(false) }
  }

  const modalInputStyle: React.CSSProperties = {
    background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10,
    color: '#1e293b', padding: '10px 14px', fontSize: 13, width: '100%',
    outline: 'none', fontFamily: 'Inter',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f5fa', position: 'relative' }}>

      {/* Topbar */}
      <header className="topbar-glass" style={{ height: 50, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
          <NavLink to="/channels" style={{ color: '#64748b', textDecoration: 'none', transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
          >Channels</NavLink>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
            <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <NavLink to={`/channels/${cid}`} style={{ color: '#64748b', textDecoration: 'none', transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
          >{channel?.name ?? '…'}</NavLink>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
            <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ color: '#1e293b', fontWeight: 700, textTransform: 'capitalize' }}>{contentType}</span>
        </div>
        <button type="button" onClick={() => setOpenModal(true)} style={{
          fontSize: 11, fontWeight: 600, padding: '8px 16px', borderRadius: 10,
          background: '#0d9488', color: 'white', border: 'none', cursor: 'pointer', transition: 'background 0.2s',
        }}
        onMouseEnter={e => (e.target as HTMLElement).style.background = '#0f766e'}
        onMouseLeave={e => (e.target as HTMLElement).style.background = '#0d9488'}
        >+ New Project</button>
      </header>

      <main style={{ padding: '28px 24px', position: 'relative', zIndex: 1 }}>
        {/* Loading */}
        {cards.length === 0 && projects === undefined && (
          <div style={{ display: 'grid', gridTemplateColumns: contentType === 'short' ? 'repeat(auto-fill,minmax(160px,1fr))' : 'repeat(auto-fill,minmax(300px,1fr))', gap: 12 }}>
            {(contentType === 'short' ? [1, 2, 3, 4, 5] : [1, 2, 3]).map((i) => (
              <div key={i} className="skeleton" style={{ borderRadius: 14, minHeight: contentType === 'short' ? 320 : 220 }} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {cards.length === 0 && projects && (
          <div style={{ height: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <p style={{ fontWeight: 800, fontSize: 22, color: '#1e293b', letterSpacing: '-0.03em', margin: 0 }}>No {contentType} projects yet</p>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Create your first project for this channel</p>
            <button type="button" onClick={() => setOpenModal(true)} style={{
              marginTop: 12, background: 'rgba(13,148,136,0.1)', color: '#0d9488',
              border: '1px solid rgba(13,148,136,0.2)', borderRadius: 10,
              padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}>+ New Project</button>
          </div>
        )}

        {/* Card grid */}
        {cards.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: contentType === 'short' ? 'repeat(auto-fill,minmax(160px,1fr))' : 'repeat(auto-fill,minmax(300px,1fr))', gap: 12 }}>
            {cards.map((card, index) => (
              contentType === 'short'
                ? <ShortProjectCard key={card.id} card={card} index={index} cid={cid} navigate={navigate} />
                : <LongProjectCard key={card.id} card={card} index={index} cid={cid} navigate={navigate} />
            ))}
          </div>
        )}
      </main>

      {/* Modal */}
      {openModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={() => setOpenModal(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(6px)' }} />
          <div style={{ position: 'relative', zIndex: 1, width: 500, maxWidth: '95vw', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, boxShadow: '0 25px 60px rgba(0,0,0,0.12)' }}>
            <h2 style={{ fontWeight: 800, fontSize: 20, color: '#1e293b', letterSpacing: '-0.03em', margin: '0 0 20px' }}>New Project</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Title*</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} style={modalInputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)' }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none' }}
                />
              </div>
              <div>
                <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)}
                  style={{ ...modalInputStyle, resize: 'none' } as React.CSSProperties}
                  onFocus={e => { e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)' }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Platform</label>
                  <select value={platform} onChange={(e) => setPlatform(e.target.value as ProjectPlatform)} style={modalInputStyle}>
                    {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Est. Upload Date</label>
                  <input type="date" value={estimatedUploadDate} onChange={(e) => setEstimatedUploadDate(e.target.value)} style={modalInputStyle} />
                </div>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Mood</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {MOODS.map((m) => (
                    <button key={m} type="button" onClick={() => setMood((prev) => (prev === m ? null : m))} style={{
                      fontSize: 12, padding: '6px 14px', borderRadius: 20, cursor: 'pointer', transition: 'all 0.2s',
                      ...(mood === m
                        ? { background: 'rgba(13,148,136,0.08)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.25)' }
                        : { background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }
                      ),
                    }}>{m}</button>
                  ))}
                </div>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Color Palette</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SWATCHES.map((c) => {
                    const selected = palette.includes(c)
                    return (
                      <button key={c} type="button" onClick={() => toggleColor(c)} style={{
                        width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', backgroundColor: c, border: 'none',
                        outline: selected ? '2px solid #1e293b' : 'none', outlineOffset: 2,
                        boxShadow: selected ? `0 0 10px ${hexRgba(c, 0.4)}` : 'none',
                      }} />
                    )
                  })}
                </div>
              </div>
            </div>
            <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setOpenModal(false)} style={{ color: '#94a3b8', background: 'none', border: 'none', fontSize: 13, cursor: 'pointer', padding: '10px 16px' }}>Cancel</button>
              <button type="button" onClick={handleCreateProject} disabled={!title.trim() || creating} style={{
                background: '#0d9488', color: 'white', borderRadius: 10, padding: '10px 20px',
                fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer',
                opacity: (!title.trim() || creating) ? 0.4 : 1,
              }}>{creating ? 'Creating...' : 'Create Project'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
