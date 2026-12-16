import { Text } from '../../atoms'

export interface VersionChipProps {
  version: number
}

/**
 * "v2", for a view that replaced an earlier one.
 *
 * Small and monospaced, the way a build number is: it says which
 * version the reader is looking at without competing with the title.
 * Shown only past the first version, since "v1" on every view is
 * noise until there is a second.
 */
export function VersionChip({ version }: VersionChipProps) {
  return (
    <Text
      as="span"
      variant="mono"
      fontSize="10px"
      lineHeight="1"
      px="6px"
      py="3px"
      borderRadius="full"
      bg="accent.soft"
      color="accent.text"
      flexShrink={0}
      aria-label={`Version ${version}`}
    >
      v{version}
    </Text>
  )
}
