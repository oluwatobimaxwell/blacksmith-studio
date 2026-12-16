import { Bot } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { CopyableCode } from '@blacksmith/common/copyable-code'
import { Button, DrawerPanel, Flex, Text } from '@blacksmith/ui-kit'
import type { SnipSetup } from '../../hooks/use-snip-setup'
import { snipScriptTag, snipScriptTagAllowing } from '../../utils/snip-setup'
import { CopyPromptButton } from './copy-prompt-button'
import { SnipSetupStep } from './snip-setup-step'

/** How to let the Design page pick and snip the site: the script tag to add, where, and how to check it; or asking
 *  the teammate to add it. */
export function SnipSetupDrawer({ setup }: { setup: SnipSetup }) {
  return (
    <DrawerPanel
      isOpen={setup.isOpen}
      onClose={setup.close}
      size="sm"
      eyebrow="Design"
      title="Pick and snip on your site"
      subtitle="One script on the test environment lets you pick an element on the page and snip it, without sharing your tab."
      footer={
        <Flex direction="column" gap="sm" w="full">
          {setup.teammateName && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Bot size={14} aria-hidden />}
              onClick={setup.ask}
              isLoading={setup.isAsking}
            >
              Ask {setup.teammateName} to set it up
            </Button>
          )}
          <CopyPromptButton prompt={setup.prompt} />
        </Flex>
      }
    >
      <VStack align="stretch" spacing="lg">
        <SnipSetupStep number={1} title="Add the script to the test environment">
          <Text variant="muted" fontSize="13px">
            Once, on every page: in the HTML head, or in a single-page app's shell (index.html or its root layout).
          </Text>
          <CopyableCode code={snipScriptTag(setup.origin)} label="Copy the tag" />
        </SnipSetupStep>
        <SnipSetupStep number={2} title="Keep it off production">
          <Text variant="muted" fontSize="13px">
            Load it only where the site is reviewed. It does nothing outside this page and answers no other site, but
            production has no use for it.
          </Text>
        </SnipSetupStep>
        <SnipSetupStep number={3} title="Deploy, then reload this page">
          <Text variant="muted" fontSize="13px">
            Once it is live, Pick and Snip show on the bar. If the site sends a Content-Security-Policy, add this
            studio's address to its script-src.
          </Text>
        </SnipSetupStep>
        <SnipSetupStep title="Reviewing from another address?">
          <Text variant="muted" fontSize="13px">
            A studio on your own machine needs naming on the tag too.
          </Text>
          <CopyableCode code={snipScriptTagAllowing(setup.origin, 'http://localhost:5173')} label="Copy the tag" />
        </SnipSetupStep>
      </VStack>
    </DrawerPanel>
  )
}
