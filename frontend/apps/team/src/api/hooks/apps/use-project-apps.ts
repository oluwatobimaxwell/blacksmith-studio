import { projectsAppsListOptions, projectsAppsListQueryKey, useApiQuery } from '@blacksmith/api'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'
import { AppNews } from './utils/app-news'

const APPS_CHANGED = { action: AppNews.AppsChanged }

/** The outside apps on for a project, whose tabs its studios add, read again as a dev install's CLI comes or goes. */
export function useProjectApps(projectId: string) {
  const options = { path: { project_id: projectId } }
  useReadAgainOn(ChannelKind.Project, projectId, EventType.App, projectsAppsListQueryKey(options), APPS_CHANGED)
  return useApiQuery({ ...projectsAppsListOptions(options), enabled: Boolean(projectId) })
}
