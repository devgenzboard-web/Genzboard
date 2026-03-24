import { useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { useChannel, useProjects } from '../db/hooks'
import type { Project } from '@genzboard/types'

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

function ContentTypeCard({ type, channelId, projects }: {
  type: 'short' | 'long'
  channelId: string | undefined
  projects: Project[] | undefined
}) {
  const navigate = useNavigate()
  const typeProjects = projects?.filter((p) => p.contentType === type) ?? []
  const inProgress = typeProjects.filter((p) => p.status === 'in_progress').length
  const published = typeProjects.filter((p) => p.status === 'published').length
  const lastUpdated = [...typeProjects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.updatedAt

  const [hovered, setHovered] = useState(false)

  return (
    <div
      onClick={() => navigate(`/channels/${channelId}/${type}`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 16, background: '#ffffff', overflow: 'hidden', cursor: 'pointer',
        border: hovered ? '1px solid rgba(13,148,136,0.3)' : '1px solid #e2e8f0',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: hovered ? '0 12px 32px rgba(0,0,0,0.08)' : '0 1px 3px rgba(0,0,0,0.04)',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Icon area */}
      <div style={{ height: 150, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', borderBottom: '1px solid #e2e8f0' }}>
        {type === 'short' ? (
          <>
            <svg width="72" height="115" viewBox="0 0 72 115" className="float-anim">
              <rect x="4" y="4" width="64" height="107" rx="10" fill="#1e293b" stroke="rgba(0,0,0,0.1)" strokeWidth="1.5" />
              <rect x="24" y="6" width="24" height="5" rx="2.5" fill="rgba(255,255,255,0.12)" />
              <rect x="8" y="14" width="56" height="88" rx="4" fill="#f0f5fa" />
              <rect x="10" y="16" width="52" height="18" rx="2" fill="#e2e8f0" />
              <rect x="10" y="36" width="24" height="18" rx="2" fill="#f1f5f9" />
              <rect x="36" y="36" width="26" height="18" rx="2" fill="#e2e8f0" />
              <rect x="10" y="56" width="52" height="18" rx="2" fill="#f1f5f9" />
              <rect x="10" y="76" width="52" height="22" rx="2" fill="#e2e8f0" />
              <line x1="8" y1="35" x2="64" y2="35" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="5 3" className="scan-v" />
              <rect x="26" y="106" width="20" height="3" rx="1.5" fill="rgba(255,255,255,0.15)" />
            </svg>
            <div className="rec-blink" style={{ position: 'absolute', top: 10, right: 12, width: 7, height: 7, borderRadius: '50%', background: '#0d9488' }} />
          </>
        ) : (
          <>
            <svg width="115" height="72" viewBox="0 0 115 72" className="float-anim-slow">
              <rect x="4" y="4" width="107" height="64" rx="10" fill="#1e293b" stroke="rgba(0,0,0,0.1)" strokeWidth="1.5" />
              <rect x="6" y="24" width="5" height="24" rx="2.5" fill="rgba(255,255,255,0.12)" />
              <rect x="14" y="8" width="88" height="56" rx="4" fill="#f0f5fa" />
              <rect x="16" y="10" width="40" height="24" rx="2" fill="#e2e8f0" />
              <rect x="58" y="10" width="42" height="24" rx="2" fill="#f1f5f9" />
              <rect x="16" y="36" width="26" height="24" rx="2" fill="#f1f5f9" />
              <rect x="44" y="36" width="28" height="24" rx="2" fill="#e2e8f0" />
              <rect x="74" y="36" width="26" height="24" rx="2" fill="#f1f5f9" />
              <line x1="14" y1="34" x2="102" y2="34" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="5 3" className="scan-h" />
              <rect x="106" y="26" width="3" height="20" rx="1.5" fill="rgba(255,255,255,0.15)" />
            </svg>
            <div className="rec-blink-slow" style={{ position: 'absolute', top: 10, right: 12, width: 7, height: 7, borderRadius: '50%', background: '#0d9488' }} />
          </>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: '14px 16px 16px' }}>
        <h2 style={{ fontWeight: 900, fontSize: 26, color: '#1e293b', letterSpacing: '-0.05em', margin: '0 0 3px', lineHeight: 1 }}>
          {type === 'short' ? 'Short' : 'Long'}
        </h2>
        <p style={{ fontSize: 10, color: '#94a3b8', margin: '0 0 9px' }}>
          {type === 'short' ? '0–90 detik · Vertical 9:16' : '>90 detik · Horizontal 16:9'}
        </p>
        <span style={{
          display: 'inline-block', fontSize: 8, fontWeight: 700, padding: '3px 9px', borderRadius: 20, marginBottom: 12,
          ...(type === 'short'
            ? { background: 'rgba(34,197,94,0.08)', color: '#16a34a', border: '0.5px solid rgba(34,197,94,0.2)' }
            : { background: 'rgba(234,88,12,0.08)', color: '#ea580c', border: '0.5px solid rgba(234,88,12,0.2)' }
          ),
        }}>
          {type === 'short' ? '15–45s sweet spot' : 'Film & Series'}
        </span>
        <div style={{ height: 1, background: '#e2e8f0', marginBottom: 12 }} />
        <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: '0 0 3px' }}>{typeProjects.length} projects</p>
        <p style={{ fontSize: 10, color: '#94a3b8', margin: '0 0 8px' }}>{inProgress} in progress · {published} published</p>
        <div style={{ height: 2, background: '#e2e8f0', borderRadius: 1, overflow: 'hidden', marginBottom: lastUpdated ? 8 : 12 }}>
          <div style={{
            height: '100%', borderRadius: 1, background: '#0d9488',
            width: typeProjects.length > 0 ? `${Math.round(published / typeProjects.length * 100)}%` : '0%',
            transition: 'width 0.5s',
          }} />
        </div>
        {lastUpdated && <p style={{ fontSize: 9, color: '#94a3b8', margin: '0 0 10px' }}>Updated {timeAgo(lastUpdated)}</p>}
        <p style={{ fontSize: 11, fontWeight: 600, color: '#0d9488', margin: 0, letterSpacing: '-0.01em' }}>
          Lihat {type === 'short' ? 'Short' : 'Long'} Projects →
        </p>
      </div>
    </div>
  )
}

function SettingsCard({ channelId }: { channelId: string | undefined }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)

  return (
    <div
      onClick={() => navigate(`/channels/${channelId}/settings/info`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 16, background: '#ffffff', overflow: 'hidden', cursor: 'pointer',
        border: hovered ? '1px solid rgba(13,148,136,0.3)' : '1px solid #e2e8f0',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: hovered ? '0 12px 32px rgba(0,0,0,0.08)' : '0 1px 3px rgba(0,0,0,0.04)',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Icon area */}
      <div style={{ height: 150, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', borderBottom: '1px solid #e2e8f0' }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'transform 3s linear', transform: hovered ? 'rotate(360deg)' : 'rotate(0deg)' }}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 16px 16px' }}>
        <h2 style={{ fontWeight: 900, fontSize: 26, color: '#1e293b', letterSpacing: '-0.05em', margin: '0 0 3px', lineHeight: 1 }}>
          Settings
        </h2>
        <p style={{ fontSize: 10, color: '#94a3b8', margin: '0 0 9px' }}>
          Channel configuration
        </p>
        <div style={{ height: 1, background: '#e2e8f0', marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {['Characters', 'World', 'Info'].map(label => (
            <span key={label} style={{ fontSize: 9, padding: '3px 8px', borderRadius: 6, background: '#f1f5f9', color: '#64748b' }}>{label}</span>
          ))}
        </div>
        <p style={{ fontSize: 11, fontWeight: 600, color: '#0d9488', margin: 0, letterSpacing: '-0.01em' }}>
          Kelola Settings →
        </p>
      </div>
    </div>
  )
}

export const ChannelHomePage = () => {
  const { cid } = useParams<{ cid: string }>()
  const channel = useChannel(cid)
  const projects = useProjects(cid)

  return (
    <div style={{ minHeight: '100vh', background: '#f0f5fa', position: 'relative' }}>

      {/* Topbar */}
      <header className="topbar-glass" style={{
        height: 50, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 6,
        position: 'sticky', top: 0, zIndex: 50,
      }}>
        <NavLink to="/channels" style={{ fontSize: 11, color: '#64748b', textDecoration: 'none', transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
          onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
        >Channels</NavLink>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
          <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{channel?.name}</span>
      </header>

      <main style={{ position: 'relative', zIndex: 1 }}>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: 'calc(100vh - 120px)', padding: '28px 24px',
        }}>
          {/* Channel header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(13,148,136,0.1)', border: '1px solid rgba(13,148,136,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#0d9488', flexShrink: 0 }}>
              {channel?.name?.slice(0, 2).toUpperCase() ?? 'CH'}
            </div>
            <div>
              <h1 style={{ fontWeight: 800, fontSize: 20, color: '#1e293b', letterSpacing: '-0.03em', margin: 0 }}>{channel?.name}</h1>
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, marginTop: 2 }}>
                {[channel?.niche, channel?.genre].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 28 }}>Pilih tipe konten yang ingin dikerjakan</p>

          {/* 3 cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, maxWidth: 860 }}>
            <ContentTypeCard type="short" channelId={cid} projects={projects} />
            <ContentTypeCard type="long" channelId={cid} projects={projects} />
            <SettingsCard channelId={cid} />
          </div>
        </div>
      </main>
    </div>
  )
}
