import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useWorldAssets } from '../db/hooks'
import { createWorldAsset, updateWorldAsset, deleteWorldAsset } from '../db/actions'
import type { WorldAsset, WorldAssetType } from '@genzboard/types'

// ── Constants ─────────────────────────────────────────────

const TYPES: WorldAssetType[] = ['setting', 'prop', 'mood_ref', 'color_ref', 'sound_ref']
const TYPE_LABELS: Record<string, string> = {
  all: 'All', setting: 'Setting', prop: 'Prop', mood_ref: 'Mood', color_ref: 'Color', sound_ref: 'Sound',
}
const TYPE_COLORS: Record<WorldAssetType, string> = {
  setting: '#E11D48', prop: '#f0a050', mood_ref: '#d85a30', color_ref: '#1d9e75', sound_ref: '#6366f1',
}

const inputClass = 'w-full bg-gb-card border border-gb-border rounded-lg text-sm text-gb-textPri px-3 py-2.5 focus:outline-none focus:border-gb-accent focus:ring-2 focus:ring-gb-accent/10 transition-all shadow-sm placeholder:text-gb-textDim'
const labelClass = 'text-[10px] text-gb-textSec uppercase tracking-wide mb-1.5 block font-medium'

// ── Type Icons ────────────────────────────────────────────

function TypeIcon({ type }: { type: WorldAssetType }) {
  const svgClass = 'opacity-25'
  switch (type) {
    case 'setting':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className={svgClass} aria-hidden="true">
      <rect x="3" y="14" width="6" height="12" rx="1" fill="#E11D48" />
          <rect x="11" y="8" width="6" height="18" rx="1" fill="#4a44b3" />
      <rect x="19" y="11" width="6" height="15" rx="1" fill="#E11D48" />
        </svg>
      )
    case 'prop':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className={svgClass} aria-hidden="true">
          <rect x="6" y="6" width="16" height="16" rx="2" fill="none" stroke="#f0a050" strokeWidth="1.5" />
          <line x1="10" y1="11" x2="18" y2="11" stroke="#f0a050" strokeWidth="1" />
          <line x1="10" y1="14" x2="16" y2="14" stroke="#f0a050" strokeWidth="1" />
        </svg>
      )
    case 'mood_ref':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className={svgClass} aria-hidden="true">
          <path d="M4 18 Q10 10 14 16 Q18 22 24 14" fill="none" stroke="#d85a30" strokeWidth="1.5" />
          <path d="M4 22 Q10 14 14 20 Q18 26 24 18" fill="none" stroke="#d85a30" strokeWidth="1" opacity="0.5" />
        </svg>
      )
    case 'color_ref':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className={svgClass} aria-hidden="true">
      <circle cx="10" cy="11" r="4" fill="#E11D48" />
          <circle cx="18" cy="11" r="4" fill="#d85a30" />
          <circle cx="10" cy="19" r="4" fill="#1d9e75" />
          <circle cx="18" cy="19" r="4" fill="#f0a050" />
        </svg>
      )
    case 'sound_ref':
      return (
        <svg width="28" height="28" viewBox="0 0 28 28" className={svgClass} aria-hidden="true">
      <rect x="6" y="14" width="2" height="6" rx="1" fill="#6366f1" />
      <rect x="10" y="10" width="2" height="10" rx="1" fill="#6366f1" />
      <rect x="14" y="8" width="2" height="14" rx="1" fill="#6366f1" />
      <rect x="18" y="12" width="2" height="8" rx="1" fill="#6366f1" />
      <rect x="22" y="14" width="2" height="6" rx="1" fill="#6366f1" />
        </svg>
      )
  }
}

// ── WorldAssetsPage ───────────────────────────────────────

export const WorldAssetsPage = () => {
  const { pid: projectId, cid } = useParams<{ pid: string; cid: string }>()
  const assets = useWorldAssets(cid)

  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [editingAsset, setEditingAsset] = useState<WorldAsset | null>(null)

  // B4: Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Modal form state
  const [formType, setFormType] = useState<WorldAssetType>('setting')
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formImageUrl, setFormImageUrl] = useState('')
  const [formTags, setFormTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')

  const filtered = activeFilter === 'all'
    ? assets
    : assets?.filter((a) => a.type === activeFilter)

  const openAdd = () => {
    setEditingAsset(null)
    setFormType('setting')
    setFormTitle('')
    setFormDesc('')
    setFormImageUrl('')
    setFormTags([])
    setTagInput('')
    setShowModal(true)
  }

  const openEdit = (asset: WorldAsset) => {
    setEditingAsset(asset)
    setFormType(asset.type)
    setFormTitle(asset.title)
    setFormDesc(asset.description ?? '')
    setFormImageUrl(asset.imageUrl ?? '')
    setFormTags([...asset.tags])
    setTagInput('')
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!formTitle.trim() || !cid) return
    if (editingAsset) {
      await updateWorldAsset(editingAsset.id, {
        type: formType,
        title: formTitle.trim(),
        description: formDesc.trim() || undefined,
        imageUrl: formImageUrl.trim() || undefined,
        tags: formTags,
      })
    } else {
      await createWorldAsset(cid, {
        type: formType,
        title: formTitle.trim(),
        description: formDesc.trim() || undefined,
        imageUrl: formImageUrl.trim() || undefined,
        tags: formTags,
      })
    }
    setShowModal(false)
  }

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      setFormTags((prev) => [...prev, tagInput.trim()])
      setTagInput('')
    }
  }

  if (!projectId) return null

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-medium text-gb-textPri">World Assets</h1>
        <button
          type="button"
          onClick={openAdd}
          className="text-xs bg-gb-accent/15 text-gb-accent hover:bg-gb-accent/25 px-3 py-1.5 rounded-lg transition-colors"
        >
          + Add Asset
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5">
        {['all', ...TYPES].map((t) => (
          <button
            type="button"
            key={t}
            onClick={() => setActiveFilter(t)}
            className={`text-xs px-3 py-1.5 rounded-md transition-all cursor-pointer border ${
              activeFilter === t
                ? 'bg-gb-accent/15 text-gb-accentLight border-gb-accent/40'
                : 'bg-gb-card text-gb-textDim border-gb-border hover:border-gb-borderHover'
            }`}
          >
            {TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filtered && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-gb-textSec text-sm font-medium">No assets yet</p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-3 bg-gb-accent/15 text-gb-accent hover:bg-gb-accent/25 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            Add your first asset
          </button>
        </div>
      )}

      {/* Asset Grid */}
      {filtered && filtered.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {filtered.map((asset) => {
            const typeColor = TYPE_COLORS[asset.type]
            return (
              <div
                key={asset.id}
                className="bg-gb-card border border-gb-border rounded-xl overflow-hidden hover:border-gb-borderHover transition-all cursor-pointer"
              >
                {/* Image area */}
                <div className="h-20 bg-gb-surface flex items-center justify-center relative">
                  {asset.imageUrl ? (
                    <img src={asset.imageUrl} className="w-full h-full object-cover" alt={asset.title} />
                  ) : (
                    <TypeIcon type={asset.type} />
                  )}
                  <span
                    className="absolute top-1.5 right-1.5 text-[8px] uppercase tracking-wide px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: typeColor + '22', color: typeColor }}
                  >
                    {TYPE_LABELS[asset.type]}
                  </span>
                </div>

                {/* Body */}
                <div className="p-3">
                  <p className="text-xs font-medium text-gb-textPri">{asset.title}</p>
                  {asset.description && (
                    <p className="text-[10px] text-gb-textSec mt-0.5 line-clamp-2">{asset.description}</p>
                  )}
                  {asset.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {asset.tags.map((tag) => (
                        <span key={`${asset.id}-${tag}`} className="text-[8px] bg-gb-surface text-gb-textDim px-1.5 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-2">
                    <button
                      type="button"
                      onClick={() => openEdit(asset)}
                      className="text-gb-textDim hover:text-gb-textPri transition-colors"
                    >
                      <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      </svg>
                    </button>
                    {/* B4: Delete with inline confirmation */}
                    {confirmDeleteId === asset.id ? (
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-gb-red">Delete?</span>
                        <button
                          type="button"
                          onClick={() => { deleteWorldAsset(asset.id); setConfirmDeleteId(null) }}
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
                        onClick={() => setConfirmDeleteId(asset.id)}
                        className="text-gb-textDim hover:text-gb-red transition-colors"
                      >
                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                          <path d="M3 4h8l-.5 8H3.5L3 4zM5.5 6v4M8.5 6v4M5 2h4M2 4h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {/* Add Asset card */}
          <button
            type="button"
            onClick={openAdd}
            className="border-[0.5px] border-dashed border-gb-border rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all bg-gb-bg hover:border-gb-accent/50 hover:bg-gb-card min-h-[180px]"
          >
            <span className="text-xl text-gb-textHint">+</span>
            <span className="text-[10px] text-gb-textDim">Add Asset</span>
          </button>
        </div>
      )}

      {/* A3: Add/Edit Asset Modal — fixed to use fixed positioning */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <button
            type="button"
            aria-label="Close world asset modal"
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowModal(false)}
          />
          <div className="bg-gb-card border border-gb-border rounded-xl p-6 w-[400px] shadow-2xl relative z-10">
            <h2 className="text-lg font-medium text-gb-textPri mb-4">
              {editingAsset ? 'Edit Asset' : 'Add Asset'}
            </h2>

            {/* Type */}
            <div className="mb-3">
              <label htmlFor="world-type" className={labelClass}>Type</label>
              <select
                id="world-type"
                className={inputClass}
                value={formType}
                onChange={(e) => setFormType(e.target.value as WorldAssetType)}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>

            {/* Title */}
            <div className="mb-3">
              <label htmlFor="world-title" className={labelClass}>Title</label>
              <input
                id="world-title"
                className={inputClass}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Asset title"
              />
            </div>

            {/* Description */}
            <div className="mb-3">
              <label htmlFor="world-description" className={labelClass}>Description</label>
              <textarea
                id="world-description"
                rows={2}
                className={inputClass + ' resize-none'}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Brief description..."
              />
            </div>

            {/* Image URL */}
            <div className="mb-3">
              <label htmlFor="world-image-url" className={labelClass}>Image URL</label>
              <input
                id="world-image-url"
                className={inputClass}
                value={formImageUrl}
                onChange={(e) => setFormImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            {/* Tags */}
            <div className="mb-4">
              <label htmlFor="world-tags" className={labelClass}>Tags</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {formTags.map((tag, i) => (
                  <span key={tag} className="text-[10px] bg-gb-surface text-gb-textSec px-2 py-0.5 rounded-full flex items-center gap-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => setFormTags((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-gb-textDim hover:text-gb-red text-[8px]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <input
                id="world-tags"
                className={inputClass}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type tag + Enter"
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
                disabled={!formTitle.trim()}
                className="bg-gb-accent text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-gb-accent/90 disabled:opacity-50 transition-colors"
              >
                {editingAsset ? 'Save Changes' : 'Add Asset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
