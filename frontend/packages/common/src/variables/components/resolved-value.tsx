import { ArrowRight, TriangleAlert } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import type { ResolvedVariable } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { VALUE_MASK } from '../utils/value-mask'

interface Props {
  resolved: ResolvedVariable
  /** Shown with the value as written, or both kept out of sight. */
  isShown: boolean
}

/** After a value with references, on its line: what its deploy writes, out of sight while the value is; that it uses
 *  a secret and so is never shown; or why it cannot be resolved, in full on hover. */
export function ResolvedValue({ resolved, isShown }: Props) {
  if (resolved.problem) {
    return (
      <HStack spacing="4px" color="warning" minW={0} title={resolved.problem}>
        <TriangleAlert size={12} aria-hidden style={{ flexShrink: 0 }} />
        <Text fontSize="11.5px" color="inherit" noOfLines={1}>
          {resolved.problem}
        </Text>
      </HStack>
    )
  }
  return (
    <HStack spacing="6px" color="ink.faint" minW={0} aria-label="Resolves to">
      <ArrowRight size={12} aria-hidden style={{ flexShrink: 0 }} />
      {resolved.is_hidden ? (
        <Text
          fontSize="11.5px"
          color="inherit"
          noOfLines={1}
          title="Uses a secret, so what it resolves to is never shown."
        >
          Uses a secret, so what it resolves to is never shown.
        </Text>
      ) : (
        <Text variant="mono" fontSize="12.5px" color="ink.muted" noOfLines={1} wordBreak="break-all">
          {isShown ? resolved.value || '(empty)' : VALUE_MASK}
        </Text>
      )}
    </HStack>
  )
}
