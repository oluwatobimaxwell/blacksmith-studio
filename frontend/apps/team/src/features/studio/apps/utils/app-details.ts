import { LAUNCHER_SECTIONS, type LauncherSection } from './launcher-sections'

/** What a person can change of an app from its tab: the parts of its manifest that say what it is called, what it is
 *  for, where it sits in Studio's menu, and where to learn more. Everything else in the manifest is kept as it is. */
export interface AppDetails {
  name: string
  description: string
  label: string
  hint: string
  section: LauncherSection
  website: string
  support: string
}
/** The sections as a segmented control lists them. */
export const APP_SECTION_OPTIONS = LAUNCHER_SECTIONS.map((section) => ({ value: section, label: section }))

/** Where the details are kept, in the app's folder. */
export const APP_MANIFEST = 'manifest.json'

type Manifest = Record<string, unknown> & {
  group?: Record<string, unknown>
  links?: Record<string, unknown>
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** The manifest's text as an object, or null when it is not one. */
export function manifestOf(source: string | undefined): Manifest | null {
  if (!source) return null
  try {
    const parsed: unknown = JSON.parse(source)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Manifest) : null
  } catch {
    return null
  }
}

/** What the drawer says of the app and cannot change: its id and version, and the icon its menu line draws. */
export function appFactsOf(manifest: Manifest) {
  return { id: text(manifest.id), version: text(manifest.version), icon: text(manifest.group?.icon) }
}

/** The details a manifest gives, '' for any it leaves out. */
export function appDetailsOf(manifest: Manifest): AppDetails {
  const group = manifest.group ?? {}
  const links = manifest.links ?? {}
  const section = text(group.section)
  return {
    name: text(manifest.name),
    description: text(manifest.description),
    label: text(group.label),
    hint: text(group.hint),
    section: (LAUNCHER_SECTIONS as readonly string[]).includes(section) ? (section as LauncherSection) : 'Work',
    website: text(links.website),
    support: text(links.support),
  }
}

/** The manifest's text with `details` written in, the rest kept in its order: a detail left empty is left out, and
 *  so are `links` once none is given. Two-space JSON with a final newline, as `blacksmith-apps init` writes it. */
export function manifestWithDetails(manifest: Manifest, details: AppDetails): string {
  const { name, description, label, hint, section, website, support } = details
  const links = Object.fromEntries(
    Object.entries({ ...manifest.links, website, support }).filter(([, value]) => value !== ''),
  )
  const next = {
    ...manifest,
    name,
    description: description || undefined,
    group: { ...manifest.group, label, hint, section },
    links: Object.keys(links).length ? links : undefined,
  }
  return `${JSON.stringify(next, null, 2)}\n`
}
