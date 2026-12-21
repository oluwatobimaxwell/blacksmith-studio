import { VStack } from '@chakra-ui/react'
import { Sparkles, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'
import type { AppDetail } from '../../utils'
import { AppBanner } from './app-banner'
import { AppActivity } from './app-activity'
import { AppDescription } from './app-description'
import { AppHeader } from './app-header'
import { AppInformation } from './app-information'
import { AppItemList } from './app-item-list'
import { AppSecurityNotice } from './app-security-notice'

interface Props {
  app: AppDetail
  /** Its menu, at the top on the right. */
  actions: ReactNode
  /** The viewer can upload apps here, so is told when this one should be uploaded again. */
  canUpload: boolean
}

/** An app's page in one column: who made it, its picture, what it does, the tools and skills it adds, its information,
 *  what it has done here, and a note on who made it. A part it says nothing of is left out. */
export function AppDetailBody({ app, actions, canUpload }: Props) {
  return (
    <VStack align="stretch" spacing="xxl">
      <VStack align="stretch" spacing="lg">
        <AppHeader app={app} actions={actions} />
        {canUpload && app.isBehindOnSecurity && <AppSecurityNotice />}
        {app.banner && <AppBanner url={app.banner.url} caption={app.banner.caption} />}
        {app.about && <AppDescription text={app.about} />}
      </VStack>
      {app.tools.length > 0 && <AppItemList title="Tools" items={app.tools} icon={<Wrench size={14} />} />}
      {app.skills.length > 0 && <AppItemList title="Skills" items={app.skills} icon={<Sparkles size={14} />} />}
      <AppInformation rows={app.information} />
      <AppActivity
        key={app.outside.installationId}
        installationId={app.outside.installationId}
        appKey={app.key}
        appName={app.name}
      />
      <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
        {app.notice}
      </Text>
    </VStack>
  )
}
