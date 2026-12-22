import {
  Boxes,
  CircleHelp,
  FileText,
  Inbox,
  LayoutDashboard,
  ListTodo,
  Settings,
  SlidersHorizontal,
} from 'lucide-react'
import { Path } from '@/router/paths'
import type { CommandSpec } from '@blacksmith/common/search'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'

/**
 * Every place the palette can take you, in the order the rail lists
 * them: the project you have open first, then the surfaces that exist
 * outside one.
 *
 * Destinations only. A command that needs an id the reader has not
 * chosen yet — a particular sprint, a particular teammate — is a
 * search result, not a command, and the query already finds it.
 */
export const GOTO_SPECS: CommandSpec[] = [
  { id: 'goto-project', label: 'Project overview', path: Path.ProjectOverview, icon: LayoutDashboard, needsProject: true },
  { id: 'goto-sprints', label: 'Sprints', path: Path.Sprints, icon: ListTodo, needsProject: true },
  { id: 'goto-backlog', label: 'Backlog', path: Path.Backlog, icon: Inbox, needsProject: true },
  { id: 'goto-docs', label: ARTIFACT_WORDS.Docs, path: Path.ProjectDocs, icon: FileText, needsProject: true },
  {
    id: 'goto-project-settings',
    label: 'Project settings',
    path: Path.ProjectSettings,
    icon: SlidersHorizontal,
    needsProject: true,
  },
  { id: 'goto-projects', label: 'All projects', path: Path.Projects, icon: Boxes },
  { id: 'goto-settings', label: 'Settings', path: Path.Settings, icon: Settings },
  { id: 'goto-help', label: 'Help', path: Path.Help, icon: CircleHelp },
]

/**
 * The two things a reader authors by hand.
 *
 * Everything else in a project is written by an agent or falls out of
 * the work, and offering "new sprint" here would promise a control
 * the product does not have. Notes are absent on purpose: that page
 * is deprecated and its nav entry was removed deliberately, so a verb
 * pointing at it would put it back.
 *
 * Each lands on the surface that owns the object with its composer
 * already open — see `useComposeIntent`.
 */
export const NEW_SPECS: CommandSpec[] = [
  {
    id: 'new-doc',
    label: ARTIFACT_WORDS.Document,
    path: Path.ProjectDocs,
    icon: FileText,
    needsProject: true,
    compose: 'doc',
  },
]
