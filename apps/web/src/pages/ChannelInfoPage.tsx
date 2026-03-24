import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useChannel, useProjects, useCharacters, useWorldAssets } from '../db/hooks'
import { updateChannel } from '../db/actions'
import type { TargetAudience } from '@genzboard/types'

const BRAND_COLORS = ['#0d9488', '#d85a30', '#f0a050', '#1d9e75', '#378add', '#6366f1', '#d4537e', '#888892', '#E11D48', '#fb923c', '#4ade80', '#ec4899']

export const ChannelInfoPage = () => {
  const { cid } = useParams<{ cid: string }>()
  const channel = useChannel(cid)
  const projects = useProjects(cid)
  const characters = useCharacters(cid)
  const worldAssets = useWorldAssets(cid)

  const [formName, setFormName] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formNiche, setFormNiche] = useState('')
  const [formGenre, setFormGenre] = useState('')
  const [formAudience, setFormAudience] = useState<TargetAudience>('indo')
  const [formBrandColor, setFormBrandColor] = useState('#0d9488')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (channel) {
      setFormName(channel.name)
      setFormDesc(channel.description ?? '')
      setFormNiche(channel.niche ?? '')
      setFormGenre(channel.genre ?? '')
      setFormAudience(channel.targetAudience)
      setFormBrandColor(channel.brandColor)
    }
  }, [channel?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const flashSaved = useCallback(() => {
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }, [])

  const saveField = useCallback(async (field: string, value: unknown) => {
    if (!cid) return
    await updateChannel(cid, { [field]: value } as any)
    flashSaved()
  }, [cid, flashSaved])

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !cid) return
    const reader = new FileReader()
    reader.onload = async () => {
      await updateChannel(cid, { logoUrl: String(reader.result) } as any)
      flashSaved()
      e.target.value = ''
    }
    reader.readAsDataURL(file)
  }

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !cid) return
    const reader = new FileReader()
    reader.onload = async () => {
      await updateChannel(cid, { bgImageUrl: String(reader.result) } as any)
      flashSaved()
      e.target.value = ''
    }
    reader.readAsDataURL(file)
  }

  if (!channel) return null

  const shortCount = projects?.filter(p => p.contentType === 'short').length ?? 0
  const longCount = projects?.filter(p => p.contentType === 'long').length ?? 0

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#ffffff', border: '1px solid #e2e8f0',
    borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#1e293b',
    outline: 'none', fontFamily: 'Inter', boxSizing: 'border-box' as const,
    transition: 'border-color 0.15s',
  }

  return (
    <div style={{ padding: 28, maxWidth: 900, display: 'flex', gap: 32 }}>
      {/* Left — Form */}
      <div style={{ flex: 1 }}>
        {/* Saved indicator */}
        {saved && (
          <div style={{
            position: 'fixed', top: 60, right: 28, background: 'rgba(74,222,128,0.15)',
            border: '1px solid rgba(74,222,128,0.3)', borderRadius: 8, padding: '6px 14px',
            fontSize: 11, color: '#4ade80', fontWeight: 600, zIndex: 50,
          }}>
            Saved ✓
          </div>
        )}

        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: '0 0 24px' }}>Channel Info</h2>

        {/* Logo upload */}
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%', overflow: 'hidden',
            background: channel.logoUrl ? 'transparent' : `linear-gradient(135deg, ${channel.brandColor}, ${channel.brandColor}88)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid rgba(255,255,255,0.1)',
          }}>
            {channel.logoUrl ? (
              <img src={channel.logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 28, fontWeight: 800, color: 'white' }}>{channel.name.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div>
            <label style={{
              display: 'inline-block', background: 'rgba(13,148,136,0.12)', color: '#0d9488',
              padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
              border: '1px solid rgba(13,148,136,0.2)', transition: 'all 0.15s',
            }}>
              Upload Logo
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
            </label>
            <p style={{ fontSize: 10, color: '#94a3b8', marginTop: 6 }}>Recommended: 256×256 PNG</p>
          </div>
        </div>

        {/* Name */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 6, fontWeight: 600 }}>Name *</label>
          <input
            value={formName}
            onChange={e => setFormName(e.target.value)}
            onBlur={() => formName.trim() && saveField('name', formName.trim())}
            style={inputStyle}
            onFocus={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
          />
        </div>

        {/* Description */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 6, fontWeight: 600 }}>Description</label>
          <textarea
            rows={3}
            value={formDesc}
            onChange={e => setFormDesc(e.target.value)}
            onBlur={() => saveField('description', formDesc.trim() || null)}
            style={{ ...inputStyle, resize: 'none' as const }}
            onFocus={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
          />
        </div>

        {/* Niche + Genre */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div>
            <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 6, fontWeight: 600 }}>Niche</label>
            <input
              value={formNiche}
              onChange={e => setFormNiche(e.target.value)}
              onBlur={() => saveField('niche', formNiche.trim() || null)}
              style={inputStyle}
              placeholder="e.g. Animation"
              onFocus={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
            />
          </div>
          <div>
            <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 6, fontWeight: 600 }}>Genre</label>
            <input
              value={formGenre}
              onChange={e => setFormGenre(e.target.value)}
              onBlur={() => saveField('genre', formGenre.trim() || null)}
              style={inputStyle}
              placeholder="e.g. Thriller"
              onFocus={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
            />
          </div>
        </div>

        {/* Target Audience */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 8, fontWeight: 600 }}>Target Audience</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {([['indo', '🇮🇩 Indonesia'], ['international', '🌍 International']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => { setFormAudience(value); saveField('targetAudience', value) }}
                style={{
                  padding: '8px 16px', borderRadius: 8, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s',
                  border: formAudience === value ? '1px solid rgba(13,148,136,0.4)' : '1px solid rgba(255,255,255,0.07)',
                  background: formAudience === value ? 'rgba(13,148,136,0.12)' : '#141416',
                  color: formAudience === value ? '#0d9488' : 'rgba(255,255,255,0.45)',
                  fontWeight: formAudience === value ? 600 : 400,
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Brand Color */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 8, fontWeight: 600 }}>Brand Color</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {BRAND_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => { setFormBrandColor(color); saveField('brandColor', color) }}
                style={{
                  width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', border: 'none',
                  background: color, transition: 'all 0.15s',
                  boxShadow: formBrandColor === color ? `0 0 0 2px #0c0c0e, 0 0 0 4px ${color}` : 'none',
                  transform: formBrandColor === color ? 'scale(1.15)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Background Image */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase' as const, display: 'block', marginBottom: 8, fontWeight: 600 }}>Background Image</label>
          <div style={{
            width: '100%', aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden', marginBottom: 8,
            background: channel.bgImageUrl
              ? `url(${channel.bgImageUrl}) center/cover`
              : `linear-gradient(135deg, ${channel.brandColor}33, ${channel.brandColor}11)`,
            border: '1px solid #e2e8f0',
          }} />
          <label style={{
            display: 'inline-block', background: 'rgba(13,148,136,0.12)', color: '#0d9488',
            padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            border: '1px solid rgba(13,148,136,0.2)', transition: 'all 0.15s',
          }}>
            Upload Background
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBgUpload} />
          </label>
        </div>
      </div>

      {/* Right — Preview + Stats */}
      <div style={{ width: 280, position: 'sticky' as const, top: 24, alignSelf: 'flex-start' }}>
        {/* Live preview card */}
        <div style={{
          height: 220, borderRadius: 16, overflow: 'hidden', marginBottom: 16,
          background: channel.bgImageUrl
            ? `linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.72)), url(${channel.bgImageUrl}) center/cover`
            : `linear-gradient(135deg, ${formBrandColor}44, ${formBrandColor}11)`,
          border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column',
          justifyContent: 'flex-end', padding: 16, position: 'relative',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, marginBottom: 8,
            background: channel.logoUrl ? `url(${channel.logoUrl}) center/cover` : `linear-gradient(135deg, ${formBrandColor}, ${formBrandColor}88)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid rgba(255,255,255,0.2)',
          }}>
            {!channel.logoUrl && <span style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>{formName.charAt(0)?.toUpperCase() ?? '?'}</span>}
          </div>
          <p style={{ fontSize: 16, fontWeight: 800, color: 'white', margin: 0 }}>{formName || 'Channel Name'}</p>
          {formNiche && <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)', margin: '2px 0 0' }}>{formNiche}{formGenre ? ` · ${formGenre}` : ''}</p>}
        </div>

        {/* Stats */}
        <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: 16 }}>
          <h4 style={{ fontSize: 11, fontWeight: 700, color: '#64748b', margin: '0 0 12px', letterSpacing: '0.06em', textTransform: 'uppercase' as const }}>Stats</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { label: 'Short', value: shortCount, color: '#0d9488' },
              { label: 'Long', value: longCount, color: '#378add' },
              { label: 'Characters', value: characters?.length ?? 0, color: '#f0a050' },
              { label: 'World Assets', value: worldAssets?.length ?? 0, color: '#4ade80' },
            ].map(s => (
              <div key={s.label} style={{ background: '#ffffff', borderRadius: 8, padding: '10px 12px' }}>
                <p style={{ fontSize: 18, fontWeight: 800, color: s.color, margin: 0 }}>{s.value}</p>
                <p style={{ fontSize: 9, color: '#94a3b8', margin: '2px 0 0' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
