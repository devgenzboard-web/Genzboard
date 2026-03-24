import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCharacters, useScenes } from '../db/hooks'
import { db } from '../db/schema'
import { createCharacter, updateCharacter, deleteCharacter } from '../db/actions'
import type { Character, CharacterRole } from '@genzboard/types'

// ── Constants ─────────────────────────────────────────────

const PALETTE_COLORS = ['#E11D48', '#d85a30', '#1d9e75', '#f0a050', '#d4537e', '#378add', '#6366f1', '#888892']
const ROLES: CharacterRole[] = ['protagonist', 'deuteragonist', 'antagonist', 'supporting', 'extra']

const ROLE_STYLES: Record<CharacterRole, string> = {
  protagonist:   'bg-gb-accent/20 text-gb-accentLight',
  deuteragonist: 'bg-gb-accentLight/15 text-gb-accentLight/80',
  antagonist:    'bg-gb-red/20 text-gb-red',
  supporting:    'bg-gb-surface text-gb-textSec border border-gb-border',
  extra:         'bg-gb-surface text-gb-textDim border border-gb-border',
}

const inputClass = 'w-full bg-gb-card border border-gb-border rounded-lg text-sm text-gb-textPri px-3 py-2.5 focus:outline-none focus:border-gb-accent focus:ring-2 focus:ring-gb-accent/10 transition-all shadow-sm placeholder:text-gb-textDim'
const labelClass = 'text-[10px] text-gb-textSec uppercase tracking-wide mb-1.5 block font-medium'

// ── CharactersPage ────────────────────────────────────────

export const CharactersPage = () => {
  const { pid: projectId, cid } = useParams<{ pid: string; cid: string }>()
  const characters = useCharacters(cid)
  const scenes = useScenes(projectId)
  const panels = useLiveQuery(
    () => projectId
      ? db.panels.where('projectId').equals(projectId).filter((p) => !p.deletedAt).toArray()
      : [],
    [projectId]
  )
  const panelChars = useLiveQuery(() => db.panelCharacters.toArray(), [])

  const [showModal, setShowModal] = useState(false)
  const [editingChar, setEditingChar] = useState<Character | null>(null)

  // B2: Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Modal form state
  const [formName, setFormName] = useState('')
  const [formNickname, setFormNickname] = useState('')
  const [formRole, setFormRole] = useState<CharacterRole>('supporting')
  const [formDesc, setFormDesc] = useState('')
  const [formColor, setFormColor] = useState('#E11D48')

  const openAdd = () => {
    setEditingChar(null)
    setFormName('')
    setFormNickname('')
    setFormRole('supporting')
    setFormDesc('')
    setFormColor('#E11D48')
    setShowModal(true)
  }

  const openEdit = (char: Character) => {
    setEditingChar(char)
    setFormName(char.name)
    setFormNickname(char.nickname ?? '')
    setFormRole(char.role)
    setFormDesc(char.description ?? '')
    setFormColor(char.colorTag)
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!formName.trim() || !cid) return
    if (editingChar) {
      await updateCharacter(editingChar.id, {
        name: formName.trim(),
        nickname: formNickname.trim() || undefined,
        role: formRole,
        description: formDesc.trim() || undefined,
        colorTag: formColor,
      })
    } else {
      await createCharacter(cid, {
        name: formName.trim(),
        nickname: formNickname.trim() || undefined,
        role: formRole,
        description: formDesc.trim() || undefined,
        colorTag: formColor,
      })
    }
    setShowModal(false)
  }

  const handleDelete = async (id: string) => {
    await deleteCharacter(id)
  }

  // Compute scene presence for a character
  const getScenePresence = (charId: string) => {
    if (!scenes || !panels || !panelChars) return []
    return scenes.map((scene) => {
      const scenePanelIds = panels.filter((p) => p.sceneId === scene.id).map((p) => p.id)
      const present = panelChars.some(
        (pc) => pc.characterId === charId && scenePanelIds.includes(pc.panelId)
      )
      return { sceneId: scene.id, present }
    })
  }

  const getSceneCount = (charId: string) => {
    return getScenePresence(charId).filter((entry) => entry.present).length
  }

  if (!projectId) return null

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-medium text-gb-textPri">Characters</h1>
        <button
          type="button"
          onClick={openAdd}
          className="text-xs bg-gb-accent/15 text-gb-accent hover:bg-gb-accent/25 px-3 py-1.5 rounded-lg transition-colors"
        >
          + Add Character
        </button>
      </div>

      {/* Empty State */}
      {characters && characters.length === 0 && (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <svg width="48" height="48" viewBox="0 0 48 48" className="opacity-20 mb-4" aria-hidden="true">
            <circle cx="24" cy="16" r="8" fill="none" stroke="#404048" strokeWidth="2" />
            <path d="M8 42c0-8.837 7.163-16 16-16s16 7.163 16 16" fill="none" stroke="#404048" strokeWidth="2" />
          </svg>
          <p className="text-gb-textSec text-sm font-medium">No characters yet</p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-3 bg-gb-accent/15 text-gb-accent hover:bg-gb-accent/25 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            Add your first character
          </button>
        </div>
      )}

      {/* Character Grid */}
      {characters && characters.length > 0 && (
        <div className="grid grid-cols-2 gap-4">
          {characters.map((char) => {
            const presence = getScenePresence(char.id)
            const sceneCount = getSceneCount(char.id)

            return (
              <div
                key={char.id}
                className="bg-gb-card border border-gb-border rounded-xl p-4 flex gap-3 hover:border-gb-borderHover transition-all"
              >
                {/* Avatar */}
                <div
                  className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center font-medium text-sm"
                  style={{ backgroundColor: char.colorTag + '22', color: char.colorTag }}
                >
                  {char.nickname ?? char.name.slice(0, 2).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gb-textPri">{char.name}</p>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full inline-block mt-0.5 mb-2 ${ROLE_STYLES[char.role]}`}>
                    {char.role}
                  </span>
                  {char.description && (
                    <p className="text-[11px] text-gb-textSec leading-relaxed line-clamp-2">{char.description}</p>
                  )}

                  {/* Bottom row */}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[10px] text-gb-textDim">In {sceneCount} scenes</span>
                    <div className="flex gap-0.5">
                      {presence.map((entry) => (
                        <div
                          key={entry.sceneId}
                          className="rounded-[1px]"
                          style={{
                            width: 4,
                            height: 6,
                            backgroundColor: entry.present ? char.colorTag : '#222228',
                          }}
                        />
                      ))}
                    </div>

                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => openEdit(char)}
                      className="ml-auto text-gb-textDim hover:text-gb-textPri transition-colors"
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      </svg>
                    </button>

                    {/* B2: Delete with inline confirmation */}
                    {confirmDeleteId === char.id ? (
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-gb-red">Delete?</span>
                        <button
                          type="button"
                          onClick={() => { handleDelete(char.id); setConfirmDeleteId(null) }}
                          className="text-[9px] text-gb-red hover:underline"
                        >Yes</button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[9px] text-gb-textDim hover:underline"
                        >No</button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(char.id)}
                        className="text-gb-textDim hover:text-gb-red transition-colors"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                          <path d="M3 4h8l-.5 8H3.5L3 4zM5.5 6v4M8.5 6v4M5 2h4M2 4h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* A3: Add/Edit Character Modal — fixed to use fixed positioning */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <button
            type="button"
            aria-label="Close character modal"
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowModal(false)}
          />
          <div className="bg-gb-card border border-gb-border rounded-xl p-6 w-[420px] shadow-2xl relative z-10">
            <h2 className="text-lg font-medium text-gb-textPri mb-4">
              {editingChar ? 'Edit Character' : 'Add Character'}
            </h2>

            {/* Color picker + avatar preview */}
            <div className="flex gap-3 mb-4 items-start">
              <div className="flex flex-wrap gap-1.5 max-w-[200px]">
                {PALETTE_COLORS.map((color) => (
                  <button
                    type="button"
                    key={color}
                    onClick={() => setFormColor(color)}
                    className="w-6 h-6 rounded-full cursor-pointer transition-all"
                    style={{
                      backgroundColor: color,
                      boxShadow: formColor === color ? '0 0 0 2px rgba(255,255,255,0.5)' : 'none',
                    }}
                  />
                ))}
              </div>
              <div
                className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center font-medium text-sm"
                style={{ backgroundColor: formColor + '22', color: formColor }}
              >
                {formNickname || formName.slice(0, 2).toUpperCase() || '??'}
              </div>
            </div>

            {/* Name + Nickname */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label htmlFor="character-name" className={labelClass}>Name</label>
                <input
                  id="character-name"
                  className={inputClass}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Character name"
                />
              </div>
              <div>
                <label htmlFor="character-nickname" className={labelClass}>Nickname</label>
                <input
                  id="character-nickname"
                  className={inputClass}
                  value={formNickname}
                  onChange={(e) => setFormNickname(e.target.value)}
                  placeholder="Short label e.g. RZ"
                />
              </div>
            </div>

            {/* Role */}
            <div className="mb-3">
              <label htmlFor="character-role" className={labelClass}>Role</label>
              <select
                id="character-role"
                className={inputClass}
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as CharacterRole)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div className="mb-4">
              <label htmlFor="character-description" className={labelClass}>Description</label>
              <textarea
                id="character-description"
                rows={3}
                className={inputClass + ' resize-none'}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Character backstory, motivation..."
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-sm text-gb-textSec hover:text-gb-textPri px-4 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!formName.trim()}
                className="bg-gb-accent text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-gb-accent/90 disabled:opacity-50 transition-colors"
              >
                {editingChar ? 'Save Changes' : 'Add Character'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
