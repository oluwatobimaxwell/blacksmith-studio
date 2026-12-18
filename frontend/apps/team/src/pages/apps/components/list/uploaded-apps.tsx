import type { ReactNode } from 'react'
import { Puzzle } from 'lucide-react'
import { EmptyState, Section, Surface } from '@blacksmith/ui-kit'
import type { AppActions } from '../../hooks'
import type { UploadedAppRow } from '../../utils'
import { AppGrid } from '../shared/app-grid'
import { UploadedAppCard } from './uploaded-app-card'

interface Props {
  apps: readonly UploadedAppRow[]
  actions: AppActions
  /** The upload button, for the empty state; none where this server runs no uploaded apps. */
  upload: ReactNode
}

/** The apps this workspace added, as cards; until it adds one, what uploading does. */
export function UploadedApps({ apps, actions, upload }: Props) {
  return (
    <Section
      title="Added by this workspace"
      description="Their tabs open beside a chat, in the projects they are on for."
    >
      {apps.length > 0 ? (
        <AppGrid>
          {apps.map((app) => (
            <UploadedAppCard key={app.key} app={app} actions={actions} />
          ))}
        </AppGrid>
      ) : (
        <Surface tone="paper" size="xs" py="xl" borderRadius="md" borderStyle="dashed">
          <EmptyState
            size="sm"
            icon={<Puzzle />}
            title="No apps added yet"
            description="Upload an app's .zip bundle to add its tab to the studio. It runs on its own origin, kept apart from Studio."
            action={upload || undefined}
          />
        </Surface>
      )}
    </Section>
  )
}
