import { useLiveQuery } from 'dexie-react-hooks'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { db } from '../db/schema'
import { createPanel } from '../db/actions'
import { SHOT_TYPE_LABELS } from '@genzboard/types'
import type { Panel, Character } from '@genzboard/types'

// ── PanelCard ─────────────────────────────────────────────

export interface PanelCardProps {
  panel: Panel
  characters: Character[]
  isSelected: boolean
  onSelect: (id: string) => void
}

const STATUS_BG: Record<string, string> = {
  empty:  '#141416',
  draft:  '#16161f',
  review: '#1a1610',
  final:  '#101a14',
}

const STATUS_DOT: Record<string, string> = {
  empty:  '#2a2a32',
  draft:  '#6366f1',
  review: '#fb923c',
  final:  '#4ade80',
}

export const PanelCard = ({ panel, characters, isSelected, onSelect }: PanelCardProps) => {
  const panelChars = useLiveQuery(
    () => db.panelCharacters.where('panelId').equals(panel.id).toArray(),
    [panel.id]
  )

  const assignedCharacters = characters.filter((c) =>
    panelChars?.some((pc) => pc.characterId === c.id)
  )

  const hasContent = panel.dialog || panel.voiceOver || panel.sfx

  return (
    <button
      type="button"
      onClick={() => onSelect(panel.id)}
      style={{
        background: '#ffffff',
        border: isSelected
          ? '1px solid rgba(13,148,136,0.5)'
          : '1px solid rgba(255,255,255,0.07)',
        borderRadius: 10,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: isSelected ? '0 0 0 2px rgba(13,148,136,0.15)' : 'none',
        padding: 0,
        textAlign: 'left',
        width: '100%',
      }}
      onMouseEnter={e => {
        if (!isSelected) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.14)'
      }}
      onMouseLeave={e => {
        if (!isSelected) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)'
      }}
    >
      {/* Thumbnail */}
      <div
        style={{
          aspectRatio: '16/9',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: STATUS_BG[panel.status] ?? STATUS_BG.empty,
        }}
      >
        {panel.imageUrl ? (
          <img
            src={panel.imageUrl}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
            alt={`Panel ${panel.panelNumber}`}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 20 20" style={{ opacity: 0.15 }}>
              <rect x="1" y="4" width="18" height="12" rx="2" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <circle cx="10" cy="10" r="3" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
            </svg>
          </div>
        )}

        {/* Panel number badge */}
        <span style={{
          position: 'absolute', top: 4, left: 6, fontSize: 8, fontFamily: 'monospace',
          padding: '1px 6px', borderRadius: 4,
          background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.7)',
        }}>
          {String(panel.panelNumber).padStart(2, '0')}
        </span>

        {/* Shot type badge */}
        <span style={{
          position: 'absolute', top: 4, right: 6, fontSize: 8,
          padding: '1px 6px', borderRadius: 4,
          background: 'rgba(13,148,136,0.2)', color: '#0f766e',
          border: '0.5px solid rgba(13,148,136,0.25)',
        }}>
          {SHOT_TYPE_LABELS[panel.shotType]}
        </span>

        {/* Duration badge */}
        <span style={{
          position: 'absolute', bottom: 4, right: 6, fontSize: 8, fontFamily: 'monospace',
          padding: '1px 6px', borderRadius: 4,
          background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.7)',
        }}>
          {panel.durationSec.toFixed(1)}s
        </span>

        {/* Status dot */}
        <span
          className={panel.status === 'review' ? 'status-review-pulse' : ''}
          style={{
            position: 'absolute', bottom: 6, left: 8, width: 6, height: 6, borderRadius: '50%',
            backgroundColor: STATUS_DOT[panel.status] ?? STATUS_DOT.empty,
          }}
        />
      </div>

      {/* Card body */}
      <div style={{ padding: '6px 8px 8px' }}>
        <p style={{
          fontSize: 10, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          color: panel.actionDesc ? '#888892' : '#444450',
        }}>
          {panel.actionDesc ?? 'No description'}
        </p>

        {/* Character chips */}
        {assignedCharacters.length > 0 && (
          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
            {assignedCharacters.map((char) => (
              <span
                key={char.id}
                style={{
                  fontSize: 8, padding: '2px 6px', borderRadius: 20,
                  backgroundColor: char.colorTag + '22',
                  color: char.colorTag,
                }}
              >
                {char.nickname ?? char.name.slice(0, 2)}
              </span>
            ))}
          </div>
        )}

        {/* Content indicators */}
        {hasContent && (
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            {panel.dialog && (
              <span style={{ fontSize: 7, color: '#94a3b8', background: '#f1f5f9', padding: '1px 4px', borderRadius: 3 }} title="Has dialog">
                DLG
              </span>
            )}
            {panel.voiceOver && (
              <span style={{ fontSize: 7, color: 'rgba(240,117,96,0.6)', background: '#f1f5f9', padding: '1px 4px', borderRadius: 3 }} title="Has VO">
                VO
              </span>
            )}
            {panel.sfx && (
              <span style={{ fontSize: 7, color: 'rgba(74,222,128,0.6)', background: '#f1f5f9', padding: '1px 4px', borderRadius: 3 }} title="Has SFX">
                SFX
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  )
}

// ── SortablePanelCard ─────────────────────────────────────

export const SortablePanelCard = (props: PanelCardProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.panel.id
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <PanelCard {...props} />
    </div>
  )
}

// ── AddPanelCard ──────────────────────────────────────────

interface AddPanelCardProps {
  activeSceneId: string | null
  projectId: string | null
}

export const AddPanelCard = ({ activeSceneId, projectId }: AddPanelCardProps) => {
  const handleClick = () => {
    if (activeSceneId && projectId) {
      createPanel(activeSceneId, projectId)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      style={{
        border: '1px dashed rgba(13,148,136,0.15)',
        borderRadius: 10,
        aspectRatio: '16/9',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s',
        background: 'transparent',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(13,148,136,0.35)';
        (e.currentTarget as HTMLElement).style.background = 'rgba(13,148,136,0.05)'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(13,148,136,0.15)';
        (e.currentTarget as HTMLElement).style.background = 'transparent'
      }}
    >
      <span style={{ fontSize: 24, color: 'rgba(13,148,136,0.4)', transition: 'color 0.2s' }}>+</span>
    </button>
  )
}
