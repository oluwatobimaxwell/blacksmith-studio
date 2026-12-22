import { HStack } from '@chakra-ui/react'
import { LiveDot, Text } from '@blacksmith/ui-kit'
import type { PreviewStatus } from '../utils'

interface Props {
  status: Pick<PreviewStatus, 'label' | 'dot'>
  /** On the page beside a title: the dot and the words alone, no chip round them. */
  isPlain?: boolean
}

/** A status, the same wherever it shows: a preview's, the codebase's beside it on the sidebar card, and a deploy's
 *  or an environment's beside its title on the page. */
export function StatusPill({ status, isPlain = false }: Props) {
  const chip = isPlain
    ? {}
    : {
        px: 'sm',
        py: '2px',
        borderRadius: 'full',
        border: '1px solid',
        borderColor: 'border.subtle',
        bg: 'surface.subtle',
      }
  return (
    <HStack as="span" spacing="6px" flexShrink={0} w="fit-content" {...chip}>
      {status.dot && <LiveDot intent={status.dot} size="sm" />}
      <Text
        as="span"
        fontSize={isPlain ? '13px' : '11.5px'}
        fontWeight={isPlain ? 400 : 500}
        color="ink.muted"
        lineHeight="short"
        whiteSpace="nowrap"
      >
        {status.label}
      </Text>
    </HStack>
  )
}
