import { useMemo } from 'react'
import { Text } from '@blacksmith/ui-kit'
import { LOG_TOKEN_COLORS } from './log-colors'
import { logTokens } from './log-tokens'

/** A log message with the parts a reader looks for in colour: its level, a request's method and status, quoted
 *  strings, addresses and numbers. */
export function LogLineText({ message }: { message: string }) {
  const tokens = useMemo(() => logTokens(message), [message])
  return (
    <Text
      as="span"
      fontFamily="mono"
      fontSize="12px"
      color={LOG_TOKEN_COLORS.plain}
      whiteSpace="pre-wrap"
      wordBreak="break-word"
    >
      {tokens.map((token, index) =>
        token.kind === 'plain' ? (
          token.text
        ) : (
          <Text
            as="span"
            key={index}
            fontFamily="inherit"
            fontSize="inherit"
            color={LOG_TOKEN_COLORS[token.kind]}
            fontWeight={token.kind.startsWith('level-') ? 600 : undefined}
          >
            {token.text}
          </Text>
        ),
      )}
    </Text>
  )
}
