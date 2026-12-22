import { PageCard, Text } from '@blacksmith/ui-kit'
import { type AppActions, useAppLink } from '../../hooks'
import { uploadedAppState, type UploadedAppRow as Row } from '../../utils'
import { AppMark } from '@/shared/components/app-mark'
import { AppCardMenu } from '../shared/app-card-menu'

interface Props {
  app: Row
  /** The category it is listed under, said at its foot. */
  category: string
  actions: AppActions
}

/** One app this workspace uploaded, as a card that opens its page: its mark, its name and how it stands, what it is
 *  for, its category and the version it runs, and its menu. A suspended one is dimmed. */
export function UploadedAppCard({ app, category, actions }: Props) {
  const link = useAppLink()(app.key)
  const state = uploadedAppState(app.outside)
  return (
    <PageCard
      to={link.to}
      start={<AppMark icon={app.icon} logoUrl={app.logoUrl} label={`${app.label} logo`} />}
      title={app.label}
      titleAfter={
        state && (
          <Text as="span" fontSize="13px" color="ink.faint" flexShrink={0}>
            {state}
          </Text>
        )
      }
      description={app.hint}
      footer={`${category} · Version ${app.outside.version}`}
      end={<AppCardMenu label={app.label} outside={app.outside} actions={actions} />}
      isDimmed={app.outside.isSuspended}
    />
  )
}
