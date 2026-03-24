# Genzboard — AI Workflow
> OpenCode Codex 5.3 · Multi-Agent System · v1.0
> Workflow: Claude (diskusi & prompt) → OpenCode Codex (eksekusi)

---

## LANGKAH 0 — KLASIFIKASI TASK

**Sisyphus (Manager)** wajib klasifikasi task sebelum mulai, berdasarkan kriteria objektif:

### SEDERHANA → Skip step 1 & 2, langsung EXECUTE
- Menyentuh ≤ 2 file
- Estimasi < 50 baris kode
- Tidak mengubah logika state / Dexie schema
- Tidak menyentuh `packages/types/src/index.ts`
- Contoh: tweak UI, fix typo, ubah warna/spacing, tambah tooltip

### KOMPLEKS → Full 5 Step
- Menyentuh ≥ 3 file
- Estimasi ≥ 50 baris kode
- Mengubah Zustand store, Dexie schema, atau actions.ts
- Menyentuh `packages/types/src/index.ts` (breaking change)
- Menambah fitur baru yang menyentuh multiple layers (UI + state + DB)
- Ada risiko breaking change ke komponen lain
- Contoh: fitur baru panel detail, integrasi shadcn, refactor store

> ⚠️ Kalau ragu → default ke **KOMPLEKS** (lebih aman)

---

## ALUR KERJA — 5 LANGKAH

```
[1. PLAN] → [2. ARCHITECT] → ✦ CHECKPOINT 1 ✦ → [3. EXECUTE] → [4. REVIEW] → ✦ CHECKPOINT 2 ✦ → [5. CLEANUP]
```

---

### STEP 1 — PLAN
**Agent: Sisyphus (Manager)**

- Baca dan pahami task secara menyeluruh
- Breakdown menjadi sub-tasks yang spesifik dan terurut
- Identifikasi risiko dan dependensi antar sub-task
- Perhatikan apakah perlu update `@genzboard/types` terlebih dahulu

**Output wajib:**
```
📋 PLAN:
- Sub-task 1: [deskripsi]
- Sub-task 2: [deskripsi]
- Perlu update types?: [Ya/Tidak]
- Risiko: [kalau ada]
- Estimasi: [jumlah file, baris kode]
```

---

### STEP 2 — ARCHITECT
**Agent: Prometheus (Architect)**

- Tentukan file mana saja yang akan diubah
- Jika perlu update types → lakukan PERTAMA sebelum file lain
- Antisipasi side effects ke komponen/store/hook lain
- Pastikan urutan eksekusi yang aman (types → store → actions → hooks → components)

**Urutan eksekusi yang aman:**
```
1. packages/types/src/index.ts   ← kalau ada perubahan type
2. apps/web/src/db/schema.ts     ← kalau ada perubahan DB
3. apps/web/src/db/actions.ts    ← kalau ada write operation baru
4. apps/web/src/stores/*.ts      ← kalau ada state baru
5. apps/web/src/db/hooks.ts      ← kalau ada read hook baru
6. apps/web/src/components/*.tsx ← UI terakhir
7. apps/web/src/pages/*.tsx      ← page terakhir
```

**Output wajib:**
```
🏗 ARCHITECT:
- File diubah (berurutan): [daftar file]
- File terdampak: [file yang mungkin kena efek]
- Perubahan types diperlukan: [Ya/Tidak + detail]
- Side effect potensial: [kalau ada]
```

---

### ✦ CHECKPOINT 1 — USER REVIEW PLAN
> **STOP. Tunggu persetujuan user sebelum lanjut.**

Presentasikan ringkasan PLAN + ARCHITECT:
- File apa saja yang diubah dan urutannya
- Apakah ada perubahan breaking (types, schema, store)
- Risiko potensial

**Lanjut hanya jika user menyetujui.**

---

### STEP 3 — EXECUTE
**Agent: Executor (Code) + Oracle (Debug) — jalankan PARALEL**

- **Executor**: implementasi kode sesuai plan dan urutan ARCHITECT
- **Oracle**: monitor dan debug error secara realtime
- Ikuti RULES.md secara ketat:
  - Pakai `gb.*` Tailwind tokens — jangan hardcode hex
  - Named exports only
  - Import types dari `@genzboard/types`
  - Data fetch pakai `useLiveQuery`, bukan `useEffect`
  - ID generation pakai `nanoid()`
- Jangan ubah file di luar daftar yang sudah disetujui
- **Jangan sentuh `apps/api/`** kecuali diminta eksplisit

**Error handling:**
- Error pertama → Oracle diagnosa dan fix
- Error kedua → Oracle coba solusi alternatif
- Error ketiga → STOP, rollback, lapor ke user (lihat Rollback Rule)

---

### STEP 4 — REVIEW
**Agent: Reviewer (Quality) + Security (Audit) — jalankan PARALEL**

- **Reviewer**: cek konsistensi dengan RULES.md, pattern komponen, color tokens
- **Security**: cek tidak ada data sensitif di localStorage, tidak ada `console.log` tertinggal
- Pastikan TypeScript strict — tidak ada `any`, tidak ada `// @ts-ignore`
- Pastikan tidak ada "FrameDraft" atau "framedraft" tertinggal

**Output wajib:**
```
🔍 REVIEW:
- TypeScript: [PASS / ISSUES FOUND]
- Color tokens: [PASS / ISSUES FOUND]
- Pattern: [PASS / ISSUES FOUND]
- Issues: [daftar kalau ada]
```

---

### ✦ CHECKPOINT 2 — USER REVIEW HASIL
> **STOP. Tunggu persetujuan user sebelum finalize.**

```
✅ File diubah: [nama file]
✅ Apa yang diubah: [ringkasan]
⚠️ Side effect potensial: [kalau ada, atau "Tidak ada"]
📋 Next step: [rekomendasi]
```

**Lanjut ke CLEANUP hanya jika user menyetujui.**

---

### STEP 5 — CLEANUP
**Agent: Refactorer**

- Hapus `console.log` dan debug statement
- Hapus import yang tidak digunakan
- Rapikan urutan import (react → library → internal)
- Pastikan context limit tetap di bawah 50%
- Pastikan tidak ada string "FrameDraft" tersisa

---

## ATURAN PENTING

### 🔄 Rollback Rule
Jika error tidak selesai dalam **3 percobaan berturut-turut**:
1. STOP — jangan lanjut eksekusi
2. Rollback semua perubahan ke kondisi awal
3. Lapor ke user dengan detail error

### 🗂 Types-First Rule
Jika task memerlukan perubahan `@genzboard/types`:
- **Selalu update types PERTAMA** sebelum file lain
- Konfirmasi ke user bahwa ini breaking change
- Update semua file yang terpengaruh dalam satu batch

### 📋 Output Format
Setiap checkpoint **wajib** menggunakan format standar:
```
✅ File diubah: [nama file]
✅ Apa yang diubah: [ringkasan singkat]
⚠️ Side effect potensial: [kalau ada, atau "Tidak ada"]
📋 Next step: [rekomendasi]
```

### 🧹 Context Management
- Pantau context limit setiap selesai 1 step
- Jika context mendekati 50% → buang trace dan log lama
- Jika context mendekati 70% → STOP, lapor ke user
- Prioritaskan: task aktif, file yang dikerjakan, error terkini

### ⚡ Paralel Execution
- Step 3: Executor + Oracle wajib paralel
- Step 4: Reviewer + Security wajib paralel
- Untuk task yang menyentuh banyak komponen → spawn 1 agent per file

---

## JALUR EKSEKUSI RINGKAS

| Task | Jalur |
|------|-------|
| SEDERHANA | Step 3 → Step 4 → Checkpoint 2 → Step 5 |
| KOMPLEKS | Step 1 → Step 2 → Checkpoint 1 → Step 3 → Step 4 → Checkpoint 2 → Step 5 |

---

## TEMPLATE PROMPT

### Fitur Baru (kompleks):
```
Patuhi RULES.md dan WORKFLOW.md dan seluruh sub-rulesnya.
Maksimalkan sub-agent, spawn paralel sebanyak mungkin.
Jaga context limit di bawah 50%.

Project: React 18 + TypeScript + Tailwind CSS (gb.* tokens) + Dexie.js + Zustand
Task: [deskripsi fitur]
File terkait: [nama file]
Constraint: Jangan ubah file lain. Jangan sentuh apps/api/.

/start-work
```

### UI Upgrade (sederhana):
```
Patuhi RULES.md dan WORKFLOW.md.

File: [file.tsx]
Task: [deskripsi UI]
Style: Tailwind gb.* tokens, dark theme, konsisten dengan komponen existing.
Jangan ubah logika/state, hanya UI.

/start-work
```

### Bug Fix:
```
Patuhi RULES.md dan WORKFLOW.md.

File: [file]
Bug: [deskripsi + error message]
Expected: [harusnya gimana]
Jangan refactor, hanya fix bug ini saja.

/start-work
```

---

## PERAN

| Siapa | Tugasnya |
|-------|----------|
| **Claude (Sonnet)** | Diskusi, analisa codebase, buat prompt detail |
| **Kamu (User)** | Approve di setiap checkpoint |
| **OpenCode (Codex)** | Eksekusi: plan → code → debug → review → cleanup |

---

*Genzboard AI Workflow · v1.0 · 2025*
