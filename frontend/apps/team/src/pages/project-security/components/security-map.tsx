import { Box } from '@chakra-ui/react'
import { SecurityScanner } from '@/features/security'
import type { useSecurityCenter } from '../hooks'

type Center = ReturnType<typeof useSecurityCenter>

/** The Map tab: the project as a radar, each threat a blip in the folder it was found in; picking a place narrows the
 *  threats under it. */
export function SecurityMap({ center }: { center: Center }) {
  if (!center.overview || !center.grade) return null
  return (
    <Box h="520px" display="flex" borderWidth="1px" borderColor="border.subtle" borderRadius="xl" overflow="hidden">
      <SecurityScanner
        overview={center.overview}
        grade={center.grade}
        radar={center.radar}
        isScanning={center.isScanning}
        onScanNow={center.scanNow}
        picked={center.place}
        onPick={center.pick}
        minH="0"
        isBare
      />
    </Box>
  )
}
