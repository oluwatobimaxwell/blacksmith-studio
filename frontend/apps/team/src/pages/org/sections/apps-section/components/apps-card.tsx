import { Divider, SettingsCard } from '@blacksmith/ui-kit'
import { Fragment } from 'react'
import type { AppRow } from '../utils'
import { AppRowItem } from './app-row-item'

interface Props {
  title: string
  description: string
  apps: readonly AppRow[]
}

/** One kind of app, listed in a card of its own. */
export function AppsCard({ title, description, apps }: Props) {
  return (
    <SettingsCard title={title} description={description} flush>
      {apps.map((app, index) => (
        <Fragment key={app.key}>
          {index > 0 && <Divider />}
          <AppRowItem app={app} />
        </Fragment>
      ))}
    </SettingsCard>
  )
}
