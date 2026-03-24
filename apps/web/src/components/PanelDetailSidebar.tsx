import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { useUIStore } from '../stores/ui.store'
import { useCharacters } from '../db/hooks'
import { updatePanel, setPanelCharacters } from '../db/actions'
import {
  SHOT_TYPE_LABELS, CAMERA_MOVE_LABELS, CAMERA_ANGLE_LABELS,
} from '@genzboard/types'
import type {
  Panel, ShotType, CameraMove, CameraAngle, PanelStatus,
} from '@genzboard/types'

// ── Styles ────────────────────────────────────────────────

const fieldClass = 'w-full bg-gb-card border border-gb-border rounded-md text-[11px] text-gb-textSec px-2.5 py-1.5 focus:outline-none focus:border-gb-accent/40 transition-colors'
const labelClass = 'text-[9px] text-gb-textDim uppercase tracking-wide mb-1 block'

// ── Status config ─────────────────────────────────────────

const STATUS_OPTIONS: { key: PanelStatus; label: string; color: string }[] = [
  { key: 'empty',  label: 'Empty',  color: '#303038' },
  { key: 'draft',  label: 'Draft',  color: '#6366f1' },
  { key: 'review', label: 'Review', color: '#f0a050' },
  { key: 'final',  label: 'Final',  color: '#1d9e75' },
]

// ── Image Tab ─────────────────────────────────────────────

type ImageTab = 'upload' | 'url' | 'sketch'

function ImageSection({ panel }: { panel: Panel }) {
  const [activeTab, setActiveTab] = useState<ImageTab>(() => {
    if (panel.imageType === 'url') return 'url'
    if (panel.imageType === 'sketch') return 'sketch'
    return 'upload'
  })
  const [urlInput, setUrlInput] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // Sync tab when panel changes
  useEffect(() => {
    if (panel.imageType === 'url') setActiveTab('url')
    else if (panel.imageType === 'sketch') setActiveTab('sketch')
    else setActiveTab('upload')
  }, [panel.id, panel.imageType])

  const tabs: { key: ImageTab; label: string }[] = [
    { key: 'upload', label: 'Upload' },
    { key: 'url', label: 'URL' },
    { key: 'sketch', label: 'Sketch' },
  ]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updatePanel(panel.id, { imageUrl: reader.result as string | undefined, imageType: 'upload' })
    }
    reader.readAsDataURL(file)
  }

  const handleRemove = () => {
    updatePanel(panel.id, { imageUrl: undefined, imageType: 'none' })
  }

  const handleUrlBlur = () => {
    if (urlInput.trim()) {
      updatePanel(panel.id, { imageUrl: urlInput.trim() || undefined, imageType: 'url' })
    }
  }

  return (
    <div>
      <div className="flex gap-1 mb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`text-[9px] px-2.5 py-1 rounded border cursor-pointer transition-colors ${
              activeTab === t.key
                ? 'bg-gb-card text-gb-accentLight border-gb-accent/50'
                : 'text-gb-textHint border-gb-border hover:border-gb-borderHover'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'upload' && (
        <>
          {panel.imageUrl && panel.imageType === 'upload' ? (
            <div>
              <img src={panel.imageUrl} className="aspect-video object-cover rounded-lg w-full" alt="Panel ref" />
              <button onClick={handleRemove} className="text-[9px] text-gb-red mt-1 hover:underline">Remove</button>
            </div>
          ) : (
            <div
              onClick={() => fileRef.current?.click()}
              className="border border-dashed border-gb-border rounded-lg aspect-video flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-gb-accent/40 hover:bg-gb-card/50 transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" className="opacity-20">
                <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-gb-textDim" />
              </svg>
              <span className="text-[9px] text-gb-textHint">Drop or click to upload</span>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>
          )}
        </>
      )}

      {activeTab === 'url' && (
        <>
          {panel.imageUrl && panel.imageType === 'url' ? (
            <div>
              <img src={panel.imageUrl} className="aspect-video object-cover rounded-lg w-full" alt="Panel ref" />
              <button onClick={handleRemove} className="text-[9px] text-gb-red mt-1 hover:underline">Remove</button>
            </div>
          ) : (
            <input
              placeholder="https://image-url.com/ref.jpg"
              className={fieldClass}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onBlur={handleUrlBlur}
            />
          )}
        </>
      )}

      {activeTab === 'sketch' && (
        <button className="w-full border border-gb-border rounded-lg py-6 text-xs text-gb-textDim hover:bg-gb-card transition-colors">
          Open Sketch Editor
        </button>
      )}
    </div>
  )
}

// ── Main Sidebar ──────────────────────────────────────────

export const PanelDetailSidebar = () => {
  const selectedPanelId = useUIStore((s) => s.selectedPanelId)
  const detailSidebarOpen = useUIStore((s) => s.detailSidebarOpen)
  const { setSelectedPanel, setDetailSidebar } = useUIStore()

  const panel = useLiveQuery(
    () => (selectedPanelId ? db.panels.get(selectedPanelId) : undefined),
    [selectedPanelId]
  )

  // Get all panels in the same scene for prev/next navigation
  const scenePanels = useLiveQuery(
    () => panel
      ? db.panels
          .where('sceneId').equals(panel.sceneId)
          .filter((p) => p.deletedAt === null || p.deletedAt === undefined)
          .sortBy('panelNumber')
      : [],
    [panel?.sceneId, panel?.id]
  )

  const { cid } = useParams<{ cid: string }>()
  const characters = useCharacters(cid)

  const panelChars = useLiveQuery(
    () => (panel ? db.panelCharacters.where('panelId').equals(panel.id).toArray() : []),
    [panel?.id]
  )

  // Local field states
  const [actionDesc, setActionDesc] = useState('')
  const [dialog, setDialog] = useState('')
  const [voiceOver, setVoiceOver] = useState('')
  const [sfx, setSfx] = useState('')

  // Sync local state when panel changes
  useEffect(() => {
    if (panel) {
      setActionDesc(panel.actionDesc ?? '')
      setDialog(panel.dialog ?? '')
      setVoiceOver(panel.voiceOver ?? '')
      setSfx(panel.sfx ?? '')
    }
  }, [panel?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!panel || !detailSidebarOpen) return null

  const currentIndex = scenePanels?.findIndex((p) => p.id === panel.id) ?? -1

  const goToPrev = () => {
    if (scenePanels && currentIndex > 0) {
      setSelectedPanel(scenePanels[currentIndex - 1].id)
    }
  }

  const goToNext = () => {
    if (scenePanels && currentIndex < scenePanels.length - 1) {
      setSelectedPanel(scenePanels[currentIndex + 1].id)
    }
  }

  const handleClose = () => {
    setSelectedPanel(null)
    setDetailSidebar(false)
  }

  const activeCharIds = panelChars?.map((pc) => pc.characterId) ?? []

  const toggleCharacter = (charId: string) => {
    const newIds = activeCharIds.includes(charId)
      ? activeCharIds.filter((id) => id !== charId)
      : [...activeCharIds, charId]
    setPanelCharacters(panel.id, newIds)
  }

  return (
    <div className="w-[268px] bg-gb-surface border-l border-gb-border flex flex-col h-full flex-shrink-0">
      {/* Header */}
      <div className="h-11 border-b border-gb-border px-3 flex items-center gap-2 flex-shrink-0">
        <span className="text-xs font-medium flex-1 text-gb-textPri truncate">
          P{String(panel.panelNumber).padStart(2, '0')} · {SHOT_TYPE_LABELS[panel.shotType]}
        </span>
        <button
          onClick={goToPrev}
          disabled={currentIndex <= 0}
          className="w-6 h-6 rounded border border-gb-border text-[10px] text-gb-textDim hover:bg-gb-card disabled:opacity-30 transition-colors flex items-center justify-center"
        >
          ◀
        </button>
        <button
          onClick={goToNext}
          disabled={!scenePanels || currentIndex >= scenePanels.length - 1}
          className="w-6 h-6 rounded border border-gb-border text-[10px] text-gb-textDim hover:bg-gb-card disabled:opacity-30 transition-colors flex items-center justify-center"
        >
          ▶
        </button>
        <button
          onClick={handleClose}
          className="w-6 h-6 rounded border border-gb-border text-[10px] text-gb-textDim hover:bg-gb-card transition-colors flex items-center justify-center"
        >
          ✕
        </button>
      </div>

      {/* Scroll area */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {/* Image section */}
        <ImageSection panel={panel} />

        {/* Shot Type + Camera Move */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelClass}>Shot Type</label>
            <select
              className={fieldClass}
              value={panel.shotType}
              onChange={(e) => updatePanel(panel.id, { shotType: e.target.value as ShotType })}
            >
              {Object.entries(SHOT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Camera Move</label>
            <select
              className={fieldClass}
              value={panel.cameraMove}
              onChange={(e) => updatePanel(panel.id, { cameraMove: e.target.value as CameraMove })}
            >
              {Object.entries(CAMERA_MOVE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Camera Angle */}
        <div>
          <label className={labelClass}>Camera Angle</label>
          <select
            className={fieldClass}
            value={panel.cameraAngle}
            onChange={(e) => updatePanel(panel.id, { cameraAngle: e.target.value as CameraAngle })}
          >
            {Object.entries(CAMERA_ANGLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        {/* Action Description */}
        <div>
          <label className={labelClass}>Action</label>
          <textarea
            rows={2}
            className={fieldClass + ' resize-none'}
            value={actionDesc}
            onChange={(e) => setActionDesc(e.target.value)}
            onBlur={() => updatePanel(panel.id, { actionDesc: actionDesc || undefined })}
          />
        </div>

        {/* Dialog */}
        <div>
          <label className={labelClass}>Dialog</label>
          <textarea
            rows={2}
            className={fieldClass + ' resize-none'}
            value={dialog}
            onChange={(e) => setDialog(e.target.value)}
            onBlur={() => updatePanel(panel.id, { dialog: dialog || undefined })}
          />
        </div>

        {/* Voice Over */}
        <div>
          <label className={labelClass}>Voice Over</label>
          <textarea
            rows={2}
            className={fieldClass + ' resize-none'}
            value={voiceOver}
            onChange={(e) => setVoiceOver(e.target.value)}
            onBlur={() => updatePanel(panel.id, { voiceOver: voiceOver || undefined })}
          />
        </div>

        {/* SFX / Music */}
        <div>
          <label className={labelClass}>SFX / Music Notes</label>
          <input
            className={fieldClass}
            placeholder="e.g. ambient wind, tense strings..."
            value={sfx}
            onChange={(e) => setSfx(e.target.value)}
            onBlur={() => updatePanel(panel.id, { sfx: sfx || undefined })}
          />
        </div>

        {/* Characters */}
        <div>
          <label className={labelClass}>Characters</label>
          <div className="flex flex-wrap gap-1.5">
            {characters?.map((char) => {
              const isActive = activeCharIds.includes(char.id)
              return (
                <button
                  key={char.id}
                  onClick={() => toggleCharacter(char.id)}
                  className="text-[10px] px-2 py-1 rounded-full cursor-pointer transition-all border"
                  style={{
                    opacity: isActive ? 1 : 0.4,
                    borderColor: isActive ? char.colorTag : 'transparent',
                    backgroundColor: isActive ? char.colorTag + '22' : undefined,
                    color: isActive ? char.colorTag : undefined,
                  }}
                >
                  {char.nickname ?? char.name}
                </button>
              )
            })}
          </div>
        </div>

        {/* Duration */}
        <div>
          <label className={labelClass}>Duration</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="60"
              className={fieldClass + ' w-14 text-center'}
              value={panel.durationSec}
              onChange={(e) => {
                const v = parseFloat(e.target.value)
                if (!isNaN(v) && v >= 0.5 && v <= 60) updatePanel(panel.id, { durationSec: v })
              }}
            />
            <span className="text-[10px] text-gb-textDim">seconds</span>
            <span className="text-[10px] text-gb-accentLight ml-auto">= {panel.durationSec}s</span>
          </div>
        </div>

        {/* Status pills */}
        <div>
          <label className={labelClass}>Status</label>
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_OPTIONS.map((opt) => {
              const isActive = panel.status === opt.key
              return (
                <button
                  key={opt.key}
                  onClick={() => updatePanel(panel.id, { status: opt.key })}
                  className="text-[10px] px-2.5 py-1 rounded-full cursor-pointer transition-all border"
                  style={{
                    opacity: isActive ? 1 : 0.4,
                    borderColor: isActive ? opt.color : 'transparent',
                    backgroundColor: isActive ? opt.color + '26' : undefined,
                    color: isActive ? opt.color : undefined,
                  }}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
