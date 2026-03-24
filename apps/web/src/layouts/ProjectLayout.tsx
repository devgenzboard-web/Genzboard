import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useProjectStore } from '../stores/project.store'
import { useChannel, useProject, useProjects } from '../db/hooks'
import { PanelDetailSidebar } from '../components/PanelDetailSidebar'
import type { ContentType } from '@genzboard/types'

const NAV_ITEMS = [
  { to: 'brief', label: 'Brief', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  )},
  { to: 'chars', label: 'Characters', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )},
  { to: 'world', label: 'World', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  )},
  { to: 'board', label: 'Board', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  )},
  { to: 'script', label: 'Script', icon: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>
    </svg>
  )},
]

function LogoMark() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 16px', borderBottom: '1px solid #e2e8f0' }}>
      <div style={{
        width: 28, height: 28, borderRadius: 8,
        background: 'rgba(13,148,136,0.1)',
        border: '1px solid rgba(13,148,136,0.2)',
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, padding: 6,
      }}>
        {[0, 1, 2, 3].map(i => <div key={i} style={{ background: '#0d9488', borderRadius: 1.5 }} />)}
      </div>
      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.03em' }}>
        <span style={{ color: '#1e293b' }}>Genz</span>
        <span style={{ color: '#0d9488' }}>board</span>
      </span>
      <span style={{
        fontSize: 9, fontWeight: 600, marginLeft: 'auto', padding: '2px 8px', borderRadius: 20,
        background: '#f1f5f9', color: '#94a3b8',
        border: '1px solid #e2e8f0',
      }}>beta</span>
    </div>
  )
}

function StatusPillSmall({ status }: { status: string }) {
  const styles: Record<string, { bg: string; color: string }> = {
    draft:       { bg: '#f1f5f9',              color: '#94a3b8' },
    in_progress: { bg: 'rgba(13,148,136,0.1)', color: '#0d9488' },
    review:      { bg: 'rgba(251,146,60,0.1)', color: '#ea580c' },
    published:   { bg: 'rgba(34,197,94,0.1)',  color: '#16a34a' },
  }
  const labels: Record<string, string> = {
    draft: 'Draft', in_progress: 'In Progress', review: 'Review', published: 'Published',
  }
  const s = styles[status] ?? styles.draft
  return (
    <span style={{ fontSize: 9, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: s.bg, color: s.color }}>{labels[status] ?? status}</span>
  )
}

export const ProjectLayout = () => {
  const { cid, pid } = useParams<{ cid: string; pid: string }>()
  const id = pid
  const location = useLocation()
  const navigate = useNavigate()
  const contentType: ContentType = location.pathname.includes('/short/') ? 'short' : 'long'
  const { setActiveProjectId, setActiveChannelId, setActiveContentType } = useProjectStore()

  const project = useProject(id)
  const projects = useProjects(cid, contentType)
  const channel = useChannel(cid)

  useEffect(() => {
    setActiveProjectId(id ?? null)
    setActiveChannelId(cid ?? null)
    setActiveContentType(contentType)
    return () => {
      setActiveProjectId(null)
      setActiveChannelId(null)
      setActiveContentType(null)
    }
  }, [id, cid, contentType, setActiveProjectId, setActiveChannelId, setActiveContentType])

  const activeSegment = location.pathname.split('/').pop() ?? 'board'
  const activePage = NAV_ITEMS.find((n) => n.to === activeSegment)?.label ?? 'Board'

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#f0f5fa' }}>
      {/* Sidebar */}
      <aside style={{ width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column', background: '#ffffff', borderRight: '1px solid #e2e8f0', overflow: 'hidden', position: 'relative', zIndex: 10 }}>
        <LogoMark />

        {channel && (
          <div style={{ padding: '10px 10px 4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 24, height: 24, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 9, fontWeight: 800, flexShrink: 0, background: '#0d9488' }}>
                {channel.name.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{channel.name}</p>
                <p style={{ fontSize: 9, color: '#94a3b8', margin: 0, textTransform: 'capitalize' }}>{contentType}</p>
              </div>
            </div>
          </div>
        )}

        <div style={{ padding: '12px 10px 8px' }}>
          <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', padding: '0 6px', marginBottom: 6 }}>
            Projects
          </p>
          <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {projects?.map((p) => (
              <NavLink
                key={p.id}
                to={`/channels/${cid}/${contentType}/${p.id}/board`}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                  borderRadius: 10, fontSize: 12, fontWeight: isActive ? 600 : 500,
                  textDecoration: 'none', transition: 'all 0.15s',
                  ...(isActive
                    ? { background: 'rgba(13,148,136,0.08)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.15)' }
                    : { color: '#64748b', border: '1px solid transparent' }
                  ),
                })}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, backgroundColor: p.colorPalette?.[0] ?? '#0d9488' }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{p.title}</span>
              </NavLink>
            ))}
          </div>
        </div>

        {id && (
          <div style={{ padding: '4px 10px' }}>
            <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', padding: '0 6px', marginBottom: 6 }}>
              Navigate
            </p>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={`/channels/${cid}/${contentType}/${id}/${item.to}`}
                  style={({ isActive }) => ({
                    display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                    borderRadius: 10, fontSize: 12, fontWeight: isActive ? 600 : 500,
                    textDecoration: 'none', transition: 'all 0.15s',
                    ...(isActive
                      ? { background: 'rgba(13,148,136,0.08)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.15)' }
                      : { color: '#64748b', border: '1px solid transparent' }
                    ),
                  })}
                >
                  <span style={{ width: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        )}

        <div style={{ flex: 1 }} />

        <div style={{ padding: 12, borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={() => navigate(`/channels/${cid}/${contentType}`, { state: { openModal: true } })}
            style={{
              width: '100%', padding: '10px 0', borderRadius: 12, fontWeight: 600, fontSize: 12,
              background: '#0d9488', color: 'white', border: 'none', cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            onMouseEnter={e => (e.target as HTMLElement).style.background = '#0f766e'}
            onMouseLeave={e => (e.target as HTMLElement).style.background = '#0d9488'}
          >
            + New Project
          </button>
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar */}
        <header style={{
          height: 48, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px', position: 'sticky', top: 0, zIndex: 10,
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
        }}>
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
            <NavLink to="/channels" style={{ color: '#64748b', textDecoration: 'none', transition: 'color 0.15s', cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
              onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
            >Channels</NavLink>

            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
              <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <NavLink to={`/channels/${cid}`} style={{ color: '#64748b', textDecoration: 'none', transition: 'color 0.15s', cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
              onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
            >{channel?.name ?? '…'}</NavLink>

            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
              <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <NavLink to={`/channels/${cid}/${contentType}`} style={{ color: '#64748b', textDecoration: 'none', transition: 'color 0.15s', cursor: 'pointer', textTransform: 'capitalize' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
              onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
            >{contentType}</NavLink>

            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#cbd5e1', flexShrink: 0 }}>
              <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <span style={{ fontWeight: 700, color: '#1e293b' }}>{activePage}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {project && <StatusPillSmall status={project.status} />}
            <button type="button" style={{
              fontSize: 11, fontWeight: 600, padding: '6px 14px', borderRadius: 8,
              background: '#f1f5f9', color: '#64748b',
              border: '1px solid #e2e8f0', cursor: 'pointer',
            }}>Export PDF</button>
          </div>
        </header>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <main style={{ flex: 1, overflowY: 'auto', background: '#f0f5fa', position: 'relative' }}>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <Outlet />
            </div>
          </main>
          <PanelDetailSidebar />
        </div>
      </div>
    </div>
  )
}
