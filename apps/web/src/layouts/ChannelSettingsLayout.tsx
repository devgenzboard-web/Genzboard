import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { useChannel } from '../db/hooks'

const SETTINGS_NAV = [
  {
    to: 'info',
    label: 'Info',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  },
  {
    to: 'chars',
    label: 'Characters',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    to: 'world',
    label: 'World Assets',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
]

export const ChannelSettingsLayout = () => {
  const { cid } = useParams<{ cid: string }>()
  const channel = useChannel(cid)
  const navigate = useNavigate()

  if (!cid) return null

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#f0f5fa', fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: '#ffffff', borderRight: '1px solid #e2e8f0',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ height: 56, padding: '0 18px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ width: 24, height: 24, borderRadius: 6, background: 'linear-gradient(135deg, #0d9488, #14b8a6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: 'white', fontSize: 11, fontWeight: 900 }}>G</span>
          </div>
          <span style={{ fontWeight: 800, fontSize: 14, letterSpacing: '-0.02em' }}>
            <span style={{ color: '#1e293b' }}>Genz</span>
            <span style={{ color: '#0d9488' }}>board</span>
          </span>
        </div>

        {/* Channel info chip */}
        <div style={{ padding: '16px 18px 12px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              background: `linear-gradient(135deg, ${channel?.brandColor ?? '#0d9488'}, ${channel?.brandColor ?? '#0d9488'}88)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: 'white',
            }}>
              {channel?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#1e293b', margin: 0, lineHeight: 1.2 }}>
                {channel?.name ?? 'Channel'}
              </p>
              <p style={{ fontSize: 9, color: '#94a3b8', margin: 0, marginTop: 1 }}>Settings</p>
            </div>
          </div>
        </div>

        {/* Section label */}
        <div style={{ padding: '16px 18px 8px' }}>
          <span style={{ fontSize: 9, fontWeight: 600, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Settings</span>
        </div>

        {/* Nav items */}
        <nav style={{ padding: '0 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {SETTINGS_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8,
                fontSize: 12, fontWeight: 500, textDecoration: 'none', transition: 'all 0.15s',
                color: isActive ? '#0d9488' : '#64748b',
                background: isActive ? 'rgba(13,148,136,0.08)' : 'transparent',
              })}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Back button */}
        <div style={{ padding: '12px 10px', borderTop: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={() => navigate(`/channels/${cid}`)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#64748b',
              background: 'none', border: 'none', cursor: 'pointer', padding: '6px 8px', borderRadius: 6,
              transition: 'color 0.15s', width: '100%',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
            </svg>
            ← Back to Channel
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar breadcrumb */}
        <div style={{
          height: 48, background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 24px', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
        }}>
          <NavLink to="/channels" style={{ fontSize: 12, color: '#64748b', textDecoration: 'none', transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
          >Channels</NavLink>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" style={{ flexShrink: 0 }}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <NavLink to={`/channels/${cid}`} style={{ fontSize: 12, color: '#64748b', textDecoration: 'none', transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#0d9488')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
          >{channel?.name ?? '…'}</NavLink>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" style={{ flexShrink: 0 }}>
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span style={{ fontSize: 12, color: '#1e293b', fontWeight: 500 }}>Settings</span>
        </div>

        {/* Content area */}
        <div style={{ flex: 1, overflow: 'auto', position: 'relative' }}>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
