import type { ReactNode } from 'react'
import { Maximize2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { AskedOption } from '@blacksmith/common'
import { Flex, IconButton, Markdown, Text, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { RadioRow } from '../../../components/tiles/radio-row'
import { PROSE_SX } from '../../utils/prose-markdown'
import { OptionDetailModal } from './option-detail-modal'

interface Props {
  option: AskedOption
  /** Its radio or checkbox while the question is open; its mark once answered. */
  control: ReactNode
  isPickable: boolean
  isLit: boolean
  /** Another option was chosen. */
  isFaded?: boolean
}

/** One option of a question, a flush row of its card while open and a rounded one on a step's rail once answered: its
 *  label and two lines of what it means. Opening it, on hover, shows it whole with its preview. */
export function OptionRow({ option, control, isPickable, isLit, isFaded = false }: Props) {
  const detail = useDisclosure()
  return (
    <RadioRow isPickable={isPickable} isLit={isLit} isFaded={isFaded} align="flex-start">
      <Box pt="2px" flexShrink={0}>
        {control}
      </Box>
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Text as="span" fontSize="13.5px" color="ink" lineHeight="1.45">
          {option.label}
        </Text>
        {option.description && (
          <Box fontSize="12.5px" color="ink.muted" lineHeight="1.5" noOfLines={2}>
            <Markdown sx={{ ...PROSE_SX, '& p': { mb: 0, display: 'inline' } }}>{option.description}</Markdown>
          </Box>
        )}
      </Flex>
      <Tooltip label="Open this option" placement="top">
        <IconButton
          aria-label={`Open ${option.label}`}
          icon={<Maximize2 size={12} />}
          variant="ghost"
          size="xs"
          mt="-2px"
          color="ink.faint"
          opacity={0}
          _groupHover={{ opacity: 1 }}
          _focusVisible={{ opacity: 1 }}
          _hover={{ color: 'ink', bg: 'surface.raised' }}
          flexShrink={0}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            detail.onOpen()
          }}
        />
      </Tooltip>
      <OptionDetailModal option={option} isOpen={detail.isOpen} onClose={detail.onClose} />
    </RadioRow>
  )
}
