import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useProject, useScenes, useCharacters, useWorldAssets } from '../db/hooks'
import { db } from '../db/schema'
import { updateProject } from '../db/actions'
import { formatDuration } from '../lib/formatDuration'
import type { ProjectPlatform, ProjectMood, ProjectStatus, Panel, PanelStatus, YtVisibility } from '@genzboard/types'

// ── Constants ─────────────────────────────────────────────

const MOODS: ProjectMood[] = ['dark', 'thriller', 'emotional', 'atmospheric', 'tense', 'fun', 'epic', 'calm']
const PLATFORMS: ProjectPlatform[] = ['animation', 'youtube', 'instagram', 'tiktok', 'film', 'other']
const STATUS_OPTIONS: { key: ProjectStatus; label: string; color: string; bg: string }[] = [
  { key: 'draft',       label: 'Draft',       color: 'rgba(255,255,255,0.5)', bg: 'rgba(255,255,255,0.06)' },
  { key: 'in_progress', label: 'In Progress', color: '#0f766e',              bg: 'rgba(13,148,136,0.12)' },
  { key: 'review',      label: 'Review',      color: '#fdba74',              bg: 'rgba(251,146,60,0.12)' },
  { key: 'published',   label: 'Published',   color: '#86efac',              bg: 'rgba(74,222,128,0.12)' },
]
const YT_CATEGORIES = [
  'Film & Animation', 'Autos & Vehicles', 'Music', 'Pets & Animals', 'Sports',
  'Travel & Events', 'Gaming', 'People & Blogs', 'Comedy', 'Entertainment',
  'News & Politics', 'Howto & Style', 'Education', 'Science & Technology',
  'Nonprofits & Activism',
]
const PANEL_STATUS_COLORS: Record<PanelStatus, string> = {
  empty: '#2a2a32', draft: '#6366f1', review: '#fb923c', final: '#4ade80',
}

// ── Helpers ───────────────────────────────────────────────

const labelSt: React.CSSProperties = {
  fontSize: 10, color: '#64748b', letterSpacing: '0.06em',
  textTransform: 'uppercase', display: 'block', marginBottom: 6, fontWeight: 600,
}
const inputSt: React.CSSProperties = {
  width: '100%', background: '#f0f5fa', border: '1px solid #e2e8f0',
  borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#1e293b',
  outline: 'none', fontFamily: 'Inter', boxSizing: 'border-box',
}
const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)'
}
const onBlurReset = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'none'
}

function SectionHeading({ num, title }: { num: number; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, marginTop: 28 }}>
      <span style={{
        width: 22, height: 22, borderRadius: 6, background: 'rgba(13,148,136,0.15)',
        color: '#0d9488', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{num}</span>
      <h2 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', letterSpacing: '-0.01em', margin: 0 }}>{title}</h2>
      <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
    </div>
  )
}

function getSceneStatus(panels: Panel[]): PanelStatus {
  if (panels.length === 0) return 'empty'
  if (panels.every(p => p.status === 'final')) return 'final'
  if (panels.some(p => p.status === 'review')) return 'review'
  if (panels.some(p => p.status === 'draft')) return 'draft'
  return 'empty'
}

// ── BriefPage ─────────────────────────────────────────────

export const BriefPage = () => {
  const { pid: projectId, cid } = useParams<{ pid: string; cid: string }>()
  const navigate = useNavigate()
  const project = useProject(projectId)
  const scenes = useScenes(projectId)
  const panels = useLiveQuery(
    () => projectId
      ? db.panels.where('projectId').equals(projectId).filter(p => !p.deletedAt).toArray()
      : [],
    [projectId]
  )
  const characters = useCharacters(cid)
  const worldAssets = useWorldAssets(cid)

  // ── Local form state ────────────────────────────────────

  const [title, setTitle] = useState('')
  const [logline, setLogline] = useState('')
  const [premise, setPremise] = useState('')
  const [targetDuration, setTargetDuration] = useState(180)

  const [ytTitle, setYtTitle] = useState('')
  const [ytDescription, setYtDescription] = useState('')
  const [ytTags, setYtTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [ytCategory, setYtCategory] = useState('')
  const [ytVisibility, setYtVisibility] = useState<YtVisibility>('public')
  const [internalNotes, setInternalNotes] = useState('')
  const [refLinks, setRefLinks] = useState<{ url: string; label: string }[]>([])
  const [refUrl, setRefUrl] = useState('')
  const [refLabel, setRefLabel] = useState('')

  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (project) {
      setTitle(project.title)
      setLogline(project.logline ?? '')
      setPremise(project.premise ?? '')
      setTargetDuration(project.targetDuration)
      setYtTitle(project.ytTitle ?? '')
      setYtDescription(project.ytDescription ?? '')
      setYtTags(project.ytTags ?? [])
      setYtCategory(project.ytCategory ?? '')
      setYtVisibility(project.ytVisibility ?? 'public')
      setInternalNotes(project.internalNotes ?? '')
      setRefLinks(project.referenceLinks ?? [])
    }
  }, [project])

  if (!project || !projectId) return null

  const save = async (data: Parameters<typeof updateProject>[1]) => {
    await updateProject(projectId, data)
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1800)
  }

  // ── Stats ───────────────────────────────────────────────

  const totalDuration = panels?.reduce((a, p) => a + p.durationSec, 0) ?? 0
  const finalCount = panels?.filter(p => p.status === 'final').length ?? 0
  const completionPct = panels && panels.length > 0 ? Math.round((finalCount / panels.length) * 100) : 0

  return (
    <div style={{ padding: '0 24px 40px' }}>

      {/* ── STATS HEADER STRIP ─────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0',
        marginBottom: 0, overflow: 'hidden', position: 'sticky', top: 0, zIndex: 5,
      }}>
        {[
          { label: 'Scenes', value: scenes?.length ?? 0, color: '#0d9488' },
          { label: 'Panels', value: panels?.length ?? 0, color: '#1e293b' },
          { label: 'Duration', value: formatDuration(totalDuration), color: '#4ade80' },
          { label: 'Done', value: `${completionPct}%`, color: '#fb923c' },
        ].map((s, i) => (
          <div key={s.label} style={{
            flex: 1, padding: '12px 14px', textAlign: 'center',
            borderRight: i < 3 ? '1px solid rgba(255,255,255,0.07)' : 'none',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94a3b8', marginTop: 3 }}>{s.label}</div>
          </div>
        ))}

        {/* Status */}
        <div style={{ flex: 1.2, padding: '8px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {STATUS_OPTIONS.map(s => {
              const isActive = project.status === s.key
              return (
                <button key={s.key} type="button" onClick={() => save({ status: s.key })} style={{
                  fontSize: 9, padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontWeight: 600,
                  transition: 'all 0.15s', border: 'none',
                  background: isActive ? s.bg : 'rgba(255,255,255,0.04)',
                  color: isActive ? s.color : 'rgba(255,255,255,0.25)',
                }}>{s.label}</button>
              )
            })}
          </div>
        </div>

        {/* Saved flash */}
        {savedFlash && (
          <div style={{ padding: '0 12px', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
            <span style={{ fontSize: 10, color: '#4ade80' }}>Saved</span>
          </div>
        )}
      </div>

      {/* ── SCENE PROGRESS ─────────────────────────────────── */}
      {scenes && scenes.length > 0 && (
        <div style={{
          background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0',
          padding: '14px 16px', marginTop: 10,
        }}>
          <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Scene Progress</p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {scenes.map(scene => {
              const sp = panels?.filter(p => p.sceneId === scene.id) ?? []
              const st = getSceneStatus(sp)
              const stColor = PANEL_STATUS_COLORS[st]
              const pct = sp.length > 0 ? Math.round((sp.filter(p => p.status === 'final').length / sp.length) * 100) : 0
              return (
                <div key={scene.id} title={`${scene.title} — ${st} (${pct}%)`} style={{
                  flex: 1, minWidth: 60, maxWidth: 120, background: '#f8fafc',
                  borderRadius: 8, padding: '8px 10px',
                }}>
                  <p style={{ fontSize: 9, color: '#64748b', margin: '0 0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{scene.title}</p>
                  <div style={{ height: 4, background: '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 2, width: `${pct}%`, background: stColor, transition: 'width 0.3s' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          SECTION 1 — STORY BRIEF
          ═══════════════════════════════════════════════════════ */}

      <SectionHeading num={1} title="STORY BRIEF" />

      {/* Title */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Title</label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          onBlur={e => { save({ title: title.trim() || project.title }); onBlurReset(e) }}
          onFocus={onFocus}
          style={inputSt}
        />
      </div>

      {/* Logline */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Logline</label>
        <input
          value={logline}
          placeholder="One sentence that sells your story..."
          onChange={e => setLogline(e.target.value)}
          onBlur={e => { save({ logline: logline.trim() || null }); onBlurReset(e) }}
          onFocus={onFocus}
          style={inputSt}
        />
        <p style={{ fontSize: 10, color: '#cbd5e1', textAlign: 'right', marginTop: 4 }}>{logline.length}/120</p>
      </div>

      {/* Premise */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Premise</label>
        <textarea
          rows={5}
          value={premise}
          placeholder="Describe your story — characters, world, conflict, stakes..."
          onChange={e => setPremise(e.target.value)}
          onBlur={e => { save({ premise: premise.trim() || null }); onBlurReset(e) }}
          onFocus={onFocus}
          style={{ ...inputSt, resize: 'none' } as React.CSSProperties}
        />
      </div>

      {/* Mood pills */}
      <div style={{ marginBottom: 14 }}>
        <p style={labelSt}>Mood</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {MOODS.map(m => (
            <button key={m} type="button" onClick={() => save({ mood: project.mood === m ? null : m })} style={{
              fontSize: 11, padding: '5px 14px', borderRadius: 20, cursor: 'pointer', transition: 'all 0.15s',
              ...(project.mood === m
                ? { background: 'rgba(13,148,136,0.15)', color: '#0f766e', border: '1px solid rgba(13,148,136,0.3)' }
                : { background: '#ffffff', color: '#94a3b8', border: '1px solid #e2e8f0' }
              ),
            }}>{m}</button>
          ))}
        </div>
      </div>

      {/* Target Duration + Platform — side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        <div>
          <label style={labelSt}>Target Duration</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="range" min={30} max={600} step={15}
              value={targetDuration}
              onChange={e => { const v = parseInt(e.target.value); setTargetDuration(v); save({ targetDuration: v }) }}
              style={{ flex: 1 }}
            />
            <span style={{ color: '#0f766e', fontWeight: 600, minWidth: 52, textAlign: 'right', fontSize: 13 }}>
              {formatDuration(targetDuration)}
            </span>
          </div>
        </div>
        <div>
          <label style={labelSt}>Platform</label>
          <select
            value={project.platform}
            onChange={e => save({ platform: e.target.value as ProjectPlatform })}
            onFocus={onFocus} onBlur={onBlurReset}
            style={{ ...inputSt, cursor: 'pointer' }}
          >
            {PLATFORMS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          SECTION 2 — CAST & WORLD
          ═══════════════════════════════════════════════════════ */}

      <SectionHeading num={2} title="CAST & WORLD" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Characters */}
        <div style={{
          background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0',
          padding: '14px 16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
              Characters
            </p>
            <button
              type="button"
              onClick={() => navigate(`/channels/${cid}/settings/chars`)}
              style={{
                width: 24, height: 24, borderRadius: 6, border: '1px solid rgba(13,148,136,0.25)',
                background: 'rgba(13,148,136,0.1)', color: '#0d9488', fontSize: 14, fontWeight: 700,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              title="Browse character library"
            >+</button>
          </div>

          {characters && characters.length === 0 && (
            <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>No characters in this channel yet.</p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {characters?.map(char => (
              <div key={char.id} title={char.name} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%', overflow: 'hidden',
                  background: char.imageUrl ? 'transparent' : char.colorTag,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '2px solid rgba(255,255,255,0.08)',
                }}>
                  {char.imageUrl
                    ? <img src={char.imageUrl} alt={char.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>{(char.nickname ?? char.name.slice(0, 2)).toUpperCase()}</span>
                  }
                </div>
                <span style={{ fontSize: 8, color: '#94a3b8', maxWidth: 48, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' }}>{char.nickname ?? char.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* World Assets */}
        <div style={{
          background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0',
          padding: '14px 16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <p style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
              World Assets
            </p>
            <button
              type="button"
              onClick={() => navigate(`/channels/${cid}/settings/world`)}
              style={{
                width: 24, height: 24, borderRadius: 6, border: '1px solid rgba(13,148,136,0.25)',
                background: 'rgba(13,148,136,0.1)', color: '#0d9488', fontSize: 14, fontWeight: 700,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              title="Browse world asset library"
            >+</button>
          </div>

          {worldAssets && worldAssets.length === 0 && (
            <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>No world assets in this channel yet.</p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {worldAssets?.map(asset => (
              <div key={asset.id} title={asset.title} style={{
                background: '#f8fafc', border: '1px solid #e2e8f0',
                borderRadius: 8, padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {asset.imageUrl && (
                  <img src={asset.imageUrl} alt="" style={{ width: 20, height: 20, borderRadius: 4, objectFit: 'cover' }} />
                )}
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{asset.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          SECTION 3 — YOUTUBE INFO
          ═══════════════════════════════════════════════════════ */}

      <SectionHeading num={3} title="YOUTUBE INFO" />

      {/* YT Title */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>YouTube Title</label>
        <input
          value={ytTitle}
          placeholder="Title as it appears on YouTube..."
          onChange={e => setYtTitle(e.target.value)}
          onBlur={e => { save({ ytTitle: ytTitle.trim() || null }); onBlurReset(e) }}
          onFocus={onFocus}
          style={inputSt}
        />
      </div>

      {/* YT Description */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>YouTube Description</label>
        <textarea
          rows={6}
          value={ytDescription}
          placeholder="Full description with links, timestamps, credits..."
          onChange={e => setYtDescription(e.target.value)}
          onBlur={e => { save({ ytDescription: ytDescription.trim() || null }); onBlurReset(e) }}
          onFocus={onFocus}
          style={{ ...inputSt, resize: 'vertical' } as React.CSSProperties}
        />
      </div>

      {/* Tags */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Tags</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
          {ytTags.map((tag, i) => (
            <span key={`${tag}-${i}`} style={{
              fontSize: 10, background: 'rgba(13,148,136,0.1)', color: '#0f766e',
              padding: '4px 10px', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 4,
              border: '1px solid rgba(13,148,136,0.15)',
            }}>
              {tag}
              <button type="button" onClick={() => {
                const next = ytTags.filter((_, idx) => idx !== i)
                setYtTags(next); save({ ytTags: next })
              }} style={{ fontSize: 10, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>×</button>
            </span>
          ))}
        </div>
        <input
          value={tagInput}
          onChange={e => setTagInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && tagInput.trim()) {
              e.preventDefault()
              const next = [...ytTags, tagInput.trim()]
              setYtTags(next); setTagInput(''); save({ ytTags: next })
            }
          }}
          onFocus={onFocus} onBlur={onBlurReset}
          placeholder="Type tag + Enter"
          style={inputSt}
        />
      </div>

      {/* Category + Visibility — side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        <div>
          <label style={labelSt}>Category</label>
          <select
            value={ytCategory}
            onChange={e => { setYtCategory(e.target.value); save({ ytCategory: e.target.value || null }) }}
            onFocus={onFocus} onBlur={onBlurReset}
            style={{ ...inputSt, cursor: 'pointer' }}
          >
            <option value="">Select category...</option>
            {YT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={labelSt}>Visibility</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['public', 'private', 'unlisted'] as YtVisibility[]).map(v => (
              <button key={v} type="button" onClick={() => { setYtVisibility(v); save({ ytVisibility: v }) }} style={{
                flex: 1, fontSize: 11, padding: '9px 0', borderRadius: 8, cursor: 'pointer', fontWeight: 600,
                transition: 'all 0.15s', textTransform: 'capitalize',
                ...(ytVisibility === v
                  ? { background: 'rgba(13,148,136,0.15)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.3)' }
                  : { background: '#f8fafc', color: '#94a3b8', border: '1px solid #e2e8f0' }
                ),
              }}>{v}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Scheduled Upload Date */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Scheduled Upload Date</label>
        <input
          type="date"
          value={project.estimatedUploadDate ?? ''}
          onChange={e => save({ estimatedUploadDate: e.target.value || null })}
          onFocus={onFocus} onBlur={onBlurReset}
          style={inputSt}
        />
      </div>

      {/* Reference Links */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Reference Links</label>
        {refLinks.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
            {refLinks.map((link, i) => (
              <div key={`${link.url}-${i}`} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#f8fafc', borderRadius: 8, padding: '6px 10px',
                border: '1px solid #e2e8f0',
              }}>
                <span style={{ fontSize: 11, color: '#0d9488', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {link.label || link.url}
                </span>
                <a href={link.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 9, color: '#94a3b8', textDecoration: 'none' }}>↗</a>
                <button type="button" onClick={() => {
                  const next = refLinks.filter((_, idx) => idx !== i)
                  setRefLinks(next); save({ referenceLinks: next })
                }} style={{ fontSize: 10, color: '#cbd5e1', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
          <input value={refUrl} onChange={e => setRefUrl(e.target.value)} placeholder="URL" style={inputSt} onFocus={onFocus} onBlur={onBlurReset} />
          <input value={refLabel} onChange={e => setRefLabel(e.target.value)} placeholder="Label (optional)" style={inputSt} onFocus={onFocus} onBlur={onBlurReset} />
          <button type="button" onClick={() => {
            if (!refUrl.trim()) return
            const next = [...refLinks, { url: refUrl.trim(), label: refLabel.trim() }]
            setRefLinks(next); setRefUrl(''); setRefLabel(''); save({ referenceLinks: next })
          }} style={{
            padding: '8px 14px', borderRadius: 8, background: 'rgba(13,148,136,0.12)',
            color: '#0d9488', border: '1px solid rgba(13,148,136,0.2)', fontSize: 11,
            fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
          }}>+ Add</button>
        </div>
      </div>

      {/* Internal Notes */}
      <div style={{ marginBottom: 14 }}>
        <label style={labelSt}>Internal Notes</label>
        <textarea
          rows={4}
          value={internalNotes}
          placeholder="Private notes, reminders, to-do..."
          onChange={e => setInternalNotes(e.target.value)}
          onBlur={e => { save({ internalNotes: internalNotes.trim() || null }); onBlurReset(e) }}
          onFocus={onFocus}
          style={{ ...inputSt, resize: 'vertical' } as React.CSSProperties}
        />
      </div>
    </div>
  )
}
