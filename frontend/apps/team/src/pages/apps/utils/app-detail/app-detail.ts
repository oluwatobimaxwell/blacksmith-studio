import type { ReactElement } from 'react'
import type { UploadedAppRow } from '../app-rows'

export interface AppLinkEntry {
  label: string
  url: string
}

export interface AppVersionLine {
  version: string
  uploadedAt: string
  uploadedBy: string
  isRunning: boolean
}

/** How the app stands in this workspace, for one someone added. */
export interface AppInWorkspace {
  isSuspended: boolean
  showsIn: string
  projects: string
}

/** Everything an uploaded app's page shows. */
export interface AppDetail {
  key: string
  name: string
  summary: string
  icon: ReactElement
  logoUrl: string
  isReviewed: boolean
  author: { name: string; url: string; logoUrl: string }
  about: string
  releaseNotes: string
  screenshots: readonly { url: string; caption: string }[]
  /** The outside addresses its screens and backend may reach. */
  reaches: readonly string[]
  links: readonly AppLinkEntry[]
  /** Its facts in the Details card, in order. */
  facts: readonly { label: string; value: string }[]
  versions: readonly AppVersionLine[]
  workspace: AppInWorkspace
  /** What its menu acts on. */
  outside: UploadedAppRow['outside']
  version: string
  releasedAt: string
  /** Beside its author under its name: its version and release day. */
  byline: readonly string[]
}
