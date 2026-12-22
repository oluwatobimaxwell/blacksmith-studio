import { HStack } from '@chakra-ui/react'
import { ScanNowButton } from '@/features/security'
import type { FixSelection } from '../hooks'
import { SelectFixesButton } from './select-fixes-button'

interface Props {
  selection: FixSelection
  isScanning: boolean
  onScanNow: () => void
}

/** At the security page's head: Select, to pick fixes, and Scan now, its main button. */
export function SecurityHeadActions({ selection, isScanning, onScanNow }: Props) {
  return (
    <HStack spacing="sm">
      <SelectFixesButton selection={selection} />
      <ScanNowButton isScanning={isScanning} onScanNow={onScanNow} />
    </HStack>
  )
}
