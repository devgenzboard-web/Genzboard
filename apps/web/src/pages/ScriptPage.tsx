import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { nanoid } from 'nanoid'
import { useScenes, useCharacters } from '../db/hooks'
import { db } from '../db/schema'
import { formatDuration } from '../lib/formatDuration'
import { SHOT_TYPE_LABELS, CAMERA_MOVE_LABELS } from '@genzboard/types'
import type { ScriptMode } from '@genzboard/types'

// ── ScriptPage ────────────────────────────────────────────

export const ScriptPage = () => {
  const { pid: projectId, cid } = useParams<{ pid: string; cid: string }>()
  const scenes = useScenes(projectId)
  const allPanels = useLiveQuery(
    () => projectId
      ? db.panels.where('projectId').equals(projectId).filter((p) => !p.deletedAt).sortBy('panelNumber')
      : [],
    [projectId]
  )
  const script = useLiveQuery(
    () => projectId
      ? db.scripts.where('projectId').equals(projectId).first()
      : undefined,
    [projectId]
  )
  const _characters = useCharacters(cid)
  void _characters // reserved for future character annotations

  // A4: Use Dexie as source of truth, no local mode state
  const currentMode = script?.mode ?? 'compiled'

  // B3: Copy to clipboard state
  const [copied, setCopied] = useState(false)

  const setScriptMode = async (newMode: ScriptMode) => {
    if (!projectId) return
    const existing = await db.scripts.where('projectId').equals(projectId).first()
    if (existing) {
      await db.scripts.update(existing.id, { mode: newMode, updatedAt: new Date().toISOString() })
    } else {
      await db.scripts.add({
        id: nanoid(),
        projectId,
        mode: newMode,
        content: null,
        updatedAt: new Date().toISOString(),
      })
    }
  }

  const handleManualEdit = (content: string) => {
    if (!projectId) return
    db.scripts.where('projectId').equals(projectId).first().then((existing) => {
      if (existing) {
        db.scripts.update(existing.id, { content, updatedAt: new Date().toISOString() })
      } else {
        db.scripts.add({
          id: nanoid(),
          projectId,
          mode: 'manual',
          content,
          updatedAt: new Date().toISOString(),
        })
      }
    })
  }

  // B3: Copy script to clipboard
  const handleCopyScript = () => {
    if (!scenes || !allPanels) return
    const lines: string[] = []
    scenes.forEach((scene) => {
      const sp = allPanels.filter((p) => p.sceneId === scene.id)
      if (sp.length === 0) return
      lines.push(`\nSCENE ${String(scene.sceneNumber).padStart(2, '0')} — ${scene.title.toUpperCase()}\n`)
      sp.forEach((p) => {
        if (p.actionDesc) lines.push(p.actionDesc)
        if (p.dialog) lines.push(`"${p.dialog}"`)
        if (p.voiceOver) lines.push(`VO: ${p.voiceOver}`)
        if (p.sfx) lines.push(`SFX: ${p.sfx}`)
        lines.push('')
      })
    })
    navigator.clipboard.writeText(lines.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Stats
  const totalPanels = allPanels?.length ?? 0
  const grandTotal = allPanels?.reduce((a, p) => a + p.durationSec, 0) ?? 0

  // Check if any panel has content
  const panelsWithContent = allPanels?.filter(
    (p) => p.actionDesc || p.dialog || p.voiceOver || p.sfx
  ) ?? []

  if (!projectId) return null

  return (
    <div className="flex flex-col h-full">
      {/* Topbar */}
      <div className="h-11 bg-gb-surface border-b border-gb-border px-5 flex items-center gap-3 flex-shrink-0">
        <span className="text-sm font-medium text-gb-textPri">Script</span>

        {/* Mode toggle */}
        <div className="flex gap-1 ml-4">
          <button
            type="button"
            onClick={() => setScriptMode('compiled')}
            className={`text-xs px-3 py-1 rounded-md cursor-pointer border transition-all ${
              currentMode === 'compiled'
                ? 'bg-gb-accent/20 text-gb-accentLight border-gb-accent/40'
                : 'text-gb-textDim border-gb-border hover:border-gb-borderHover'
            }`}
          >
            Compiled
          </button>
          <button
            type="button"
            onClick={() => setScriptMode('manual')}
            className={`text-xs px-3 py-1 rounded-md cursor-pointer border transition-all ${
              currentMode === 'manual'
                ? 'bg-gb-accent/20 text-gb-accentLight border-gb-accent/40'
                : 'text-gb-textDim border-gb-border hover:border-gb-borderHover'
            }`}
          >
            Manual
          </button>
        </div>

        {/* Stats */}
        <div className="ml-auto flex items-center gap-4 text-[10px] text-gb-textDim">
          <span>{totalPanels} panels</span>
          <span>{formatDuration(grandTotal)}</span>
          {/* B3: Copy Script button */}
          <button
            type="button"
            onClick={handleCopyScript}
            className="text-xs bg-gb-card text-gb-textSec border border-gb-border px-3 py-1 rounded-md hover:text-gb-textPri transition-colors"
          >
            {copied ? '✓ Copied' : 'Copy Script'}
          </button>
          <button type="button" className="text-xs bg-gb-card text-gb-textSec border border-gb-border px-3 py-1 rounded-md hover:text-gb-textPri transition-colors">
            Export PDF
          </button>
        </div>
      </div>

      {/* Content area */}
      {currentMode === 'compiled' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {panelsWithContent.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center flex-1 text-center">
              <p className="text-gb-textSec text-sm">No script content yet</p>
              <p className="text-gb-textDim text-xs mt-1">Fill in panel details on the Board to see the compiled script</p>
              <Link
                to="../board"
                className="mt-4 text-xs text-gb-accent hover:text-gb-accentLight transition-colors"
              >
                Go to Board →
              </Link>
            </div>
          ) : (
            <>
              {/* Scrollable scene content */}
              <div className="flex-1 overflow-y-auto pb-4">
                {scenes?.map((scene) => {
                  const scenePanels = allPanels
                    ?.filter((p) => p.sceneId === scene.id)
                    .sort((a, b) => a.panelNumber - b.panelNumber) ?? []

                  const scenePanelsWithContent = scenePanels.filter(
                    (p) => p.actionDesc || p.dialog || p.voiceOver || p.sfx
                  )

                  const sceneDuration = scenePanels.reduce((a, p) => a + p.durationSec, 0)

                  return (
                    <div key={scene.id}>
                      {/* Scene header — always shown (C5) */}
                      <div className="flex items-center gap-3 px-6 pt-6 pb-2">
                        <span className="text-[10px] font-medium text-gb-accent uppercase tracking-wider">
                          Scene {String(scene.sceneNumber).padStart(2, '0')} — {scene.title}
                        </span>
                        <div className="flex-1 h-[0.5px] bg-gb-border" />
                        <span className="text-[10px] text-gb-textDim">
                          {formatDuration(sceneDuration)}
                        </span>
                      </div>

                      {/* C5: Show placeholder for empty scenes */}
                      {scenePanelsWithContent.length === 0 ? (
                        <p className="text-[11px] text-gb-textHint italic mx-6 mb-4">No panels in this scene yet.</p>
                      ) : (
                        <>
                          {/* Panel rows */}
                          {scenePanelsWithContent.map((panel) => (
                            <div key={panel.id} className="flex gap-0 mx-6 mb-2 rounded-lg overflow-hidden border border-gb-border">
                              {/* Thumbnail */}
                              <div className="w-[88px] flex-shrink-0 bg-gb-surface flex items-center justify-center">
                                {panel.imageUrl ? (
                                  <img
                                    src={panel.imageUrl}
                                    className="w-full h-full object-cover"
                                    style={{ aspectRatio: '16/9' }}
                                    alt={`Panel ${panel.panelNumber}`}
                                  />
                                ) : (
                                  <svg width="20" height="20" viewBox="0 0 20 20" className="opacity-20" aria-hidden="true">
                                    <rect x="1" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gb-textDim" />
                                    <circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gb-textDim" />
                                  </svg>
                                )}
                              </div>

                              {/* Content */}
                              <div className="flex-1 bg-gb-card px-4 py-2.5 min-w-0">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span className="text-[9px] font-medium text-gb-accent">
                                    P{String(panel.panelNumber).padStart(2, '0')}
                                  </span>
                                  <span className="text-[8px] text-gb-textDim bg-gb-surface px-1.5 py-0.5 rounded border border-gb-border">
                                    {SHOT_TYPE_LABELS[panel.shotType]}
                                  </span>
                                  {panel.cameraMove !== 'static' && (
                                    <span className="text-[8px] text-gb-textDim">
                                      {CAMERA_MOVE_LABELS[panel.cameraMove]}
                                    </span>
                                  )}
                                  <span className="text-[9px] text-gb-textDim ml-auto">
                                    {panel.durationSec.toFixed(1)}s
                                  </span>
                                </div>
                                {panel.actionDesc && (
                                  <p className="text-[11px] text-gb-textSec leading-relaxed mb-1">{panel.actionDesc}</p>
                                )}
                                {panel.dialog && (
                                  <p className="text-[11px] text-gb-textPri leading-relaxed mb-1">
                                    <span className="text-gb-textDim mr-1">&ldquo;</span>
                                    {panel.dialog}
                                    <span className="text-gb-textDim">&rdquo;</span>
                                  </p>
                                )}
                                {panel.voiceOver && (
                                  <p className="text-[11px] text-gb-accentLight italic leading-relaxed mb-1">
                                    VO: {panel.voiceOver}
                                  </p>
                                )}
                                {panel.sfx && (
                                  <p className="text-[10px] text-gb-green leading-relaxed">SFX: {panel.sfx}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Scene totals */}
                      <div className="mx-6 mb-5 text-[10px] text-gb-textDim flex gap-3">
                        <span>{scenePanels.length} panels</span>
                        <span>·</span>
                        <span>{scenePanels.filter((p) => p.status === 'final').length} final</span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Grand total footer */}
              <div className="bg-gb-surface border-t border-gb-border px-6 py-3 flex items-center gap-6 flex-shrink-0">
                <div>
                  <p className="text-xl font-medium text-gb-textPri">{formatDuration(grandTotal)}</p>
                  <p className="text-[10px] text-gb-textDim mt-0.5">total duration</p>
                </div>
                <div className="w-[0.5px] h-8 bg-gb-border" />
                <div>
                  <p className="text-xl font-medium text-gb-textPri">{panelsWithContent.length}</p>
                  <p className="text-[10px] text-gb-textDim mt-0.5">panels</p>
                </div>
                <div className="w-[0.5px] h-8 bg-gb-border" />
                <div>
                  <p className="text-xl font-medium text-gb-textPri">{scenes?.length ?? 0}</p>
                  <p className="text-[10px] text-gb-textDim mt-0.5">scenes</p>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* Manual mode */
        <div className="p-6 flex-1 flex flex-col overflow-hidden">
          <textarea
              className="w-full flex-1 bg-gb-card border border-gb-border rounded-xl p-4 text-sm text-gb-textPri resize-none focus:outline-none focus:border-gb-accent focus:ring-2 focus:ring-gb-accent/10 leading-relaxed font-mono transition-all shadow-sm placeholder:text-gb-textDim"
            placeholder={"Write your script manually here...\n\nINT. ROOFTOP - NIGHT\n\nREZA stands at the edge, staring at the horizon."}
            value={script?.content ?? ''}
            onChange={(e) => handleManualEdit(e.target.value)}
          />
        </div>
      )}
    </div>
  )
}
