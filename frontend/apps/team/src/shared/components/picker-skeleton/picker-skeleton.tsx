import { Flex, Skeleton } from '@blacksmith/ui-kit'

const LINE_WIDTHS = ['62%', '46%', '70%', '54%', '40%']

interface Props {
  rows?: number
}

/** A picker's list while it loads: rows shaped like its lines, an icon and a name each. */
export function PickerSkeleton({ rows = 4 }: Props) {
  return (
    <Flex direction="column" aria-busy="true" aria-label="Loading">
      {LINE_WIDTHS.slice(0, rows).map((width) => (
        <Flex key={width} align="center" gap="sm" px="sm" py="8px">
          <Skeleton boxSize="16px" borderRadius="sm" flexShrink={0} />
          <Skeleton h="12px" w={width} borderRadius="sm" />
        </Flex>
      ))}
    </Flex>
  )
}
