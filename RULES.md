# Genzboard — Agent Rules & Coding Standards
> Wajib dipatuhi oleh semua AI agent saat mengerjakan project ini.
> Workflow: Claude (diskusi & prompt) → OpenCode Codex (eksekusi)

---

## PROJECT OVERVIEW

**Genzboard** adalah PWA storyboard tool untuk animator dan kreator konten.
Fitur utama: buat project → kelola scene → susun panel storyboard → export script.

**Prioritas saat ini: UI-first, interaktif, offline-first. Backend belakangan.**

---

## MONOREPO STRUCTURE

```
genzboard/
├── apps/
│   ├── web/                    ← React 18 PWA (Vite) — FOKUS UTAMA
│   │   ├── src/
│   │   │   ├── components/     ← Reusable UI components
│   │   │   ├── pages/          ← Page-level components
│   │   │   ├── layouts/        ← Layout wrappers
│   │   │   ├── stores/         ← Zustand stores
│   │   │   ├── db/             ← Dexie.js schema, hooks, actions
│   │   │   │   ├── schema.ts   ← DB singleton + table definitions
│   │   │   │   ├── actions.ts  ← Write operations (create/update/delete)
│   │   │   │   └── hooks.ts    ← useLiveQuery hooks (read operations)
│   │   │   └── lib/            ← Pure utility functions
│   │   └── index.css           ← Global styles (minimal, Tailwind only)
│   └── api/                    ← Cloudflare Workers (Hono.js) — belum prioritas
├── packages/
│   └── types/                  ← Shared TypeScript types (@genzboard/types)
│       └── src/index.ts        ← Single source of truth untuk semua types
├── schema.sql                  ← D1 schema (SQLite) — referensi struktur data
├── RULES.md                    ← File ini
├── WORKFLOW.md                 ← Workflow agent
└── package.json                ← pnpm workspaces root
```

---

## TECH STACK — JANGAN DEVIATE

### Frontend (apps/web) — AKTIF
| Library | Versi | Kegunaan |
|---------|-------|----------|
| React | 18.3.1 | UI framework |
| Vite | 5.3.4 | Build tool |
| TypeScript | 5.5.3 | Strict mode |
| Tailwind CSS | 3.4.6 | Styling — gunakan `gb.*` tokens |
| **shadcn/ui** | latest | Base UI components (Dialog, Select, Tooltip, dll) |
| Zustand | 4.5.4 | Global state (+ immer middleware) |
| Dexie.js | 4.0.8 | IndexedDB offline storage |
| dexie-react-hooks | 1.1.7 | useLiveQuery untuk reactive data |
| @dnd-kit/core + sortable | 6.1.0 / 8.0.0 | Drag & drop panel reorder |
| React Router | 6.24.0 | Client-side routing |
| nanoid | 5.0.7 | ID generation — SELALU pakai ini |
| date-fns | 3.6.0 | Date utilities |
| @genzboard/types | workspace | Shared TypeScript types |

### Backend (apps/api) — BELUM PRIORITAS
- Cloudflare Workers + Hono.js + D1 + R2
- Jangan kerjakan backend kecuali diminta eksplisit

### Package Manager
- **pnpm only** — jangan pakai npm atau yarn
- Install shadcn: `pnpm --filter @genzboard/web dlx shadcn@latest init`

---

## PACKAGE NAMES

```
Root workspace:    genzboard
Frontend:          @genzboard/web
Backend:           @genzboard/api
Types:             @genzboard/types
```

Jangan pernah tulis "framedraft" atau "FrameDraft" — nama yang benar adalah **Genzboard**.

---

## COLOR SYSTEM (Dark Theme) — WAJIB

Semua UI harus menggunakan Tailwind tokens `gb.*`. Jangan hardcode hex color di className.

```typescript
// tailwind.config.ts — gb.* tokens
gb: {
  bg:          '#0d0d0f',   // page background
  surface:     '#111114',   // sidebar, topbar, modal bg
  card:        '#16161a',   // panel cards, input bg
  cardHover:   '#1c1c22',   // card hover state
  border:      '#222228',   // default border
  borderHover: '#343440',   // border hover/focus
  accent:      '#6c63ff',   // primary action, selected state
  accentLight: '#9d99ff',   // secondary accent, labels
  green:       '#1d9e75',   // success, final status
  orange:      '#f0a050',   // warning, review status
  red:         '#d85a30',   // danger, antagonist color
  textPri:     '#e0e0e4',   // primary text
  textSec:     '#888892',   // secondary text
  textDim:     '#404048',   // dimmed text, placeholders
  textHint:    '#2a2a32',   // very dim, hints
}
```

**Penggunaan warna yang benar:**
```tsx
// ✅ Benar — pakai gb.* tokens
<div className="bg-gb-card border border-gb-border text-gb-textPri">

// ❌ Salah — hardcode hex
<div style={{ backgroundColor: '#16161a' }}>

// ✅ Boleh — untuk dynamic values (colorPalette dari data)
<div style={{ backgroundColor: project.colorPalette[0] }}>
```

---

## STATUS COLORS

Panel status menggunakan warna yang konsisten:
```typescript
// Jangan ubah mapping ini
const STATUS_DOT: Record<PanelStatus, string> = {
  empty:  '#303038',   // netral/abu
  draft:  '#9d99ff',   // accent light
  review: '#f0a050',   // orange
  final:  '#1d9e75',   // green
}
```

---

## TYPESCRIPT RULES

- **Strict mode** — tidak ada `any`, tidak ada `// @ts-ignore`
- Semua domain types dari `@genzboard/types` — jangan inline type untuk domain objects
- Selalu type return value function
- `interface` untuk object shapes, `type` untuk unions/primitives
- Gunakan `nanoid()` untuk semua ID — tidak pernah `Math.random()` atau `Date.now()`

```typescript
// ✅ Benar
import type { Panel, Scene } from '@genzboard/types'
const createPanel = (sceneId: string): Panel => { ... }

// ❌ Salah
const createPanel = (sceneId: string) => { ... }
const panel: { id: string } = { ... }
```

---

## COMPONENT RULES

- **Named exports only** — tidak pernah `export default` untuk components
- Satu component per file
- Nama file = nama component: `PanelCard.tsx` → `export const PanelCard`
- Props interface: `[ComponentName]Props`
- Tailwind only — tidak ada CSS modules, tidak ada styled-components

```typescript
// ✅ Benar
interface PanelCardProps {
  panel: Panel
  isSelected: boolean
  onSelect: (id: string) => void
}
export const PanelCard = ({ panel, isSelected, onSelect }: PanelCardProps) => { ... }

// ❌ Salah
export default function PanelCard({ panel }) { ... }
```

---

## STATE MANAGEMENT (Zustand)

- Store per domain: `useProjectStore`, `useUIStore`, `usePanelStore`, dll
- Semua store di `apps/web/src/stores/` dengan nama `[domain].store.ts`
- Wajib pakai `immer` middleware untuk nested state updates
- Jangan mutate state langsung di luar `set()`

```typescript
// ✅ Pattern store yang benar
interface UIStore {
  selectedPanelId: string | null
  activeSceneId: string | null
  actions: {
    setSelectedPanel: (id: string | null) => void
    setActiveScene: (id: string | null) => void
  }
}
export const useUIStore = create<UIStore>()(
  immer((set) => ({
    selectedPanelId: null,
    activeSceneId: null,
    actions: {
      setSelectedPanel: (id) => set((s) => { s.selectedPanelId = id }),
      setActiveScene: (id) => set((s) => { s.activeSceneId = id }),
    }
  }))
)
```

---

## DATABASE (Dexie.js — IndexedDB)

- Schema di `apps/web/src/db/schema.ts` — mirror dari `schema.sql`
- **Read operations**: selalu pakai `useLiveQuery` dari `dexie-react-hooks` (reactive)
- **Write operations**: semua di `apps/web/src/db/actions.ts`
- Jangan pakai `useEffect` untuk data fetching — pakai `useLiveQuery`
- camelCase property (bukan snake_case seperti di SQL)

```typescript
// ✅ Read — useLiveQuery hook
export const usePanelsByScene = (sceneId: string | null) => {
  return useLiveQuery(
    () => sceneId
      ? db.panels.where('sceneId').equals(sceneId).sortBy('panelNumber')
      : Promise.resolve([]),
    [sceneId]
  )
}

// ✅ Write — action function di actions.ts
export async function createPanel(sceneId: string, projectId: string) {
  const id = nanoid()
  const now = new Date().toISOString()
  await db.panels.add({ id, sceneId, projectId, ... })
  return db.panels.get(id)
}

// ❌ Salah — fetch di useEffect
useEffect(() => {
  db.panels.toArray().then(setPanels)
}, [])
```

---

## ROUTING

```
/                           → redirect ke /projects
/projects                   → DashboardPage
/projects/:id               → redirect ke /projects/:id/board
/projects/:id/brief         → BriefPage
/projects/:id/chars         → CharactersPage
/projects/:id/world         → WorldAssetsPage
/projects/:id/board         → BoardPage  (default view)
/projects/:id/script        → ScriptPage
```

---

## FILE & FOLDER NAMING

| Jenis | Format | Contoh |
|-------|--------|--------|
| Components | PascalCase | `PanelCard.tsx` |
| Pages | PascalCase + Page | `BoardPage.tsx` |
| Layouts | PascalCase + Layout | `ProjectLayout.tsx` |
| Hooks | camelCase + use | `usePanels.ts` |
| Stores | camelCase + .store | `project.store.ts` |
| Actions | camelCase | `actions.ts` |
| Utils | camelCase | `formatDuration.ts` |

---

## PATH ALIASES

```typescript
// tsconfig.json + vite.config.ts
'@web/*'    → 'apps/web/src/*'
'@api/*'    → 'apps/api/src/*'
'@types/*'  → 'packages/types/src/*'
```

---

## SHADCN/UI — CARA INSTALL

shadcn/ui belum terinstall. Cara install:

```bash
cd apps/web
pnpm dlx shadcn@latest init
# Pilih: Dark theme, CSS variables, Tailwind

# Install komponen yang dibutuhkan:
pnpm dlx shadcn@latest add dialog
pnpm dlx shadcn@latest add tooltip
pnpm dlx shadcn@latest add select
pnpm dlx shadcn@latest add dropdown-menu
pnpm dlx shadcn@latest add badge
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add input
pnpm dlx shadcn@latest add textarea
pnpm dlx shadcn@latest add separator
```

Setelah install, sesuaikan `components.json` agar theme menggunakan gb.* colors.
Import dari `@/components/ui/[nama]`.

---

## UI PATTERNS WAJIB

### Interactive States
```tsx
// Hover state untuk card
className="bg-gb-card border border-gb-border hover:border-gb-borderHover hover:-translate-y-px transition-all"

// Selected state
className={isSelected
  ? 'border-gb-accent shadow-[0_0_0_1px_#6c63ff18]'
  : 'border-gb-border hover:border-gb-borderHover'}

// Active nav link
className={isActive
  ? 'bg-gb-accent/10 text-gb-accent'
  : 'text-gb-textSec hover:bg-gb-card hover:text-gb-textPri'}
```

### Status Badges
```tsx
// Panel status badge — gunakan STATUS_DOT colors
<span className="w-1.5 h-1.5 rounded-full"
  style={{ backgroundColor: STATUS_DOT[panel.status] }} />

// Project status pill
const STATUS_PILL = {
  idea:       'bg-gb-textDim/20 text-gb-textSec',
  draft:      'bg-gb-accent/20 text-gb-accentLight',
  production: 'bg-gb-orange/20 text-gb-orange',
  done:       'bg-gb-green/20 text-gb-green',
}
```

### Empty States
```tsx
// Semua empty state harus punya: icon SVG, pesan, dan CTA
<div className="flex flex-col items-center justify-center py-16 text-center">
  <svg ... className="opacity-20 mb-3" />
  <p className="text-gb-textSec text-sm">No panels yet</p>
  <p className="text-gb-textDim text-xs mt-1">Hint text...</p>
</div>
```

### Loading Skeleton
```tsx
// Gunakan animate-pulse dengan bg-gb-surface
<div className="bg-gb-card border border-gb-border rounded-xl overflow-hidden animate-pulse">
  <div className="h-28 bg-gb-surface" />
  <div className="p-3 space-y-2">
    <div className="h-3 bg-gb-surface rounded w-3/4" />
  </div>
</div>
```

---

## KEYBOARD SHORTCUTS — PATTERN

```typescript
// Pattern untuk keyboard handler di pages
useEffect(() => {
  const handler = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement
    const isTyping = target.tagName === 'INPUT'
      || target.tagName === 'TEXTAREA'
      || target.isContentEditable
    if (isTyping) return  // Jangan intercept saat user mengetik

    if (e.key === 'Escape') { ... }
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey) { ... }
  }
  window.addEventListener('keydown', handler)
  return () => window.removeEventListener('keydown', handler)
}, [dependencies])
```

---

## DRAG & DROP (@dnd-kit)

```typescript
// Selalu pakai activationConstraint distance: 8
const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
)

// SortablePanelCard pattern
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
```

---

## LARANGAN KERAS

1. **Jangan tulis "FrameDraft"** — nama yang benar adalah Genzboard
2. **Jangan pakai `export default`** untuk components
3. **Jangan hardcode hex colors** di className — pakai `gb.*` tokens
4. **Jangan inline type** untuk domain objects — import dari `@genzboard/types`
5. **Jangan `useEffect` untuk data fetch** — pakai `useLiveQuery`
6. **Jangan pakai `any`** atau `// @ts-ignore`
7. **Jangan pakai npm/yarn** — pnpm only
8. **Jangan sentuh `apps/api/`** kecuali diminta eksplisit
9. **Jangan install dependency baru** tanpa konfirmasi user
10. **Jangan pakai `console.log`** — gunakan logger util atau hapus setelah debug
11. **Jangan ubah `schema.sql`** tanpa konfirmasi — ini source of truth DB
12. **Jangan ubah `packages/types/src/index.ts`** tanpa konfirmasi — breaking change

---

## PERINTAH DEV

```bash
# Jalankan frontend saja (fokus UI)
pnpm dev:web
# → http://localhost:5173

# Typecheck
pnpm typecheck

# Lint
pnpm lint

# Install shadcn component baru
cd apps/web && pnpm dlx shadcn@latest add [component-name]
```

---

*Genzboard Rules & Coding Standards · v1.0 · 2025*
