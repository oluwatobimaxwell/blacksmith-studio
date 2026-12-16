import { Flex, Text } from '@blacksmith/ui-kit'

const QUIET = {
  bg: 'surface.subtle',
  color: 'ink.muted',
  border: '0.5px solid',
  borderColor: 'border.subtle',
  borderRadius: '7px',
  fontWeight: 600,
} as const

interface InitialsMarkProps {
  /** One or two characters — initials, or a focus's short code. */
  text: string
  size: string
  fontSize: string
  /** A quiet, neutral chip, for a list of many beside the one that stands out. */
  isQuiet?: boolean
}

/**
 * The inverted square chip used to stand for a scope: dark in light
 * mode, light in dark mode, so the mark reads as its own object against
 * the surface behind it rather than as text on it.
 *
 * One definition because the project switcher and the curriculum's focus
 * switcher sit side by side in the same rail slot — when this was a copy
 * per switcher, "matching anatomy" was enforced only by a comment, and a
 * token change would have left the two visibly different.
 */
export function InitialsMark({ text, size, fontSize, isQuiet = false }: InitialsMarkProps) {
  return (
    <Flex
      w={size}
      h={size}
      align="center"
      justify="center"
      layerStyle={isQuiet ? undefined : 'initialsMark'}
      {...(isQuiet ? QUIET : {})}
      flexShrink={0}
    >
      <Text
        as="span"
        fontFamily="inherit"
        fontSize={fontSize}
        fontWeight="inherit"
        letterSpacing="-0.01em"
        lineHeight="1"
        color="inherit"
      >
        {text}
      </Text>
    </Flex>
  )
}
