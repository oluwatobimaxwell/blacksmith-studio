import type { ReactElement } from 'react'
import type { UploadedAppRow } from '../app-rows'

/** One line of an app's Information: a fact, or a link to its maker's page. */
export interface AppInfoRow {
  label: string
  /** '' for a link that is only its address. */
  value: string
  /** Where it leads, for a link. */
  url?: string
}

/** A tool or skill the app adds: its name and what it does. */
export interface AppItemLine {
  name: string
  description: string
}

/** Everything an uploaded app's page shows. */
export interface AppDetail {
  key: string
  name: string
  summary: string
  icon: ReactElement
  logoUrl: string
  isSuspended: boolean
  author: { name: string; url: string; logoUrl: string }
  about: string
  /** The picture across the top of its page: the first screenshot it names; none where it names none. */
  banner: { url: string; caption: string } | null
  /** The tools its backend gives the agent, and the skills it teaches it. */
  tools: readonly AppItemLine[]
  skills: readonly AppItemLine[]
  /** Its facts, how it stands here and what it may reach, then its maker's links, in order. */
  information: readonly AppInfoRow[]
  /** What its menu acts on. */
  outside: UploadedAppRow['outside']
  /** At the foot of its page: who made it and how Studio keeps it apart. */
  notice: string
  /** The version it runs was built before Studio signed its calls, and should be uploaded again. */
  isBehindOnSecurity: boolean
  /** Its id in Studio when it is the workspace's own, whose code Studio keeps and publishes; '' otherwise. */
  ownAppId: string
}
