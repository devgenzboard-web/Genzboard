import { useMemo, useRef, useState, useEffect, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useChannels, useProjects, useProjectSummaries } from '../db/hooks'
import { createChannel, updateChannel, deleteChannel } from '../db/actions'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors, type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext, rectSortingStrategy, useSortable,
  sortableKeyboardCoordinates, arrayMove
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Channel, TargetAudience } from '@genzboard/types'

const BRAND_COLORS = ['#0d9488', '#14b8a6', '#4ade80', '#34d399', '#fb923c', '#f87171', '#6366f1', '#8b5cf6', '#3b82f6', '#e8614a', '#fbbf24', '#ec4899']

function getBgGradient(hex: string): string {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#1e293b'
  const r = parseInt(h.slice(1, 3), 16)
  const g = parseInt(h.slice(3, 5), 16)
  const b = parseInt(h.slice(5, 7), 16)
  return `linear-gradient(160deg, rgba(${Math.round(r*0.85)},${Math.round(g*0.85)},${Math.round(b*0.85)},1) 0%, rgba(${Math.round(r*0.45)},${Math.round(g*0.42)},${Math.round(b*0.5)},1) 60%, #1e293b 100%)`
}

function hexRgba(hex: string, alpha: number): string {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#1e293b'
  const r = parseInt(h.slice(1, 3), 16)
  const g = parseInt(h.slice(3, 5), 16)
  const b = parseInt(h.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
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

function channelStatus(iso: string): 'active' | 'idle' | 'paused' {
  const days = (Date.now() - new Date(iso).getTime()) / 86400000
  return days < 3 ? 'active' : days < 10 ? 'idle' : 'paused'
}

function getCardBg(channel: Channel): React.CSSProperties {
  if (channel.bgImageUrl) {
    return {
      backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.72)), url(${channel.bgImageUrl})`,
      backgroundSize: 'cover', backgroundPosition: 'center',
    }
  }
  return { background: getBgGradient(channel.brandColor) }
}

const inputStyle: React.CSSProperties = {
  background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10,
  color: '#1e293b', padding: '10px 14px', fontSize: 13, width: '100%', outline: 'none',
  fontFamily: 'Inter', boxSizing: 'border-box',
}

// ── ChannelCard ─────────────────────────────────────────────

interface ChannelCardProps {
  channel: Channel
  counts: { short: number; long: number }
  detailedCounts: { short: number; long: number; shortInProgress: number; shortPublished: number; longInProgress: number; longPublished: number }
  avgCompletion: number
  hoveredCardId: string | null
  menuOpenId: string | null
  onHover: (id: string | null) => void
  onMenuToggle: (id: string | null) => void
  onNavigate: (id: string) => void
  onEdit: (channel: Channel) => void
  onDelete: (channel: Channel) => void
  onDuplicate: (channel: Channel) => void
  onArchive: (id: string) => void
  onBgUpload: (id: string) => void
}

function ChannelCard({
  channel, counts, detailedCounts, avgCompletion, hoveredCardId, menuOpenId,
  onHover, onMenuToggle, onNavigate, onEdit, onDelete, onDuplicate, onArchive, onBgUpload,
}: ChannelCardProps) {
  const st = channelStatus(channel.updatedAt)
  const statusCfg = {
    active: { color: '#4ade80', glow: 'rgba(74,222,128,0.5)', label: 'Active' },
    idle:   { color: '#fb923c', glow: 'none', label: 'Idle' },
    paused: { color: 'rgba(255,255,255,0.25)', glow: 'none', label: 'Paused' },
  }[st]
  const isHovered = hoveredCardId === channel.id
  const d = detailedCounts

  return (
    <div
      onClick={() => onNavigate(channel.id)}
      onMouseEnter={() => onHover(channel.id)}
      onMouseLeave={() => onHover(null)}
      className="card-hover fade-up"
      style={{
        textAlign: 'left', borderRadius: 18, overflow: 'hidden',
        position: 'relative', minHeight: 210, cursor: 'pointer', display: 'flex', flexDirection: 'column',
        ...getCardBg(channel),
        border: isHovered ? `1px solid ${hexRgba(channel.brandColor, 0.45)}` : '1px solid rgba(255,255,255,0.07)',
        boxShadow: isHovered ? `0 16px 40px ${hexRgba(channel.brandColor, 0.15)}` : '0 2px 8px rgba(0,0,0,0.06)',
        transform: isHovered ? 'translateY(-5px)' : 'translateY(0)',
        transition: 'all 0.2s ease', padding: 0,
      }}
    >
      {/* Bokeh glow */}
      <div style={{ position: 'absolute', width: 160, height: 160, top: -35, right: -15, borderRadius: '50%', background: hexRgba(channel.brandColor, 0.18), filter: 'blur(45px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', width: 70, height: 70, bottom: 20, left: 10, borderRadius: '50%', background: hexRgba(channel.brandColor, 0.1), filter: 'blur(22px)', pointerEvents: 'none' }} />

      {/* Silhouette */}
      <svg style={{ position: 'absolute', bottom: 0, right: 12, opacity: 0.09, pointerEvents: 'none' }} width="85" height="140" viewBox="0 0 90 140" fill="white">
        <ellipse cx="45" cy="20" rx="16" ry="18" />
        <path d="M20 58 Q14 100 17 135 L29 135 L34 90 L45 108 L56 90 L61 135 L73 135 Q76 100 70 58 Q60 44 45 44 Q30 44 20 58Z" />
        <line x1="20" y1="63" x2="4" y2="95" stroke="white" strokeWidth="7" strokeLinecap="round" />
        <line x1="70" y1="63" x2="86" y2="95" stroke="white" strokeWidth="7" strokeLinecap="round" />
      </svg>

      {/* Dark overlay */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.6))', pointerEvents: 'none' }} />

      {/* 3-dot menu */}
      <button type="button"
        onClick={e => { e.stopPropagation(); onMenuToggle(menuOpenId === channel.id ? null : channel.id) }}
        style={{
          position: 'absolute', top: 10, right: 10, opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.15s', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
          border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, width: 28, height: 28,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: 700, zIndex: 5,
        }}
      >···</button>

      {/* Dropdown menu */}
      {menuOpenId === channel.id && (
        <div style={{
          position: 'absolute', top: 42, right: 10, zIndex: 20,
          background: '#ffffff', border: '1px solid #e2e8f0',
          borderRadius: 12, padding: '4px 0', minWidth: 160,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        }} onClick={e => e.stopPropagation()}>
          {[
            { icon: '✏️', label: 'Edit', action: () => onEdit(channel) },
            { icon: '🖼', label: 'Change Background', action: () => onBgUpload(channel.id) },
            { icon: '📋', label: 'Duplicate', action: () => onDuplicate(channel) },
            { icon: '📦', label: 'Archive', action: () => onArchive(channel.id) },
          ].map(item => (
            <button key={item.label} type="button" onClick={item.action}
              style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#475569', fontSize: 12, textAlign: 'left' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >
              <span style={{ width: 16 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
          <div style={{ height: 1, background: '#e2e8f0', margin: '4px 0' }} />
          <button type="button" onClick={() => onDelete(channel)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 14px', background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: 12, textAlign: 'left' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.05)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            <span style={{ width: 16 }}>🗑</span>
            Delete
          </button>
        </div>
      )}

      {/* Card content */}
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 13, flexShrink: 0,
            background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 800, color: 'white', overflow: 'hidden',
          }}>
            {channel.logoUrl
              ? <img src={channel.logoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
              : channel.name.slice(0, 2).toUpperCase()
            }
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px',
              borderRadius: 20, fontSize: 10, fontWeight: 600,
              background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)',
              border: '0.5px solid rgba(255,255,255,0.18)',
            }}>
              {channel.targetAudience === 'indo' ? (
                <svg width="16" height="11" viewBox="0 0 18 12" style={{ borderRadius: 2, flexShrink: 0 }}>
                  <rect width="18" height="6" fill="#CE1126" /><rect y="6" width="18" height="6" fill="#FFFFFF" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              )}
              {channel.targetAudience === 'indo' ? 'Indo' : 'International'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: statusCfg.color, boxShadow: st === 'active' ? `0 0 6px ${statusCfg.glow}` : 'none' }} />
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{statusCfg.label}</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 16, fontWeight: 800, color: '#f0f0f0', letterSpacing: '-0.03em', marginBottom: 7, lineHeight: 1.2 }}>{channel.name}</div>

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 10 }}>
          {[channel.niche, channel.genre].filter(Boolean).map(label => (
            <span key={label} style={{ fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.04em', background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.65)', border: '0.5px solid rgba(255,255,255,0.18)' }}>{label}</span>
          ))}
        </div>

        <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '0 0 10px' }} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 1, background: 'rgba(255,255,255,0.05)', borderRadius: 12, overflow: 'hidden', marginTop: 'auto' }}>
          {[
            { val: counts.short, label: 'Short', title: `${d.short} projects · ${d.shortInProgress} in progress · ${d.shortPublished} published` },
            { val: counts.long, label: 'Long', title: `${d.long} projects · ${d.longInProgress} in progress · ${d.longPublished} published` },
            { val: `${avgCompletion}%`, label: 'Done', title: `Average completion across ${d.short + d.long} projects` },
          ].map(({ val, label, title }) => (
            <div key={label} title={title} style={{ background: 'rgba(0,0,0,0.25)', padding: '9px 6px', textAlign: 'center' }}>
              <div style={{ fontSize: 19, fontWeight: 800, color: '#f0f0f0', lineHeight: 1 }}>{val}</div>
              <div style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.25)', textAlign: 'right', marginTop: 7 }}>
          Last active {timeAgo(channel.updatedAt)}
        </div>
      </div>
    </div>
  )
}

// ── SortableChannelCard ──────────────────────────────────

function SortableChannelCard(props: ChannelCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.channel.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 10 : undefined }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ChannelCard {...props} />
    </div>
  )
}

// ── ChannelListPage ─────────────────────────────────────────

export const ChannelListPage = () => {
  const navigate = useNavigate()
  const channels = useChannels()
  const projects = useProjects()
  const summaries = useProjectSummaries()

  const [showModal, setShowModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [niche, setNiche] = useState('')
  const [genre, setGenre] = useState('')
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('indo')
  const [brandColor, setBrandColor] = useState(BRAND_COLORS[0])
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null)
  const [deletingChannel, setDeletingChannel] = useState<Channel | null>(null)
  const [bgUploadChannelId, setBgUploadChannelId] = useState<string | null>(null)
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null)
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const bgFileInputRef = useRef<HTMLInputElement>(null)
  const [orderedIds, setOrderedIds] = useState<string[]>([])

  useEffect(() => { if (channels) setOrderedIds(channels.map(c => c.id)) }, [channels])

  const detailedCountsByChannel = useMemo(() => {
    const map = new Map<string, { short: number; long: number; shortInProgress: number; shortPublished: number; longInProgress: number; longPublished: number }>()
    for (const p of projects ?? []) {
      const c = map.get(p.channelId) ?? { short: 0, long: 0, shortInProgress: 0, shortPublished: 0, longInProgress: 0, longPublished: 0 }
      if (p.contentType === 'short') { c.short += 1; if (p.status === 'in_progress') c.shortInProgress += 1; if (p.status === 'published') c.shortPublished += 1 }
      else { c.long += 1; if (p.status === 'in_progress') c.longInProgress += 1; if (p.status === 'published') c.longPublished += 1 }
      map.set(p.channelId, c)
    }
    return map
  }, [projects])

  const countsByChannel = useMemo(() => {
    const map = new Map<string, { short: number; long: number }>()
    for (const p of projects ?? []) {
      const current = map.get(p.channelId) ?? { short: 0, long: 0 }
      if (p.contentType === 'short') current.short += 1
      if (p.contentType === 'long') current.long += 1
      map.set(p.channelId, current)
    }
    return map
  }, [projects])

  const completionByChannel = useMemo(() => {
    const summaryById = new Map((summaries ?? []).map(s => [s.id, s.completionPct]))
    const aggregate = new Map<string, { sum: number; count: number }>()
    for (const project of projects ?? []) {
      const completion = summaryById.get(project.id) ?? 0
      const current = aggregate.get(project.channelId) ?? { sum: 0, count: 0 }
      current.sum += completion; current.count += 1
      aggregate.set(project.channelId, current)
    }
    const result = new Map<string, number>()
    for (const [channelId, value] of aggregate.entries()) {
      result.set(channelId, value.count === 0 ? 0 : Math.round(value.sum / value.count))
    }
    return result
  }, [projects, summaries])

  const orderedChannels = useMemo(() => {
    if (!channels) return []
    const map = new Map(channels.map(c => [c.id, c]))
    return orderedIds.map(id => map.get(id)).filter(Boolean) as Channel[]
  }, [channels, orderedIds])

  const filteredChannels = useMemo(() => {
    if (!searchQuery.trim()) return orderedChannels
    const q = searchQuery.toLowerCase()
    return orderedChannels.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.niche ?? '').toLowerCase().includes(q) ||
      (c.genre ?? '').toLowerCase().includes(q)
    )
  }, [orderedChannels, searchQuery])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setOrderedIds(prev => {
        const oldIndex = prev.indexOf(String(active.id))
        const newIndex = prev.indexOf(String(over.id))
        return arrayMove(prev, oldIndex, newIndex)
      })
    }
  }

  const resetForm = () => {
    setName(''); setDescription(''); setNiche(''); setGenre('')
    setTargetAudience('indo'); setBrandColor(BRAND_COLORS[0]); setLogoUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) { setLogoUrl(null); return }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    setLogoUrl(dataUrl)
  }

  const handleCreate = async () => {
    if (!name.trim() || creating) return
    setCreating(true)
    try {
      const channel = await createChannel({
        name: name.trim(), description: description.trim() || undefined,
        niche: niche.trim() || undefined, genre: genre.trim() || undefined,
        targetAudience, logoUrl: logoUrl ?? undefined, brandColor,
      })
      setShowModal(false); resetForm()
      navigate(`/channels/${channel.id}`)
    } finally { setCreating(false) }
  }

  const handleEditSubmit = async () => {
    if (!editingChannel || !name.trim()) return
    await updateChannel(editingChannel.id, {
      name: name.trim(), description: description.trim() || undefined,
      niche: niche.trim() || undefined, genre: genre.trim() || undefined,
      targetAudience, logoUrl: logoUrl ?? undefined, brandColor,
    })
    setEditingChannel(null); resetForm()
  }

  const openEditModal = (ch: Channel) => {
    setMenuOpenId(null)
    setName(ch.name); setDescription(ch.description ?? ''); setNiche(ch.niche ?? '')
    setGenre(ch.genre ?? ''); setTargetAudience(ch.targetAudience)
    setBrandColor(ch.brandColor); setLogoUrl(ch.logoUrl)
    setEditingChannel(ch)
  }

  async function handleDuplicate(ch: Channel) {
    setMenuOpenId(null)
    await createChannel({
      name: `${ch.name} (Copy)`, description: ch.description ?? undefined,
      niche: ch.niche ?? undefined, genre: ch.genre ?? undefined,
      targetAudience: ch.targetAudience, logoUrl: ch.logoUrl ?? undefined, brandColor: ch.brandColor,
    })
  }

  async function handleArchive(channelId: string) {
    setMenuOpenId(null)
    await updateChannel(channelId, { deletedAt: new Date().toISOString() } as any)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f5fa', position: 'relative' }} onClick={() => setMenuOpenId(null)}>

      {/* BG file input */}
      <input ref={bgFileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file || !bgUploadChannelId) return
          const reader = new FileReader()
          reader.onload = async () => {
            await updateChannel(bgUploadChannelId, { bgImageUrl: String(reader.result) } as any)
            setBgUploadChannelId(null); e.target.value = ''
          }
          reader.readAsDataURL(file)
        }}
      />

      {/* Topbar */}
      <header className="topbar-glass" style={{ height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(13,148,136,0.1)', border: '1px solid rgba(13,148,136,0.2)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, padding: 7 }}>
            {[0, 1, 2, 3].map(i => <div key={i} style={{ background: '#0d9488', borderRadius: 1.5 }} />)}
          </div>
          <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.03em' }}>
            <span style={{ color: '#1e293b' }}>Genz</span><span style={{ color: '#0d9488' }}>board</span>
          </span>
          <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#f1f5f9', color: '#94a3b8', border: '1px solid #e2e8f0' }}>beta</span>
        </div>
        <button onClick={() => setShowModal(true)} style={{
          background: '#0d9488', color: 'white', border: 'none', borderRadius: 10,
          padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s',
        }}
        onMouseEnter={e => (e.target as HTMLElement).style.background = '#0f766e'}
        onMouseLeave={e => (e.target as HTMLElement).style.background = '#0d9488'}>
          + New Channel
        </button>
      </header>

      {/* Main content */}
      <main style={{ padding: '28px 24px', position: 'relative', zIndex: 1 }}>
        {channels && channels.length > 0 && (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 }}>
              <h1 style={{ fontWeight: 800, fontSize: 28, color: '#1e293b', letterSpacing: '-0.04em', margin: 0 }}>My Channels</h1>
              <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>{channels?.length ?? 0} channels</span>
            </div>

            {/* Search bar */}
            <div style={{ marginBottom: 16, position: 'relative' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search channels..."
                style={{
                  width: '100%', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12,
                  padding: '10px 14px 10px 38px', fontSize: 13, color: '#1e293b',
                  outline: 'none', fontFamily: 'Inter', boxSizing: 'border-box',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              />
            </div>
          </>
        )}

        {/* Loading */}
        {channels === undefined && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14 }}>
            {[1, 2, 3].map(i => (<div key={i} style={{ height: 200, borderRadius: 16, border: '1px solid #e2e8f0' }} className="skeleton" />))}
          </div>
        )}

        {/* Empty */}
        {channels?.length === 0 && (
          <div style={{ height: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: '#f1f5f9', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round"><rect x="2" y="3" width="20" height="14" rx="3" /><path d="M8 21h8M12 17v4" /></svg>
            </div>
            <p style={{ fontWeight: 700, fontSize: 16, color: '#1e293b', margin: 0 }}>No channels yet</p>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Create your first channel to get started</p>
            <button onClick={() => setShowModal(true)} style={{ marginTop: 8, background: 'rgba(13,148,136,0.1)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.2)', borderRadius: 10, padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>+ New Channel</button>
          </div>
        )}

        {/* Channel grid with DnD */}
        {channels && channels.length > 0 && (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={orderedIds} strategy={rectSortingStrategy}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
                {filteredChannels.map(channel => (
                  <SortableChannelCard
                    key={channel.id} channel={channel}
                    counts={countsByChannel.get(channel.id) ?? { short: 0, long: 0 }}
                    detailedCounts={detailedCountsByChannel.get(channel.id) ?? { short: 0, long: 0, shortInProgress: 0, shortPublished: 0, longInProgress: 0, longPublished: 0 }}
                    avgCompletion={completionByChannel.get(channel.id) ?? 0}
                    hoveredCardId={hoveredCardId} menuOpenId={menuOpenId}
                    onHover={setHoveredCardId} onMenuToggle={setMenuOpenId}
                    onNavigate={id => navigate(`/channels/${id}`)}
                    onEdit={openEditModal}
                    onDelete={ch => { setMenuOpenId(null); setDeletingChannel(ch) }}
                    onDuplicate={handleDuplicate} onArchive={handleArchive}
                    onBgUpload={id => { setMenuOpenId(null); setBgUploadChannelId(id); bgFileInputRef.current?.click() }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </main>

      {/* New Channel / Edit Channel Modal */}
      {(showModal || editingChannel) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={() => { setShowModal(false); setEditingChannel(null); resetForm() }} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(6px)' }} />
          <div style={{ position: 'relative', zIndex: 1, width: 460, maxWidth: '95vw', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: 24, boxShadow: '0 25px 60px rgba(0,0,0,0.12)' }}>
            <h2 style={{ fontWeight: 800, fontSize: 20, color: '#1e293b', letterSpacing: '-0.03em', margin: '0 0 20px' }}>
              {editingChannel ? 'Edit Channel' : 'New Channel'}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Name*</label>
                <input value={name} onChange={e => setName(e.target.value)} style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)' }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none' }}
                />
              </div>
              <div>
                <label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Description</label>
                <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} style={{ ...inputStyle, resize: 'none' } as React.CSSProperties}
                  onFocus={e => { e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)' }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div><label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Niche</label>
                  <input value={niche} onChange={e => setNiche(e.target.value)} style={inputStyle} /></div>
                <div><label style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6, display: 'block' }}>Genre</label>
                  <input value={genre} onChange={e => setGenre(e.target.value)} style={inputStyle} /></div>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Target Audience</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['indo', 'international'] as TargetAudience[]).map(aud => (
                    <button key={aud} type="button" onClick={() => setTargetAudience(aud)} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '6px 14px', borderRadius: 20, cursor: 'pointer', transition: 'all 0.2s',
                      ...(targetAudience === aud
                        ? { background: 'rgba(13,148,136,0.08)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.25)' }
                        : { background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }
                      ),
                    }}>
                      {aud === 'indo' ? '🇮🇩 Indo' : '🌍 International'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Brand Color</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 8, marginBottom: 8 }}>
                  {BRAND_COLORS.map(color => (
                    <button key={color} type="button" onClick={() => setBrandColor(color)} style={{
                      width: 32, height: 32, borderRadius: 8, cursor: 'pointer', backgroundColor: color, border: 'none',
                      outline: brandColor === color ? '2px solid #1e293b' : 'none', outlineOffset: 2,
                      boxShadow: brandColor === color ? `0 0 12px ${hexRgba(color, 0.4)}` : 'none',
                    }} />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <label style={{ color: '#94a3b8', fontSize: 12 }}>Custom</label>
                  <input type="color" value={brandColor} onChange={e => setBrandColor(e.target.value)} style={{ width: 40, height: 32, borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer', background: 'transparent' }} />
                </div>
              </div>
              <div>
                <p style={{ color: '#64748b', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Logo</p>
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoChange} />
                <button type="button" onClick={() => fileInputRef.current?.click()} style={{ ...inputStyle, cursor: 'pointer', textAlign: 'left', color: logoUrl ? '#475569' : '#94a3b8' }}>
                  {logoUrl ? 'Change logo image' : 'Upload logo image'}
                </button>
                {logoUrl && (
                  <div style={{ marginTop: 8, width: 48, height: 48, borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                    <img src={logoUrl} alt="Logo preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => { setShowModal(false); setEditingChannel(null); resetForm() }} style={{ color: '#94a3b8', background: 'none', border: 'none', fontSize: 13, cursor: 'pointer', padding: '10px 16px' }}>Cancel</button>
              <button type="button" onClick={editingChannel ? handleEditSubmit : handleCreate} disabled={!name.trim() || creating} style={{
                background: '#0d9488', color: 'white', borderRadius: 10, padding: '10px 20px', fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer',
                opacity: (!name.trim() || creating) ? 0.4 : 1,
              }}>
                {editingChannel ? 'Save Changes' : creating ? 'Creating...' : 'Create Channel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deletingChannel && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={() => setDeletingChannel(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(6px)' }} />
          <div style={{ position: 'relative', zIndex: 1, width: 380, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Delete "{deletingChannel.name}"?</h3>
            <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 20px', lineHeight: 1.5 }}>
              All projects in this channel will also be removed. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setDeletingChannel(null)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 12, color: '#64748b', background: 'none', border: '1px solid #e2e8f0', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={async () => { await deleteChannel(deletingChannel.id); setDeletingChannel(null) }} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: '#ef4444', color: 'white', border: 'none', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
