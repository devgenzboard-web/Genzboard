import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useWorldAssets } from '../db/hooks'
import { createWorldAsset, updateWorldAsset, deleteWorldAsset } from '../db/actions'
import type { WorldAsset, WorldAssetType } from '@genzboard/types'

const TYPES: WorldAssetType[] = ['setting', 'prop', 'mood_ref', 'color_ref', 'sound_ref']

const TYPE_LABELS: Record<string, string> = {
  all: 'All', setting: 'Setting', prop: 'Prop', mood_ref: 'Mood Ref', color_ref: 'Color Ref', sound_ref: 'Sound Ref',
}

const TYPE_STYLES: Record<WorldAssetType, { bg: string; color: string; gradient: string }> = {
  setting:   { bg: 'rgba(59,130,246,0.2)',   color: '#93c5fd',  gradient: 'linear-gradient(135deg, #1e3a5f, #0f1f3d)' },
  prop:      { bg: 'rgba(139,92,246,0.2)',   color: '#c4b5fd',  gradient: 'linear-gradient(135deg, #2d1f5e, #1a1040)' },
  mood_ref:  { bg: 'rgba(245,158,11,0.2)',   color: '#fcd34d',  gradient: 'linear-gradient(135deg, #3d2a0a, #1f1505)' },
  color_ref: { bg: 'rgba(74,222,128,0.2)',   color: '#86efac',  gradient: 'linear-gradient(135deg, #0a3d2a, #051f15)' },
  sound_ref: { bg: 'rgba(236,72,153,0.2)',   color: '#f9a8d4',  gradient: 'linear-gradient(135deg, #3d0a2a, #1f0515)' },
}

export const ChannelWorldPage = () => {
  const { cid } = useParams<{ cid: string }>()
  const assets = useWorldAssets(cid)

  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [editingAsset, setEditingAsset] = useState<WorldAsset | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const [formType, setFormType] = useState<WorldAssetType>('setting')
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formImageUrl, setFormImageUrl] = useState('')
  const [formTags, setFormTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')

  const filtered = activeFilter === 'all' ? assets : assets?.filter(a => a.type === activeFilter)

  const openAdd = () => {
    setEditingAsset(null)
    setFormType('setting'); setFormTitle(''); setFormDesc(''); setFormImageUrl('')
    setFormTags([]); setTagInput('')
    setShowModal(true)
  }

  const openEdit = (asset: WorldAsset) => {
    setEditingAsset(asset)
    setFormType(asset.type); setFormTitle(asset.title)
    setFormDesc(asset.description ?? ''); setFormImageUrl(asset.imageUrl ?? '')
    setFormTags([...asset.tags]); setTagInput('')
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!formTitle.trim() || !cid) return
    if (editingAsset) {
      await updateWorldAsset(editingAsset.id, {
        type: formType, title: formTitle.trim(),
        description: formDesc.trim() || undefined,
        imageUrl: formImageUrl.trim() || undefined, tags: formTags,
      })
    } else {
      await createWorldAsset(cid, {
        type: formType, title: formTitle.trim(),
        description: formDesc.trim() || undefined,
        imageUrl: formImageUrl.trim() || undefined, tags: formTags,
      })
    }
    setShowModal(false)
  }

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      setFormTags(prev => [...prev, tagInput.trim()])
      setTagInput('')
    }
  }

  const labelSt: React.CSSProperties = { fontSize: 10, color: '#64748b', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 6, fontWeight: 600 }
  const inputSt: React.CSSProperties = {
    width: '100%', background: '#ffffff', border: '1px solid #e2e8f0',
    borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#1e293b',
    outline: 'none', fontFamily: 'Inter', boxSizing: 'border-box',
  }

  return (
    <div style={{ padding: 28 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: 0 }}>World Assets</h2>
          <span style={{ fontSize: 11, background: 'rgba(13,148,136,0.12)', color: '#0d9488', padding: '3px 10px', borderRadius: 20, fontWeight: 600 }}>
            {assets?.length ?? 0}
          </span>
        </div>
        <button type="button" onClick={openAdd} style={{
          background: 'rgba(13,148,136,0.12)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.2)',
          padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
        }}>+ Add Asset</button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {['all', ...TYPES].map(t => (
          <button key={t} type="button" onClick={() => setActiveFilter(t)} style={{
            fontSize: 11, padding: '6px 14px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s',
            border: activeFilter === t ? '1px solid rgba(13,148,136,0.4)' : '1px solid rgba(255,255,255,0.07)',
            background: activeFilter === t ? 'rgba(13,148,136,0.12)' : 'transparent',
            color: activeFilter === t ? '#0d9488' : 'rgba(255,255,255,0.45)',
            fontWeight: activeFilter === t ? 600 : 400,
          }}>{TYPE_LABELS[t]}</button>
        ))}
      </div>

      {/* Empty state */}
      {filtered && filtered.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', textAlign: 'center' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" style={{ opacity: 0.15, marginBottom: 12 }} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>No {activeFilter === 'all' ? '' : TYPE_LABELS[activeFilter].toLowerCase() + ' '}assets yet</p>
          <button type="button" onClick={openAdd} style={{
            marginTop: 12, background: 'rgba(13,148,136,0.12)', color: '#0d9488',
            border: '1px solid rgba(13,148,136,0.2)', padding: '8px 16px', borderRadius: 8,
            fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>Add first asset</button>
        </div>
      )}

      {/* Asset Grid */}
      {filtered && filtered.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {filtered.map(asset => {
            const ts = TYPE_STYLES[asset.type]
            return (
              <div key={asset.id} style={{
                background: '#ffffff', borderRadius: 14, overflow: 'hidden',
                border: '1px solid #e2e8f0', transition: 'all 0.2s',
              }}>
                {/* Image area */}
                <div style={{ aspectRatio: '16/9', position: 'relative', overflow: 'hidden' }}>
                  {asset.imageUrl ? (
                    <img src={asset.imageUrl} alt={asset.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: ts.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ts.color} strokeWidth="1.5" style={{ opacity: 0.3 }}>
                        <circle cx="12" cy="12" r="10" />
                      </svg>
                    </div>
                  )}
                  {/* Type badge */}
                  <span style={{
                    position: 'absolute', top: 8, left: 8, fontSize: 9, fontWeight: 600,
                    padding: '3px 10px', borderRadius: 6, background: ts.bg, color: ts.color,
                    textTransform: 'uppercase', letterSpacing: '0.04em',
                  }}>{TYPE_LABELS[asset.type]}</span>
                </div>

                {/* Body */}
                <div style={{ padding: '12px 14px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', margin: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{asset.title}</p>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0, marginLeft: 8 }}>
                      {confirmDeleteId === asset.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ fontSize: 9, color: '#ef4444' }}>Delete?</span>
                          <button type="button" onClick={async () => { await deleteWorldAsset(asset.id); setConfirmDeleteId(null) }} style={{ fontSize: 9, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Yes</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} style={{ fontSize: 9, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>No</button>
                        </div>
                      ) : (
                        <>
                          <button type="button" onClick={() => openEdit(asset)} style={{ fontSize: 12, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>✏️</button>
                          <button type="button" onClick={() => setConfirmDeleteId(asset.id)} style={{ fontSize: 12, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>🗑</button>
                        </>
                      )}
                    </div>
                  </div>
                  {asset.description && (
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 6px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {asset.description}
                    </p>
                  )}
                  {asset.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {asset.tags.map(tag => (
                        <span key={`${asset.id}-${tag}`} style={{ fontSize: 9, background: '#f1f5f9', color: '#94a3b8', padding: '2px 8px', borderRadius: 4 }}>{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div onClick={() => setShowModal(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} />
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 24, width: 420, position: 'relative', zIndex: 10, boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: '0 0 20px' }}>
              {editingAsset ? 'Edit Asset' : 'Add Asset'}
            </h3>

            <div style={{ marginBottom: 12 }}><label style={labelSt}>Type *</label>
              <select value={formType} onChange={e => setFormType(e.target.value as WorldAssetType)} style={{ ...inputSt, cursor: 'pointer' }}>
                {TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 12 }}><label style={labelSt}>Title *</label>
              <input value={formTitle} onChange={e => setFormTitle(e.target.value)} style={inputSt} placeholder="Asset title" />
            </div>

            <div style={{ marginBottom: 12 }}><label style={labelSt}>Description</label>
              <textarea rows={2} value={formDesc} onChange={e => setFormDesc(e.target.value)} style={{ ...inputSt, resize: 'none' as const }} placeholder="Brief description..." />
            </div>

            <div style={{ marginBottom: 12 }}><label style={labelSt}>Image URL</label>
              <input value={formImageUrl} onChange={e => setFormImageUrl(e.target.value)} style={inputSt} placeholder="https://..." />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelSt}>Tags</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                {formTags.map((tag, i) => (
                  <span key={tag} style={{ fontSize: 10, background: '#f1f5f9', color: 'rgba(255,255,255,0.55)', padding: '3px 10px', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 4 }}>
                    {tag}
                    <button type="button" onClick={() => setFormTags(prev => prev.filter((_, idx) => idx !== i))} style={{ fontSize: 8, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
                  </span>
                ))}
              </div>
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown} style={inputSt} placeholder="Type tag + Enter" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 12, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleSave} disabled={!formTitle.trim()} style={{
                padding: '8px 20px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: '#0d9488', color: 'white', border: 'none', opacity: !formTitle.trim() ? 0.5 : 1,
              }}>{editingAsset ? 'Save Changes' : 'Add Asset'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
