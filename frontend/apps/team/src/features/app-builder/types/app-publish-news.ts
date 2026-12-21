import type { AppPublishStateEnum } from '@blacksmith/api'

/** What the workspace hears as publishing one of its apps moves on. */
export interface AppPublishNews {
  app: string
  name: string
  version: string
  state: AppPublishStateEnum
  message: string
  /** Who pressed Publish. */
  by: number | null
}
