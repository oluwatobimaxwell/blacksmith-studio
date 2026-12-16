import pluralize from 'pluralize'
import { Boxes, Database, HardDrive } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { Button, ConfirmModal, EmptyState, Flex, formatBytes, SettingsCard, Skeleton, Text } from '@blacksmith/ui-kit'
import { useMachineDiskTab } from '../hooks/use-machine-disk-tab'
import { DiskPartsTable } from './disk-parts-table'
import { DiskSummary } from './disk-summary'
import { DiskVolumesTable } from './disk-volumes-table'

/** A server's disk: how full it is and what could go, then two tables to tick from, what comes back when needed and
 *  each unused volume, whose data is gone once deleted and so is confirmed by name; what is ticked freed from the foot. */
export function MachineDiskTab({ machine }: { machine: Machine }) {
  const tab = useMachineDiskTab(machine)
  const { survey, disk } = tab
  if (tab.isLoading) return <Skeleton h="240px" borderRadius="md" />
  if (!survey || !disk) {
    return (
      <EmptyState
        icon={<HardDrive size={22} aria-hidden />}
        title={tab.isWorking ? 'Looking at the disk' : 'Not looked at yet'}
        description={
          tab.isOnline
            ? 'What Docker takes up on this server, and what could go.'
            : 'The server is offline, so its disk cannot be read now.'
        }
        action={
          tab.isOnline &&
          !tab.isWorking && (
            <Button size="sm" variant="secondary" onClick={tab.look}>
              Look at the disk
            </Button>
          )
        }
      />
    )
  }
  return (
    <VStack align="stretch" spacing="lg">
      <SettingsCard icon={<HardDrive size={16} aria-hidden />} title="Disk">
        <DiskSummary machine={machine} disk={disk} canLook={tab.isOnline && !tab.isWorking} onLook={tab.look} />
      </SettingsCard>
      <SettingsCard
        icon={<Boxes size={16} aria-hidden />}
        title="Comes back when needed"
        description="Pulled or built again the next time a deploy needs it."
      >
        <DiskPartsTable survey={survey} tab={tab} />
      </SettingsCard>
      <SettingsCard
        icon={<Database size={16} aria-hidden />}
        title={`Unused volumes · ${survey.volumes.length}`}
        description="No container uses these now. Their data is gone once deleted, so tick only what you are sure of."
      >
        {survey.volumes.length === 0 ? (
          <Text fontSize="12.5px" color="ink.muted">
            Every volume on this server is in use.
          </Text>
        ) : (
          <DiskVolumesTable volumes={survey.volumes} tab={tab} />
        )}
      </SettingsCard>
      <Flex
        position="sticky"
        bottom={0}
        align="center"
        justify="space-between"
        gap="md"
        px="lg"
        py="sm"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="surface.raised"
        boxShadow="md"
      >
        <Text fontSize="13px" color="ink.muted">
          {tab.chosenBytes ? `${formatBytes(tab.chosenBytes)} chosen` : 'Nothing chosen'}
          {tab.choices.volumes.length > 0 &&
            `, with ${pluralize('volume', tab.choices.volumes.length, true)} to delete`}
        </Text>
        <Button
          variant="primary"
          size="sm"
          onClick={tab.ask}
          isDisabled={!tab.canFree}
          isLoading={disk.working === 'cleaning'}
        >
          {tab.chosenBytes ? `Free ${formatBytes(tab.chosenBytes)}` : 'Free space'}
        </Button>
      </Flex>
      <ConfirmModal
        isOpen={tab.confirm.isOpen}
        onClose={tab.confirm.onClose}
        onConfirm={tab.free}
        title={`Delete ${pluralize('volume', tab.choices.volumes.length, true)}?`}
        description={`${tab.choices.volumes.join(', ')}: their data is deleted from ${machine.name} and cannot be had back. The rest you ticked is freed as well.`}
        confirmLabel="Delete and free"
        intent="danger"
      />
    </VStack>
  )
}
