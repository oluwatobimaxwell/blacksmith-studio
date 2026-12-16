import { X } from 'lucide-react'
import { Box, Wrap, WrapItem } from '@chakra-ui/react'
import { AttachmentTile, IconButton } from '@blacksmith/ui-kit'
import type { QaEvidence } from '@blacksmith/api'
import { storedFileAttachment } from '@blacksmith/common/utils'

interface Props {
  evidence: QaEvidence[]
  /** Taking a file back off the standing failure; left out, there is no control. */
  onRemove?: (evidenceId: string) => void
  isRemoving?: boolean
}

/** Evidence of a failure: images as thumbnails, the rest as cards, each opening in the viewer. */
export function QaEvidenceList({ evidence, onRemove, isRemoving = false }: Props) {
  return (
    <Wrap spacing="sm">
      {evidence.map((item) => (
        <WrapItem key={item.id}>
          <Box position="relative">
            <AttachmentTile attachment={storedFileAttachment(item)} isOwn={false} />
            {onRemove && (
              <IconButton
                size="xs"
                variant="subtle"
                position="absolute"
                top="4px"
                right="4px"
                borderRadius="full"
                bg="surface.canvas"
                icon={<X size={12} />}
                aria-label={`Remove ${item.original_name}`}
                onClick={() => onRemove(item.id)}
                isDisabled={isRemoving}
              />
            )}
          </Box>
        </WrapItem>
      ))}
    </Wrap>
  )
}
