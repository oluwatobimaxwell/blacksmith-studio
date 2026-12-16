import type { KeyboardEvent, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface RadioRowProps {
  icon: LucideIcon
  title: ReactNode
  description: ReactNode
  /** Small mono text beside the title. */
  aside?: ReactNode
  isPicked: boolean
  onPick: () => void
  onKeyDown: (event: KeyboardEvent) => void
  /** `sm` for a drawer or a narrow form. */
  size?: 'sm' | 'md'
  /** What the picked one shows, opened under it. */
  children?: ReactNode
}

/** One choice of a radio group as a row: its icon, title and what it is, a radio mark, and, once picked, what it
 *  shows opened under it. */
export function RadioRow({
  icon: Icon,
  title,
  description,
  aside,
  isPicked,
  onPick,
  onKeyDown,
  size = 'md',
  children,
}: RadioRowProps) {
  const isSmall = size === 'sm'
  return (
    <Box bg={isPicked ? 'surface.raised' : undefined} transition="background 0.15s ease">
      <Flex
        role="radio"
        aria-checked={isPicked}
        tabIndex={isPicked ? 0 : -1}
        onClick={onPick}
        onKeyDown={onKeyDown}
        align="flex-start"
        gap="md"
        px={isSmall ? 'md' : 'lg'}
        py={isSmall ? 'sm' : 'md'}
        cursor="pointer"
        _hover={{ bg: 'surface.raised' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
      >
        <Flex
          boxSize={isSmall ? '28px' : '32px'}
          flexShrink={0}
          align="center"
          justify="center"
          borderRadius="md"
          borderWidth="1px"
          borderColor="border.subtle"
          color={isPicked ? 'ink' : 'ink.muted'}
        >
          <Icon size={isSmall ? 14 : 16} aria-hidden />
        </Flex>
        <Flex direction="column" gap="2px" flex={1} minW={0}>
          <Flex align="baseline" gap="sm" wrap="wrap">
            <Text fontSize={isSmall ? '13.5px' : '14px'} fontWeight={600}>
              {title}
            </Text>
            {aside && (
              <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
                {aside}
              </Text>
            )}
          </Flex>
          <Text fontSize={isSmall ? '12.5px' : '13px'} color="ink.muted">
            {description}
          </Text>
        </Flex>
        <Box
          aria-hidden
          mt="6px"
          boxSize={isSmall ? '14px' : '16px'}
          flexShrink={0}
          borderRadius="full"
          borderWidth={isPicked ? (isSmall ? '4.5px' : '5px') : '1.5px'}
          borderColor={isPicked ? 'ink' : 'border'}
          transition="border-width 0.15s ease"
        />
      </Flex>
      {isPicked && children && (
        <Box pl={isSmall ? '56px' : '64px'} pr="md" pb="md">
          {children}
        </Box>
      )}
    </Box>
  )
}
