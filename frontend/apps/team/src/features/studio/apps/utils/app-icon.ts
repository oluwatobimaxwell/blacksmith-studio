import { createElement, type ComponentType, type ReactElement } from 'react'
import {
  Code2,
  FileDiff,
  FlaskConical,
  Globe,
  ListTodo,
  MessageSquareCode,
  MonitorSmartphone,
  Puzzle,
  ScanSearch,
  Server,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { ArtifactsIcon } from '@/features/docs/utils'
import { AppLogoGlyph } from '@/shared/components/app-mark'
import type { AppIcon } from '../types'

/** The icons a manifest may name, all from lucide. */
const GLYPHS: Record<Exclude<AppIcon, 'artifacts'>, LucideIcon> = {
  code: Code2,
  'file-diff': FileDiff,
  flask: FlaskConical,
  globe: Globe,
  'list-todo': ListTodo,
  'message-square-code': MessageSquareCode,
  'monitor-smartphone': MonitorSmartphone,
  'scan-search': ScanSearch,
  server: Server,
  'shield-check': ShieldCheck,
}

const ICONS: Record<AppIcon, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  artifacts: ArtifactsIcon,
  ...GLYPHS,
}

/** An app's icon, at the size its tab and launcher line draw it. */
export const appIcon = (name: AppIcon): ReactElement => createElement(ICONS[name], { size: 15, 'aria-hidden': true })

/** The glyph for an icon an outside app's manifest names: Studio's when it has it, else a puzzle piece. */
export const outsideAppGlyph = (name: string): LucideIcon => GLYPHS[name as keyof typeof GLYPHS] ?? Puzzle

/** An outside app's icon, at the size its tab and launcher line draw it: its own logo where it has one, else the glyph
 *  its manifest names, which also stands in should the logo not load. */
export const outsideAppIcon = (name: string, logoUrl = ''): ReactElement =>
  appLogoOr(logoUrl, createElement(outsideAppGlyph(name), { size: 15, 'aria-hidden': true }))

/** An app's own logo, at a glyph's size, where it has one; else, or should it not load, the glyph given. */
export const appLogoOr = (logoUrl: string, glyph: ReactElement): ReactElement =>
  logoUrl ? createElement(AppLogoGlyph, { src: logoUrl, fallback: glyph }) : glyph
