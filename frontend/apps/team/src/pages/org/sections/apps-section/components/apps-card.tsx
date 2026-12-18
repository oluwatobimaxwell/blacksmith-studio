import { Divider, SettingsCard } from '@blacksmith/ui-kit'
import { Fragment } from 'react'
import type { AppActions } from '../hooks'
import type { AppRow } from '../utils'
import { AppRowItem } from './app-row-item'

interface Props {
  title: string
  description: string
  apps: readonly AppRow[]
  /** What can be done to the uploaded apps listed; none for built-ins. */
  actions?: AppActions
}

/** One kind of app, listed in a card of its own. */
export function AppsCard({ title, description, apps, actions }: Props) {
  return (
    <SettingsCard title={title} description={description} flush>
      {apps.map((app, index) => (
        <Fragment key={app.key}>
          {index > 0 && <Divider />}
          <AppRowItem app={app} actions={actions} />
        </Fragment>
      ))}
    </SettingsCard>
  )
}
