import { Box } from '@chakra-ui/react'
import { useChatQaCase, type ChatTarget } from '@/api/hooks/chat'
import { QaCaseNav } from '@/shared/components/qa-checklist'

interface Props {
  target: ChatTarget
  caseId: string
  onOpenCase: (caseId: string) => void
}

/** Previous and next through the checklist, in the foot of the case's drawer, the whole width. */
export function StudioQaCaseNav({ target, caseId, onOpenCase }: Props) {
  const { qaCase } = useChatQaCase(target, caseId)
  if (!qaCase) return null
  return (
    <Box flexShrink={0} w="full">
      <QaCaseNav record={qaCase} onSelectCase={onOpenCase} />
    </Box>
  )
}
