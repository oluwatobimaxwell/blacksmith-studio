import { Avatar, type AvatarProps } from '../../atoms/avatar'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface UserChipProps extends Omit<FlexProps, 'children'> {
  /** Display name. Drives Avatar fallback initials and the chip label. */
  name: string
  /** Optional image URL. Avatar falls back to initials if missing or errors. */
  avatarUrl?: string
  /** Optional uppercase eyebrow rendered above the name (e.g. "Assignee"). */
  eyebrow?: string
  /** When true, render the avatar only and hide the name. */
  iconOnly?: boolean
  /** Avatar size — forwarded to Chakra Avatar. Defaults to `xs`. */
  size?: AvatarProps['size']
}

export function UserChip({ name, avatarUrl, eyebrow, iconOnly, size = 'xs', ...rest }: UserChipProps) {
  return (
    <Flex align="center" gap="xs" minW={0} {...rest}>
      <Avatar
        name={name}
        src={avatarUrl || undefined}
        size={size}
        bg="surface.subtle"
        color="ink.subtle"
        flexShrink={0}
      />
      {!iconOnly && (
        <Flex direction="column" minW={0}>
          {eyebrow && (
            <Text
              as="span"
              fontSize="10px"
              letterSpacing="wider"
              textTransform="uppercase"
              color="ink.faint"
              fontWeight={600}
            >
              {eyebrow}
            </Text>
          )}
          <Text as="span" fontSize="13px" color="ink" fontWeight={500} noOfLines={1}>
            {name}
          </Text>
        </Flex>
      )}
    </Flex>
  )
}
