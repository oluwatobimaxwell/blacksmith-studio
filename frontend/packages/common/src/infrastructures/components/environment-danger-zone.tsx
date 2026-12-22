import { ArrowRightLeft, Check, Trash2, X } from 'lucide-react'
import { Box, HStack, SimpleGrid, VStack } from '@chakra-ui/react'
import { Button, ConfirmModal, SettingsCard, Text } from '@blacksmith/ui-kit'
import type { RemoveEnvironmentModel } from '../hooks/use-remove-environment'
import { RemovalChecklist } from './removal-checklist'
import { RemovalList } from './removal-list'

/** Removing the environment: what goes with it and what stays, where the project's deploys of its type go after, and
 *  its name typed to confirm. */
export function EnvironmentDangerZone({ name, removing }: { name: string; removing: RemoveEnvironmentModel }) {
  const effects = removing.effects
  return (
    <>
      <SettingsCard
        isOnPage
        tone="danger"
        icon={<Trash2 size={16} aria-hidden />}
        title="Remove this environment"
        description="It cannot be undone, and a new one starts from the project's settings again."
        footer={
          <>
            <Text fontSize="12.5px" color="ink.muted">
              You tick each thing it takes with it to confirm.
            </Text>
            <Button
              size="sm"
              variant="danger"
              leftIcon={<Trash2 size={13} aria-hidden />}
              onClick={removing.confirm.onOpen}
            >
              Remove {name}
            </Button>
          </>
        }
      >
        {effects && (
          <VStack align="stretch" spacing="lg">
            <SimpleGrid columns={{ base: 1, md: effects.stays.length > 0 ? 2 : 1 }} spacing="lg">
              <RemovalList title="Goes with it" icon={<X size={13} aria-hidden />} tone="danger" items={effects.goes} />
              {effects.stays.length > 0 && (
                <RemovalList title="Stays" icon={<Check size={13} aria-hidden />} tone="muted" items={effects.stays} />
              )}
            </SimpleGrid>
            {effects.deploys && (
              <HStack spacing="sm" align="flex-start" px="md" py="sm" borderRadius="md" bg="surface.subtle">
                <Box pt="2px" flexShrink={0}>
                  <ArrowRightLeft size={14} aria-hidden />
                </Box>
                <Text fontSize="13px" color="ink">
                  {effects.deploys}
                </Text>
              </HStack>
            )}
          </VStack>
        )}
      </SettingsCard>
      <ConfirmModal
        isOpen={removing.confirm.isOpen}
        onClose={removing.confirm.onClose}
        onConfirm={removing.remove}
        title={`Remove ${name}?`}
        description={
          <VStack align="stretch" spacing="md">
            <Text fontSize="13px" color="ink.muted">
              This cannot be undone. Tick each one to say you know it goes.
            </Text>
            <RemovalChecklist items={effects?.toConfirm ?? []} ticked={removing.ticked} register={removing.register} />
          </VStack>
        }
        confirmLabel="Remove"
        intent="danger"
        isLoading={removing.isRemoving}
        isConfirmDisabled={!removing.canRemove}
      />
    </>
  )
}
