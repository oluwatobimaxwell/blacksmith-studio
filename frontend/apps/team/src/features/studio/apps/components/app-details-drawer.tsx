import { HStack } from '@chakra-ui/react'
import { Alert, Button, DrawerPanel, Skeleton, Text } from '@blacksmith/ui-kit'
import type { StudioBranch } from '../../utils/studio-branch'
import { useAppDetailsDrawer } from '../hooks/use-app-details-drawer'
import { APP_MANIFEST } from '../utils/app-details'
import { AppDetailsFields } from './app-details-fields'

interface Props {
  work: StudioBranch
  appId: string
  isOpen: boolean
  onClose: () => void
}

/** An app's details, from its floating bar: what it is, its line in Studio's menu and its links, saved into its
 *  manifest on the chat's machine, to go out with the app's next version. */
export function AppDetailsDrawer({ work, appId, isOpen, onClose }: Props) {
  const drawer = useAppDetailsDrawer(work, appId, isOpen, onClose)
  const { facts } = drawer
  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={drawer.close}
      title="App details"
      subtitle={facts ? `${facts.id} · ${facts.version}` : undefined}
      size="sm"
      footer={
        <HStack justify="space-between" spacing="sm" w="full">
          <Text fontSize="13px" color="ink.muted" noOfLines={1}>
            Saved to {APP_MANIFEST}
          </Text>
          <HStack spacing="xs">
            <Button size="sm" variant="subtle" onClick={drawer.close}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={drawer.save}
              isLoading={drawer.isSaving}
              isDisabled={!drawer.isDirty || Boolean(drawer.blocked)}
            >
              Save
            </Button>
          </HStack>
        </HStack>
      }
    >
      {drawer.conflict && (
        <Alert intent="warning" mb="lg">
          <HStack justify="space-between" w="full" spacing="sm">
            <Text fontSize="14px">The manifest changed on the machine since you opened it.</Text>
            <HStack spacing="xs">
              <Button size="xs" variant="subtle" onClick={drawer.conflict.takeTheirs}>
                Use theirs
              </Button>
              <Button size="xs" variant="secondary" onClick={drawer.conflict.keepMine}>
                Keep mine
              </Button>
            </HStack>
          </HStack>
        </Alert>
      )}
      {drawer.blocked ? (
        <Text variant="muted">{drawer.blocked}</Text>
      ) : drawer.isLoading ? (
        <Skeleton h="420px" borderRadius="md" />
      ) : (
        <AppDetailsFields drawer={drawer} />
      )}
    </DrawerPanel>
  )
}
