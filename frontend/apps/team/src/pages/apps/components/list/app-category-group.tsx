import type { AppActions } from '../../hooks'
import type { AppCategory } from '../../utils'
import { AppGroup } from './app-group'
import { UploadedAppRow } from './uploaded-app-row'

/** One category of the workspace's apps: its name over its apps. */
export function AppCategoryGroup({ category, actions }: { category: AppCategory; actions: AppActions }) {
  return (
    <AppGroup title={category.title}>
      {category.apps.map((app) => (
        <UploadedAppRow key={app.key} app={app} actions={actions} />
      ))}
    </AppGroup>
  )
}
