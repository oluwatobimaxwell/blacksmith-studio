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

/** An outside app's icon, at the size its tab and launcher line draw it. */
export const outsideAppIcon = (name: string): ReactElement =>
  createElement(outsideAppGlyph(name), { size: 15, 'aria-hidden': true })
