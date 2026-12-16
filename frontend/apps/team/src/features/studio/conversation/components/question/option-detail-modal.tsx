import { Box } from '@chakra-ui/react'
import type { AskedOption } from '@blacksmith/common'
import { Badge, Dialog, Flex, Markdown, Text } from '@blacksmith/ui-kit'
import { PROSE_SX } from '../../utils/prose-markdown'
import { recommendedLabel } from '../../utils/recommended-label'
import { OptionPreview } from './option-preview'

interface Props {
  option: AskedOption
  isOpen: boolean
  onClose: () => void
}

/** One option whole: its name, what it means and costs, and its preview. */
export function OptionDetailModal({ option, isOpen, onClose }: Props) {
  const { name, isRecommended } = recommendedLabel(option.label)
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size={option.preview ? '2xl' : 'md'}
      title={
        <Flex align="center" gap="sm" wrap="wrap">
          <Text as="span" fontSize="15px" fontWeight={600} color="ink">
            {name}
          </Text>
          {isRecommended && <Badge intent="success">Recommended</Badge>}
        </Flex>
      }
    >
      <Flex direction="column" gap="md" pb="sm">
        {option.description && (
          <Box fontSize="13.5px" lineHeight="1.65" color="ink.muted">
            <Markdown sx={PROSE_SX}>{option.description}</Markdown>
          </Box>
        )}
        {option.preview && <OptionPreview preview={option.preview} maxH="420px" />}
      </Flex>
    </Dialog>
  )
}
