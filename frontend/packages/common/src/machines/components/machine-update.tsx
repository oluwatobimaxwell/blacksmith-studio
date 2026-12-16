import { RefreshCw } from 'lucide-react'
import type { Machine } from '@blacksmith/api'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import { CopyableCode } from '../../copyable-code'
import { DrawerSection } from './drawer-section'

interface Props {
  machine: Machine
  onUpdate: (machine: Machine) => void
  isUpdating: boolean
}

/** For a machine on an older Blacksmith Experience: it updates itself between deploys, or now on asking; the command
 *  is for one too old to, and the fallback for any. */
export function MachineUpdate({ machine, onUpdate, isUpdating }: Props) {
  return (
    <DrawerSection title="Update it">
      {machine.updates_itself ? (
        <>
          <Text fontSize="13px" color="ink.muted">
            It updates itself to the latest between deploys, and reconnects as this same server; what runs on it keeps
            running. Update it now rather than wait.
          </Text>
          <Flex>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<RefreshCw size={14} aria-hidden />}
              isLoading={isUpdating}
              onClick={() => onUpdate(machine)}
            >
              Update now
            </Button>
          </Flex>
          <Text fontSize="12.5px" color="ink.faint">
            If it does not update, run this on the server instead.
          </Text>
        </>
      ) : (
        <Text fontSize="13px" color="ink.muted">
          This version cannot update itself. Run this on the server once, as root or a user who can use Docker; from
          then on it keeps itself up to date. What runs on it keeps running.
        </Text>
      )}
      <CopyableCode code={machine.update_command} label="Copy the command" />
    </DrawerSection>
  )
}
