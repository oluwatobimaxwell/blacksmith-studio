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
} from 'lucide-react'
import { ArtifactsIcon } from '@/features/docs/utils'
import type { AppIcon } from '../types'

const ICONS: Record<AppIcon, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  artifacts: ArtifactsIcon,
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

/** An app's icon, at the size its tab and launcher line draw it. */
export const appIcon = (name: AppIcon): ReactElement => createElement(ICONS[name], { size: 15, 'aria-hidden': true })

/** An outside app's icon: the one its manifest names when Studio has it, else a puzzle piece. */
export const outsideAppIcon = (name: string): ReactElement =>
  createElement(ICONS[name as AppIcon] ?? Puzzle, { size: 15, 'aria-hidden': true })
