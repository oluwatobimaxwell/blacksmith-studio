import {
  Cpu,
  Database,
  Layers,
  Layout,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { ArchetypeEnum, SpecializationEnum } from '@blacksmith/api'

/**
 * Human labels for the `Specialization` (focus) enum, shared by the
 * join-ceremony focus picker and the calibration carry-over screen so
 * both read the same names. Keep in sync with the backend
 * `Specialization` choices.
 */
export const FOCUS_LABEL: Record<SpecializationEnum, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full-stack',
  database: 'Database',
  ml: 'ML',
  infrastructure: 'Infrastructure',
  mobile: 'Mobile',
  ai_engineering: 'AI Engineering',
  qa: 'Quality Assurance',
  system_design: 'System Design',
  design_system: 'Design Systems',
  engineering_practice: 'Working as an Engineer',
  engineering_laws: 'Laws of Software Engineering',
}

/**
 * The focuses that are a job on a project, in the order a picker shows
 * them.
 *
 * The enum carries two kinds of value. Most are disciplines someone is
 * staffed to. Two — system design and design systems — are **open
 * tracks**: curricula anyone may study, which nobody is hired into and
 * which the backend hands to every apprentice regardless of their
 * projects. They still need a label, because the learning surfaces
 * render them; they must never appear where someone is choosing what
 * they will do on a project.
 *
 * Hence an explicit list rather than `Object.keys(FOCUS_LABEL)`.
 * Deriving the options from the label map is exactly what would put
 * "System Design" in the join ceremony, and it is what the picker did
 * before these existed.
 *
 * Mirrors `project_choices()` on the backend. That duplication is
 * deliberate for now: the split is a UI concern by decision rather
 * than a model constraint, so there is nothing on the wire to derive
 * it from. When the model narrows, this should come from the server.
 */
export const PROJECT_FOCUSES = [
  'frontend',
  'backend',
  'fullstack',
  'mobile',
  'database',
  'infrastructure',
  'ml',
  'ai_engineering',
  'qa',
] as const satisfies readonly SpecializationEnum[]

/** A focus someone can actually be assigned. Narrower than
 *  `SpecializationEnum`, which also spans the open tracks — so a form
 *  that collects a project role should say this and get the exclusion
 *  checked at compile time. */
export type ProjectFocus = (typeof PROJECT_FOCUSES)[number]

/** Read a stored specialization as a project focus, or `null` when it
 *  is one of the open tracks. Accounts can carry any curriculum key,
 *  so anything unstaffable has to read as unset wherever setup asks
 *  for a role — the narrowing lives here, next to the list it checks
 *  against, rather than in each page that asks. */
export function asProjectFocus(value: string | undefined): ProjectFocus | null {
  if (!value) return null
  return (PROJECT_FOCUSES as readonly string[]).includes(value) ? (value as ProjectFocus) : null
}

/**
 * One line on what the discipline is, for the moment somebody is
 * choosing it. Keyed by `ProjectFocus` rather than the whole enum:
 * the open tracks are studied, not staffed, so nobody picks one here.
 *
 * Lives beside the labels because it answers the same question about
 * the same list — the picker that used to own this text was the only
 * place it existed, and it drifted from `PROJECT_FOCUSES` within a
 * week of being written.
 */
export const FOCUS_BLURB: Record<ProjectFocus, string> = {
  frontend: 'The screens people use, and how fast and clear they feel.',
  backend: 'The API, the rules behind it, and keeping it up.',
  fullstack: 'Both the screens and the API behind them.',
  mobile: 'Apps for iOS and Android that feel at home on a phone.',
  database: 'How data is stored, shaped, and read back quickly.',
  infrastructure: 'Servers, deploys, and knowing the moment something breaks.',
  ml: 'Training models, checking they work, and running them for real.',
  ai_engineering: 'Building with models: search, tools, testing, cost and speed.',
  qa: 'Planning tests, automating them, and calling when to ship.',
}

/** The mark each discipline carries in a picker. Components, not
 *  elements, so this stays a plain module. */
export const FOCUS_ICON: Record<ProjectFocus, LucideIcon> = {
  frontend: Layout,
  backend: Server,
  fullstack: Layers,
  mobile: Smartphone,
  database: Database,
  infrastructure: Wrench,
  ml: Cpu,
  ai_engineering: Sparkles,
  qa: ShieldCheck,
}

/** Label for a focus value, falling back to the raw value when unknown
 * (e.g. an enum added on the backend before the frontend caught up). */
export function getFocusLabel(value: string): string {
  return FOCUS_LABEL[value as SpecializationEnum] ?? value
}

/**
 * Two-character marks for the focus chip. Derived from the enum value,
 * not the label, because "Frontend" and "Full-stack" both initialise to
 * "F"/"FE" and the mark's only job is to be distinguishable at a glance.
 *
 * Typed on `SpecializationEnum` for the same reason as `FOCUS_LABEL`: a
 * focus added on the backend fails the build here rather than silently
 * rendering the first two letters of its slug.
 */
export const FOCUS_MARK: Record<SpecializationEnum, string> = {
  frontend: 'FE',
  backend: 'BE',
  fullstack: 'FS',
  database: 'DB',
  ml: 'ML',
  infrastructure: 'IN',
  mobile: 'MO',
  ai_engineering: 'AI',
  qa: 'QA',
  system_design: 'SD',
  design_system: 'DS',
  engineering_practice: 'EP',
  engineering_laws: 'LW',
}

/** Mark for a focus value, falling back to its first two letters when
 * unknown (an enum added on the backend before the frontend caught up). */
export function getFocusMark(value: string): string {
  return FOCUS_MARK[value as SpecializationEnum] ?? value.slice(0, 2).toUpperCase()
}

/** The two halves of a training identity, as setup collects them.
 *  Domain aliases rather than UI types — they sit beside the focus
 *  list they narrow, so a non-UI consumer never has to import from a
 *  component folder to name them. */
export type Archetype = ArchetypeEnum
export type Specialization = ProjectFocus
