import { Flex, VStack } from '@chakra-ui/react'
import { Page } from '@blacksmith/ui-kit'
import { PageModal } from '@/shared/components/page-modal'
import {
  AppCardMenu,
  AppDetailAside,
  AppDetailHeading,
  AppDetailMain,
  AppHero,
  AppNotFound,
  AppScreenshots,
} from './components'
import { useAppDetailPage } from './hooks'

/** One app, full screen like the list it opens from: who made it, what it does and looks like, what is new, what it
 *  may reach, its versions, and how it stands here. An uploaded app can be suspended, resumed or removed. */
export default function AppDetailPage() {
  const { app, isLoading, actions, back } = useAppDetailPage()
  const name = app?.name ?? 'App'
  const menu = app && (
    <AppCardMenu label={app.name} outside={app.outside} actions={actions} onRemoved={back} isProminent />
  )
  return (
    <PageModal title={name} heading={<AppDetailHeading name={name} onBack={back} />} onClose={back}>
      <Page size="lg" isLoading={isLoading}>
        {app ? (
          <VStack align="stretch" spacing="xl">
            <AppHero app={app} actions={menu} />
            {app.screenshots.length > 0 && <AppScreenshots shots={app.screenshots} />}
            <Flex wrap="wrap" gap="xl" align="flex-start">
              <AppDetailMain app={app} />
              <AppDetailAside app={app} />
            </Flex>
          </VStack>
        ) : (
          <AppNotFound />
        )}
      </Page>
    </PageModal>
  )
}
