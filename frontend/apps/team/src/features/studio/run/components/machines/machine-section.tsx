import { Server } from 'lucide-react'
import type { SandboxMachine } from '@blacksmith/api'
import type { ChatTarget } from '@/api/hooks/chat'
import { DetailRow } from '../../../screen/components/details/detail-row'
import { DetailRows } from '../../../screen/components/details/detail-rows'
import { DetailSection } from '../../../screen/components/details/detail-section'
import { MachineState } from './machine-state'
import { useMachinesFooter } from '../../hooks/use-machines-footer'
import { machineCopy, machineName } from '../../utils/machine-copy'
import { MachineDetailModal } from './machine-detail-modal'

interface Props {
  machines: SandboxMachine[]
  /** The chat, when the reader may rebuild its sandbox from the machine's details. */
  rebuild?: ChatTarget
}

/** Where the work runs: its latest machine and how it stands, opening to its details. */
export function MachineSection({ machines, rebuild }: Props) {
  const footer = useMachinesFooter(machines)
  const latest = footer.latest
  const copy = latest ? machineCopy(latest) : null
  return (
    <DetailSection id="machine" label="Agent computer" summary={copy ? <MachineState copy={copy} /> : 'None yet'}>
      <DetailRows>
        {latest && copy ? (
          <DetailRow
            icon={<Server size={15} />}
            isMono
            label="Agent computer details"
            onClick={footer.open}
            meta={<MachineState copy={copy} />}
          >
            {machineName(latest)}
          </DetailRow>
        ) : (
          <DetailRow icon={<Server size={15} />} isMuted>
            No agent computer yet
          </DetailRow>
        )}
      </DetailRows>
      <MachineDetailModal machine={footer.isOpen ? latest : null} onClose={footer.close} rebuild={rebuild} />
    </DetailSection>
  )
}
