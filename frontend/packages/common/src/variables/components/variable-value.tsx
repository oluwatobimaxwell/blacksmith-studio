import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import type { ResolvedVariable } from '@blacksmith/api'
import { CopyButton, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { copiedValue } from '../utils/copied-value'
import { VALUE_MASK } from '../utils/value-mask'
import { ResolvedValue } from './resolved-value'

interface Props {
  /** None for a sensitive value, which never reaches the browser. */
  value: string | null
  isSecret: boolean
  /** Shown instead, when there is no value yet and it is not a secret. */
  emptyLabel?: string
  /** What it resolves to, for a value with references: on the same line, shown and hidden with it. */
  resolved?: ResolvedVariable | null
}

/** A value hidden until asked for, with what it resolves to after it; a sensitive one, never. One toggle shows both,
 *  and the copy takes what its deploy writes. */
export function VariableValue({ value, isSecret, emptyLabel, resolved }: Props) {
  const [isShown, setShown] = useState(false)

  if (isSecret) {
    return (
      <Text variant="mono" fontSize="12.5px" color="ink.faint">
        {VALUE_MASK}
      </Text>
    )
  }
  if (value === null) {
    return (
      <Text fontSize="12.5px" color="ink.faint">
        {emptyLabel}
      </Text>
    )
  }

  return (
    <HStack spacing="xs" minW={0}>
      <Text
        variant="mono"
        fontSize="12.5px"
        color="ink.muted"
        noOfLines={1}
        wordBreak="break-all"
        flexShrink={resolved ? 0 : 1}
        maxW={resolved ? '50%' : undefined}
      >
        {isShown ? value || '(empty)' : VALUE_MASK}
      </Text>
      {resolved && <ResolvedValue resolved={resolved} isShown={isShown} />}
      <Tooltip label={isShown ? 'Hide value' : 'Show value'} openDelay={200}>
        <IconButton
          aria-label={isShown ? 'Hide value' : 'Show value'}
          size="xs"
          variant="ghost"
          color="ink.faint"
          onClick={() => setShown(!isShown)}
          icon={isShown ? <EyeOff size={13} aria-hidden /> : <Eye size={13} aria-hidden />}
        />
      </Tooltip>
      {isShown && <CopyButton value={copiedValue(value, resolved)} label="Copy value" />}
    </HStack>
  )
}
