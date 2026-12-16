import { Compass, Github, Rocket, Settings } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { Flex, Heading, Text } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { ContactStrip } from './components/contact-strip'
import { QuickLinkCard } from './components/quick-link-card'
import { useHelpPage, useReplayTour } from './hooks'
import { BRAND_NAME } from '@/shared/brand'

const SUPPORT_EMAIL = 'hello@blacksmithexp.dev'

export default function HelpPage() {
  const location = useLocation()
  const { emName } = useHelpPage()
  const tour = useReplayTour()
  return (
    <Flex direction="column" gap="xxl" w="full" maxW="820px" mx="auto">
      <Flex direction="column" gap="sm">
        <Heading as="h1" size="xl" lineHeight="1.15">
          How can we help?
        </Heading>
        <Text fontSize="15px" color="ink.muted" lineHeight="1.55" maxW="56ch">
          Find your way around {BRAND_NAME} or reach the team directly. Most things you'll bump into early have a home
          below.
        </Text>
      </Flex>

      <Flex direction="column" gap="md">
        <Text variant="eyebrow">Quick links</Text>
        <Flex gap="md" wrap="wrap">
          <QuickLinkCard
            icon={Compass}
            title="Show me around"
            description="Runs the walkthrough again next time you open a project."
            onClick={tour.replay}
            isDisabled={tour.isPending}
          />
          <QuickLinkCard
            icon={Rocket}
            title="Start a project"
            description={`Pick a starter or link an existing repo. ${emName} walks you through the first conversation from there.`}
            to="/"
          />
          <QuickLinkCard
            icon={Github}
            title="Connect GitHub"
            description="How the reviewer App works, where its credentials live, and how to disconnect or reset setup."
            to={Path.SettingsIntegrations}
            state={{ backgroundLocation: location }}
          />
          <QuickLinkCard
            icon={Settings}
            title="Account & identity"
            description="Change your name, password, and theme."
            to={Path.SettingsAccount}
            state={{ backgroundLocation: location }}
          />
        </Flex>
      </Flex>

      <ContactStrip email={SUPPORT_EMAIL} />
    </Flex>
  )
}
