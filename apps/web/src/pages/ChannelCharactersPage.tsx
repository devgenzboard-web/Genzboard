import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCharacters } from '../db/hooks'
import { createCharacter, updateCharacter, deleteCharacter } from '../db/actions'
import type { Character, CharacterRole } from '@genzboard/types'

const PALETTE_COLORS = ['#0d9488', '#d85a30', '#1d9e75', '#f0a050', '#d4537e', '#378add', '#6366f1', '#888892']
const ROLES: CharacterRole[] = ['protagonist', 'deuteragonist', 'antagonist', 'supporting', 'extra']

const ROLE_COLORS: Record<CharacterRole, { bg: string; color: string }> = {
  protagonist:   { bg: 'rgba(13,148,136,0.2)',   color: '#0f766e' },
  deuteragonist: { bg: 'rgba(59,130,246,0.2)',  color: '#93c5fd' },
  antagonist:    { bg: 'rgba(239,68,68,0.2)',   color: '#fca5a5' },
  supporting:    { bg: 'rgba(245,158,11,0.2)',  color: '#fcd34d' },
  extra:         { bg: 'rgba(255,255,255,0.08)', color: '#94a3b8' },
}

export const ChannelCharactersPage = () => {
  const { cid } = useParams<{ cid: string }>()
  const characters = useCharacters(cid)

  const [showModal, setShowModal] = useState(false)
  const [editingChar, setEditingChar] = useState<Character | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const [formName, setFormName] = useState('')
  const [formNickname, setFormNickname] = useState('')
  const [formRole, setFormRole] = useState<CharacterRole>('supporting')
  const [formDesc, setFormDesc] = useState('')
  const [formColor, setFormColor] = useState('#0d9488')
  const [formImageUrl, setFormImageUrl] = useState('')

  const openAdd = () => {
    setEditingChar(null)
    setFormName(''); setFormNickname(''); setFormRole('supporting')
    setFormDesc(''); setFormColor('#0d9488'); setFormImageUrl('')
    setShowModal(true)
  }

  const openEdit = (char: Character) => {
    setEditingChar(char)
    setFormName(char.name); setFormNickname(char.nickname ?? '')
    setFormRole(char.role); setFormDesc(char.description ?? '')
    setFormColor(char.colorTag); setFormImageUrl(char.imageUrl ?? '')
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!formName.trim() || !cid) return
    if (editingChar) {
      await updateCharacter(editingChar.id, {
        name: formName.trim(), nickname: formNickname.trim() || undefined,
        role: formRole, description: formDesc.trim() || undefined,
        colorTag: formColor, imageUrl: formImageUrl.trim() || undefined,
      })
    } else {
      await createCharacter(cid, {
        name: formName.trim(), nickname: formNickname.trim() || undefined,
        role: formRole, description: formDesc.trim() || undefined,
        colorTag: formColor, imageUrl: formImageUrl.trim() || undefined,
      })
    }
    setShowModal(false)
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: 0 }}>Characters</h2>
          <span style={{ fontSize: 11, background: 'rgba(13,148,136,0.12)', color: '#0d9488', padding: '3px 10px', borderRadius: 20, fontWeight: 600 }}>
            {characters?.length ?? 0}
          </span>
        </div>
        <button
          type="button"
          onClick={openAdd}
          style={{
            background: 'rgba(13,148,136,0.12)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.2)',
            padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}
        >
          + Add Character
        </button>
      </div>

      {/* Empty state */}
      {characters && characters.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', textAlign: 'center' }}>
          <svg width="48" height="48" viewBox="0 0 48 48" style={{ opacity: 0.15, marginBottom: 12 }}>
            <circle cx="24" cy="16" r="8" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
            <path d="M8 42c0-8.837 7.163-16 16-16s16 7.163 16 16" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
          </svg>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>No characters yet</p>
          <button type="button" onClick={openAdd} style={{
            marginTop: 12, background: 'rgba(13,148,136,0.12)', color: '#0d9488',
            border: '1px solid rgba(13,148,136,0.2)', padding: '8px 16px', borderRadius: 8,
            fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>Add first character</button>
        </div>
      )}

      {/* Character Grid */}
      {characters && characters.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
          {characters.map(char => {
            const roleSt = ROLE_COLORS[char.role]
            return (
              <div key={char.id} style={{
                background: '#ffffff', borderRadius: 14, overflow: 'hidden',
                border: '1px solid #e2e8f0', transition: 'all 0.2s',
              }}>
                {/* Gradient blob area */}
                <div style={{
                  height: 90, position: 'relative', overflow: 'hidden',
                  background: `linear-gradient(135deg, ${char.colorTag}44, ${char.colorTag}11)`,
                }}>
                  <div style={{ position: 'absolute', width: 60, height: 60, borderRadius: '50%', top: -10, right: -10, background: `${char.colorTag}22` }} />
                  <div style={{ position: 'absolute', width: 40, height: 40, borderRadius: '50%', bottom: -5, left: 20, background: `${char.colorTag}15` }} />
                  <div style={{ position: 'absolute', width: 30, height: 30, borderRadius: '50%', top: 20, left: -5, background: `${char.colorTag}18` }} />
                </div>

                {/* Avatar */}
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: -34 }}>
                  <div style={{
                    width: 68, height: 68, borderRadius: '50%', overflow: 'hidden',
                    background: char.imageUrl ? 'transparent' : char.colorTag,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '3px solid rgba(255,255,255,0.9)', position: 'relative', zIndex: 2,
                  }}>
                    {char.imageUrl ? (
                      <img src={char.imageUrl} alt={char.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: 22, fontWeight: 800, color: 'white' }}>
                        {(char.nickname ?? char.name.slice(0, 2)).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div style={{ padding: '8px 14px 14px', textAlign: 'center' }}>
                  <p style={{ fontSize: 15, fontWeight: 800, color: '#1e293b', margin: 0, letterSpacing: '-0.02em' }}>{char.name}</p>
                  <span style={{
                    display: 'inline-block', marginTop: 4, fontSize: 9, fontWeight: 600,
                    padding: '3px 10px', borderRadius: 20,
                    background: roleSt.bg, color: roleSt.color, textTransform: 'capitalize',
                  }}>
                    {char.role}
                  </span>
                  {char.description && (
                    <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 8, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {char.description}
                    </p>
                  )}

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                    {confirmDeleteId === char.id ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 10, color: '#ef4444' }}>Delete?</span>
                        <button type="button" onClick={async () => { await deleteCharacter(char.id); setConfirmDeleteId(null) }} style={{ fontSize: 10, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Yes</button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)} style={{ fontSize: 10, color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>No</button>
                      </div>
                    ) : (
                      <>
                        <button type="button" onClick={() => openEdit(char)} style={{
                          fontSize: 10, color: '#94a3b8', background: '#f1f5f9',
                          border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', transition: 'color 0.15s',
                        }}>✏️ Edit</button>
                        <button type="button" onClick={() => setConfirmDeleteId(char.id)} style={{
                          fontSize: 10, color: '#94a3b8', background: '#f1f5f9',
                          border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', transition: 'color 0.15s',
                        }}>🗑 Delete</button>
                      </>
                    )}
                  </div>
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
              {editingChar ? 'Edit Character' : 'Add Character'}
            </h3>

            {/* Color picker + avatar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'start' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: 200 }}>
                {PALETTE_COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setFormColor(c)} style={{
                    width: 24, height: 24, borderRadius: '50%', border: 'none', cursor: 'pointer', background: c,
                    boxShadow: formColor === c ? '0 0 0 2px rgba(255,255,255,0.5)' : 'none',
                  }} />
                ))}
              </div>
              <div style={{
                width: 48, height: 48, borderRadius: 12, background: `${formColor}22`, color: formColor,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, flexShrink: 0,
              }}>
                {formNickname || formName.slice(0, 2).toUpperCase() || '??'}
              </div>
            </div>

            {/* Name + Nickname */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div><label style={labelSt}>Name *</label><input value={formName} onChange={e => setFormName(e.target.value)} style={inputSt} placeholder="Character name" /></div>
              <div><label style={labelSt}>Nickname</label><input value={formNickname} onChange={e => setFormNickname(e.target.value)} style={inputSt} placeholder="Short label" /></div>
            </div>

            {/* Role */}
            <div style={{ marginBottom: 12 }}>
              <label style={labelSt}>Role</label>
              <select value={formRole} onChange={e => setFormRole(e.target.value as CharacterRole)} style={{ ...inputSt, cursor: 'pointer' }}>
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>

            {/* Image URL */}
            <div style={{ marginBottom: 12 }}>
              <label style={labelSt}>Image URL (optional)</label>
              <input value={formImageUrl} onChange={e => setFormImageUrl(e.target.value)} style={inputSt} placeholder="https://..." />
            </div>

            {/* Description */}
            <div style={{ marginBottom: 16 }}>
              <label style={labelSt}>Description</label>
              <textarea rows={3} value={formDesc} onChange={e => setFormDesc(e.target.value)} style={{ ...inputSt, resize: 'none' as const }} placeholder="Backstory, motivation..." />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ padding: '8px 16px', borderRadius: 8, fontSize: 12, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleSave} disabled={!formName.trim()} style={{
                padding: '8px 20px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                background: '#0d9488', color: 'white', border: 'none', opacity: !formName.trim() ? 0.5 : 1,
              }}>{editingChar ? 'Save Changes' : 'Add Character'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
