import { Plus } from 'lucide-react'
import { Flex, VStack } from '@chakra-ui/react'
import { Button, DrawerPanel, Skeleton, Text } from '@blacksmith/ui-kit'
import { useDisciplinesDrawer } from '../hooks'
import { BuiltInDisciplineSwitch } from './built-in-discipline-switch'
import { CustomDisciplineMenu } from './custom-discipline-menu'
import { DeleteDisciplineModal } from './delete-discipline-modal'
import { DisciplineDialog } from './discipline-dialog'
import { DisciplinesGroup } from './disciplines-group'

interface Props {
  workspaceId: string
  isOpen: boolean
  onClose: () => void
}

/** The disciplines people pick when they join a project, managed beside the members: the workspace's own, and the built-in
 *  ones it offers. */
export function DisciplinesDrawer({ workspaceId, isOpen, onClose }: Props) {
  const drawer = useDisciplinesDrawer(workspaceId)
  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      maxW="460px"
      title="Disciplines"
      subtitle="What people do on your projects. They pick one when they join, and the agents hand code tickets only to disciplines on the code."
      footer={
        <Flex justify="flex-end" w="full">
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} aria-hidden />} onClick={drawer.form.openNew}>
            Add discipline
          </Button>
        </Flex>
      }
    >
      {drawer.isLoading ? (
        <VStack align="stretch" spacing="sm">
          <Skeleton h="56px" borderRadius="lg" />
          <Skeleton h="56px" borderRadius="lg" />
          <Skeleton h="56px" borderRadius="lg" />
        </VStack>
      ) : (
        <VStack align="stretch" spacing="xl">
          <DisciplinesGroup
            title="Your disciplines"
            disciplines={drawer.custom}
            empty={
              <Text variant="muted" fontSize="13px">
                None yet. Add one for work the built-in disciplines don't cover.
              </Text>
            }
            control={(discipline) => (
              <CustomDisciplineMenu discipline={discipline} form={drawer.form} actions={drawer.actions} />
            )}
          />
          <DisciplinesGroup
            title="Built-in"
            disciplines={drawer.builtIn}
            control={(discipline) => <BuiltInDisciplineSwitch discipline={discipline} actions={drawer.actions} />}
          />
          <Text variant="muted" fontSize="12px">
            Turning a built-in discipline off stops it being offered. People who hold it keep it.
          </Text>
        </VStack>
      )}
      <DisciplineDialog form={drawer.form} />
      <DeleteDisciplineModal actions={drawer.actions} fallbackLabel={drawer.fallbackLabel} />
    </DrawerPanel>
  )
}
