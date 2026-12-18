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
import type { ArtifactIcon } from '../types'

const ICONS: Record<ArtifactIcon, LucideIcon> = {
  'app-window': AppWindow,
  'bar-chart': BarChart3,
  component: Component,
  'file-text': FileText,
  palette: Palette,
  presentation: Presentation,
  shapes: Shapes,
  sheet: Sheet,
}

/** The glyph an artifact type's icon names. */
export const artifactIcon = (name: ArtifactIcon): LucideIcon => ICONS[name]
