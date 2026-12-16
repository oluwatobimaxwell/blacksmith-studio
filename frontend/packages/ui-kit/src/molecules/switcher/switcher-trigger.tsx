import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronsUpDown } from 'lucide-react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export type SwitcherTriggerTone = 'light' | 'dark'

export interface SwitcherTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'name'> {
  /** Small uppercase label above the name — e.g. "Organization",
   *  "Project". Reads as the scope kind so the user knows what they
   *  can switch between. */
  eyebrow: ReactNode
  /** Currently selected scope's display name. */
  name: ReactNode
  /** Visual tone. `light` is the default — neutral surfaces, cards,
   *  light sidebars. `dark` is for nav rails painted with
   *  `surface.rail` and white-on-dark text. */
  tone?: SwitcherTriggerTone
  /** Optional leading slot (icon, logo, dot) rendered before the
   *  text block. */
  leading?: ReactNode
}

interface ToneTokens {
  bg: string
  border: string
  hoverBg: string
  hoverBorder: string
  eyebrow: string
  name: string
  chevron: string
}

const TONES: Record<SwitcherTriggerTone, ToneTokens> = {
  light: {
    bg: 'surface.paper',
    border: 'border.subtle',
    hoverBg: 'surface.hover',
    hoverBorder: 'border.line',
    eyebrow: 'ink.faint',
    name: 'ink',
    chevron: 'ink.muted',
  },
  dark: {
    bg: 'whiteAlpha.50',
    border: 'whiteAlpha.100',
    hoverBg: 'whiteAlpha.100',
    hoverBorder: 'whiteAlpha.200',
    eyebrow: 'slate.400',
    name: 'white',
    chevron: 'slate.400',
  },
}

/**
 * Companion pill trigger for {@link Switcher}. Renders an eyebrow +
 * name + chevron in a contained pill — `light` for cards / settings
 * rails, `dark` for nav rails on `surface.rail`. Pair with
 * `Switcher`'s `trigger` prop.
 *
 *   <Switcher
 *     trigger={<SwitcherTrigger eyebrow="Project" name="Atlas" />}
 *     …
 *   />
 */
export const SwitcherTrigger = forwardRef<HTMLButtonElement, SwitcherTriggerProps>(function SwitcherTrigger(
  { eyebrow, name, tone = 'light', leading, ...rest },
  ref,
) {
  const tokens = TONES[tone]
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      align="center"
      gap="sm"
      px="md"
      py="sm"
      w="full"
      borderRadius="md"
      bg={tokens.bg}
      border="1px solid"
      borderColor={tokens.border}
      _hover={{ bg: tokens.hoverBg, borderColor: tokens.hoverBorder }}
      textAlign="left"
      transition="background 0.14s ease, border-color 0.14s ease"
      // Spread parent-injected handlers (`PopoverTrigger` injects an
      // `onClick` + `ref` via `cloneElement` — without this spread
      // the popover never opens). The element types differ (button
      // vs div) so we widen the cast.
      {...(rest as Record<string, unknown>)}
    >
      {leading && <Box flexShrink={0}>{leading}</Box>}
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Text as="span" variant="eyebrow" color={tokens.eyebrow} fontSize="10px">
          {eyebrow}
        </Text>
        <Text fontSize="13.5px" fontWeight={600} color={tokens.name} lineHeight="1.2" noOfLines={1}>
          {name}
        </Text>
      </Flex>
      <Box color={tokens.chevron} flexShrink={0}>
        <ChevronsUpDown size={13} aria-hidden />
      </Box>
    </Flex>
  )
})
