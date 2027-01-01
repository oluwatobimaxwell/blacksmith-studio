import { Box, HStack, VStack } from '@chakra-ui/react'
import { SELF_HOST_URL } from '@blacksmith/common'
import { Badge, Button, Dialog, Divider } from '@blacksmith/ui-kit'
import { ExternalLinkButton } from '@/shared/components/external-link-button'
import { SandboxWay } from './sandbox-way'
import { SettingLine } from './setting-line'

interface Props {
  isOpen: boolean
  onClose: () => void
  /** The most one workspace may have now. */
  allowance: number
}

/** Getting more sandboxes: on your own server the limit is yours, and machines of a workspace's own on Studio are
 *  still to come. */
export function AddSandboxesDialog({ isOpen, onClose, allowance }: Props) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="More agent computers"
      description={`A workspace runs up to ${allowance} at once.`}
      size="md"
      footer={
        <HStack spacing="sm">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <ExternalLinkButton href={SELF_HOST_URL} variant="primary">
            Self-hosting guide
          </ExternalLinkButton>
        </HStack>
      }
    >
      <VStack align="stretch" spacing="lg">
        <SandboxWay
          title="Host Studio yourself"
          body="Set the limit yourself. A bigger machine runs more: about one agent computer for every 7 GB of memory."
        >
          <Box>
            <SettingLine name="WORKSPACE_MAX_SANDBOXES" meaning="Most per workspace" value={allowance} />
            <Divider />
            <SettingLine name="MAX_SANDBOXES" meaning="Most per machine" />
          </Box>
        </SandboxWay>
        <Divider />
        <SandboxWay
          title="On Studio"
          mark={
            <Badge intent="neutral" size="sm">
              Coming soon
            </Badge>
          }
          body="Add machines of your workspace's own."
        />
      </VStack>
    </Dialog>
  )
}
