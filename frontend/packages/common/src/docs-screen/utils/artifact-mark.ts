import {
  AppWindow,
  BarChart3,
  Component,
  FileText,
  Palette,
  Presentation,
  Shapes,
  Sheet,
  type LucideIcon,
} from 'lucide-react'

/** How an artifact of a type shows at a glance: its glyph, the colour its tile is tinted, what one is called, and what
 *  a list of them is headed. */
export interface ArtifactMark {
  icon: LucideIcon
  color: string
  label: string
  plural: string
}

const MARKS: Record<string, ArtifactMark> = {
  doc: { icon: FileText, color: 'blue.400', label: 'Doc', plural: 'Docs' },
  page: { icon: AppWindow, color: 'purple.400', label: 'Page', plural: 'Pages' },
  sheet: { icon: Sheet, color: 'success', label: 'Sheet', plural: 'Sheets' },
  slides: { icon: Presentation, color: 'warning', label: 'Slides', plural: 'Slides' },
  whiteboard: { icon: Shapes, color: 'pink.400', label: 'Whiteboard', plural: 'Whiteboards' },
  data: { icon: BarChart3, color: 'cyan.400', label: 'Data', plural: 'Data' },
  design: { icon: Palette, color: 'orange.400', label: 'Design', plural: 'Designs' },
  design_system: { icon: Component, color: 'teal.400', label: 'Design system', plural: 'Design systems' },
}

/** Every artifact type, in the order lists show them. */
export const ARTIFACT_TYPES = Object.keys(MARKS)

/** The mark of an artifact's type (`format`); a doc's for one not known yet. */
export function artifactMark(format?: string): ArtifactMark {
  return MARKS[format ?? 'doc'] ?? MARKS.doc!
}
