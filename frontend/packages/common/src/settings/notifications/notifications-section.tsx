import { BellOff } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { EmptyState, Page } from '@blacksmith/ui-kit'
import { AlwaysSent } from './components/always-sent'
import { BrowserNoticesSetting } from './components/browser-notices-setting'
import { PreferenceList } from './components/preference-list'
import { useNotificationToggles } from './hooks/use-notification-toggles'
import { ALWAYS_SENT, CATEGORY_COPY, type CategoryCopy } from './utils'

const TITLE = 'Notifications'
const DESCRIPTION = 'Choose which emails you get. Everything still shows in your in-app inbox.'

interface NotificationsSectionProps {
  /** The switches, in order, and the emails none turns off. Default to Blacksmith Studio's. */
  categories?: CategoryCopy[]
  alwaysSent?: string[]
}

/** The user's own email switches, one per kind of notification. */
export default function NotificationsSection({
  categories = CATEGORY_COPY,
  alwaysSent = ALWAYS_SENT,
}: NotificationsSectionProps) {
  const toggles = useNotificationToggles(categories)

  if (toggles.isLoading) return <Page title={TITLE} description={DESCRIPTION} isLoading />

  return (
    <Page title={TITLE} description={DESCRIPTION}>
      {toggles.isError ? (
        <Flex py="lg">
          <EmptyState
            icon={<BellOff size={24} strokeWidth={1.5} />}
            title="Couldn't load your notification settings"
            description="Refresh the page or try again in a moment."
          />
        </Flex>
      ) : (
        <Flex direction="column" gap="xl">
          <BrowserNoticesSetting />
          <PreferenceList rows={toggles.rows} onToggle={toggles.toggle} />
          <AlwaysSent emails={alwaysSent} />
        </Flex>
      )}
    </Page>
  )
}
