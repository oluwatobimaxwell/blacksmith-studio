import { useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Flex, Surface, Text } from '@blacksmith/ui-kit'

interface QuickLinkCardProps {
  icon: LucideIcon
  title: string
  description: string
  /** Where it goes. Omitted for a card that does something instead —
   *  see `onClick`. Exactly one of the two is given. */
  to?: string
  isExternal?: boolean
  /** Router state to pass on navigation — e.g. `backgroundLocation` so a
   *  modal route (settings) overlays this page and closes back to it. */
  state?: Record<string, unknown>
  /** An answer that runs rather than navigates. It sits in this row
   *  because it is one of the answers to "how do I find my way
   *  around", and a second card shape beside these would be the one
   *  thing on the page that does not match. */
  onClick?: () => void
  isDisabled?: boolean
}

export function QuickLinkCard({
  icon: Icon,
  title,
  description,
  to,
  isExternal,
  state,
  onClick,
  isDisabled = false,
}: QuickLinkCardProps) {
  const navigate = useNavigate()

  const handleClick = () => {
    if (onClick) {
      onClick()
    } else if (!to) {
      return
    } else if (isExternal) {
      window.open(to, '_blank', 'noopener,noreferrer')
    } else {
      navigate(to, state ? { state } : undefined)
    }
  }

  return (
    <Surface
      as="button"
      type="button"
      disabled={isDisabled}
      display="flex"
      flexDirection="column"
      gap="md"
      flex="1 1 260px"
      minW="260px"
      p="lg"
      borderRadius="md"
      textAlign="left"
      cursor="pointer"
      transition="background 0.15s ease, transform 0.15s ease, border-color 0.15s ease"
      _hover={{
        bg: 'surface.subtle',
        transform: 'translateY(-1px)',
      }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
      onClick={handleClick}
    >
      <Flex align="center" justify="space-between">
        <Flex align="center" justify="center" boxSize="36px" borderRadius="md" bg="surface.subtle" color="ink">
          <Icon size={16} strokeWidth={1.75} aria-hidden />
        </Flex>
        <ArrowUpRight size={14} color="var(--chakra-colors-ink-faint)" aria-hidden />
      </Flex>
      <Flex direction="column" gap="xs">
        <Text fontSize="14.5px" color="ink" fontWeight={500}>
          {title}
        </Text>
        <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
          {description}
        </Text>
      </Flex>
    </Surface>
  )
}
