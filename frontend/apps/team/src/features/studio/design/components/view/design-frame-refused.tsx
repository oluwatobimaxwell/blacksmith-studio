import { ExternalLink, ShieldOff } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, EmptyStateIcon, Flex, Heading, Text } from '@blacksmith/ui-kit'
import { frameAllowPrompt, frameAllowSnippets } from '../../utils/frame-ancestors'
import { CopyPromptButton } from './copy-prompt-button'
import { FixPreviewButton } from './fix-preview-button'
import { FrameAllowSnippets } from './frame-allow-snippets'

/** The test environment forbids being shown inside another site: the teammate offered to fix it; the code its server
 *  needs to show it here, and until then opening it in a tab of its own; or a prompt that has a coding agent make the
 *  change. It has to be a header the server sends: browsers ignore it in the page's HTML. */
export function DesignFrameRefused({ address }: { address: string }) {
  return (
    <Flex flex={1} minH={0} overflowY="auto" justify="center" p="xl">
      <VStack align="stretch" spacing="md" maxW="520px" w="full" my="auto">
        <VStack spacing="xs">
          <EmptyStateIcon>
            <ShieldOff />
          </EmptyStateIcon>
          <Heading size="sm" textAlign="center">
            This site can't be shown here yet
          </Heading>
          <Text variant="muted" fontSize="13px" textAlign="center">
            It tells browsers not to show it inside other sites. The agent can change that on this branch and deploy it,
            or add this to its server yourself.
          </Text>
          <FixPreviewButton />
        </VStack>
        <FrameAllowSnippets snippets={frameAllowSnippets(window.location.origin)} />
        <CopyPromptButton prompt={frameAllowPrompt(window.location.origin, address)} />
        <Flex align="center" justify="space-between" gap="sm">
          <Text fontSize="12px" color="ink.faint">
            Test environments only. Shown here within ten minutes.
          </Text>
          <Button
            as="a"
            href={address}
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="subtle"
            rightIcon={<ExternalLink size={13} aria-hidden />}
          >
            Open in a new tab
          </Button>
        </Flex>
      </VStack>
    </Flex>
  )
}
