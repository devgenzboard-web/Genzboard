import { useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext, rectSortingStrategy, sortableKeyboardCoordinates
} from '@dnd-kit/sortable'
import { useProjectStore } from '../stores/project.store'
import { useUIStore } from '../stores/ui.store'
import { useScenes, usePanelsByScene, useCharacters } from '../db/hooks'
import { createScene, createPanel, reorderPanels } from '../db/actions'
import { formatDuration } from '../lib/formatDuration'
import { SortablePanelCard, AddPanelCard } from '../components/PanelCard'

export const BoardPage = () => {
  const { pid: projectId, cid } = useParams<{ pid: string; cid: string }>()
  const { setActiveProjectId } = useProjectStore()
  const { activeSceneId, setActiveScene, setSelectedPanel } = useUIStore()
  const scenes = useScenes(projectId)
  const panels = usePanelsByScene(activeSceneId)
  const characters = useCharacters(cid)
  const selectedPanelId = useUIStore((s) => s.selectedPanelId)

  useEffect(() => {
    if (projectId) setActiveProjectId(projectId)
    return () => setActiveProjectId(null)
  }, [projectId, setActiveProjectId])

  useEffect(() => {
    void projectId
    setActiveScene(null)
  }, [projectId, setActiveScene])

  useEffect(() => {
    if (scenes && scenes.length > 0 && !activeSceneId) {
      setActiveScene(scenes[0].id)
    }
  }, [scenes, activeSceneId, setActiveScene])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      if (e.key === 'Escape') setSelectedPanel(null)
      if (e.key === 'n' && !isTyping && !e.ctrlKey && !e.metaKey) {
        if (activeSceneId && projectId) createPanel(activeSceneId, projectId)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [activeSceneId, projectId, setSelectedPanel])

  const handleAddScene = useCallback(async () => {
    if (!projectId) return
    const count = scenes?.length ?? 0
    const newScene = await createScene(projectId, { title: `Scene ${count + 1}` })
    setActiveScene(newScene.id)
  }, [projectId, scenes, setActiveScene])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id || !panels || !activeSceneId) return
    const oldIndex = panels.findIndex((p) => p.id === active.id)
    const newIndex = panels.findIndex((p) => p.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const newOrder = [...panels]
    const [moved] = newOrder.splice(oldIndex, 1)
    newOrder.splice(newIndex, 0, moved)
    await reorderPanels(activeSceneId, newOrder.map((p) => p.id))
  }

  const activeScene = scenes?.find((s) => s.id === activeSceneId)
  const totalDuration = panels?.reduce((sum, p) => sum + p.durationSec, 0) ?? 0
  const finalCount = panels?.filter((p) => p.status === 'final').length ?? 0

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Scene Tabs Row */}
      <div style={{
        height: 44, background: '#ffffff', borderBottom: '1px solid rgba(255,255,255,0.07)',
        padding: '0 20px', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
      }}>
        {scenes?.map((scene) => (
          <button
            type="button"
            key={scene.id}
            onClick={() => setActiveScene(scene.id)}
            style={{
              fontSize: 12, padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
              transition: 'all 0.15s',
              ...(activeSceneId === scene.id
                ? { background: 'rgba(13,148,136,0.15)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.25)' }
                : { background: 'transparent', color: '#64748b', border: '1px solid transparent' }
              ),
            }}
            onMouseEnter={e => {
              if (activeSceneId !== scene.id) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'
            }}
            onMouseLeave={e => {
              if (activeSceneId !== scene.id) (e.currentTarget as HTMLElement).style.background = 'transparent'
            }}
          >
            <span style={{ color: '#94a3b8', marginRight: 4 }}>
              {String(scene.sceneNumber).padStart(2, '0')}
            </span>
            {scene.title}
          </button>
        ))}
        <button
          type="button"
          onClick={handleAddScene}
          style={{
            fontSize: 12, color: '#94a3b8', padding: '6px 12px', borderRadius: 8,
            border: '1px dashed rgba(255,255,255,0.1)', background: 'transparent',
            cursor: 'pointer', transition: 'all 0.15s', marginLeft: 4,
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.color = '#0d9488';
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(13,148,136,0.3)'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.color = '#444450';
            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)'
          }}
        >
          + Scene
        </button>
      </div>

      {/* Panel Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={panels?.map((p) => p.id) ?? []} strategy={rectSortingStrategy}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              {(!panels || panels.length === 0) && (
                <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', textAlign: 'center' }}>
                  <svg width="40" height="40" viewBox="0 0 40 40" style={{ opacity: 0.15, marginBottom: 12 }}>
                    <rect x="3" y="3" width="34" height="26" rx="3" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                    <circle cx="20" cy="16" r="5" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
                  </svg>
                  <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>No panels yet</p>
                  <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                    Press <kbd style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 4, padding: '2px 6px', fontSize: 10, fontFamily: 'monospace' }}>N</kbd> or click + to add your first panel
                  </p>
                </div>
              )}
              {panels?.map((panel) => (
                <SortablePanelCard
                  key={panel.id}
                  panel={panel}
                  characters={characters ?? []}
                  isSelected={selectedPanelId === panel.id}
                  onSelect={(id) => setSelectedPanel(id)}
                />
              ))}
              <AddPanelCard
                activeSceneId={activeSceneId}
                projectId={projectId ?? null}
              />
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Board Footer */}
      <div style={{
        height: 36, background: '#ffffff', borderTop: '1px solid rgba(255,255,255,0.05)',
        padding: '0 20px', display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0,
      }}>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>Scene: {activeScene?.title ?? '—'}</span>
        <span style={{ fontSize: 10, color: '#2a2a32' }}>·</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>Panels: {panels?.length ?? 0}</span>
        <span style={{ fontSize: 10, color: '#2a2a32' }}>·</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>Duration: {formatDuration(totalDuration)}</span>
        <span style={{ fontSize: 10, color: '#2a2a32' }}>·</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>Final: {finalCount}/{panels?.length ?? 0}</span>
        <Link
          to="../script"
          style={{ fontSize: 12, color: '#0d9488', marginLeft: 'auto', textDecoration: 'none', transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#0f766e'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#0d9488'}
        >
          View Script →
        </Link>
      </div>
    </div>
  )
}
