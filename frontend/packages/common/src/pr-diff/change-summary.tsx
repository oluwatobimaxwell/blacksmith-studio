import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { TaskPrFile } from '@blacksmith/api'
import { LineCounts } from './line-counts'

interface ChangeSummaryProps {
  files: TaskPrFile[]
}

/**
 * What the change amounts to, before any of it.
 *
 * A pull request opens here as a scroll of unknown length. One line
 * saying how many files and how big answers "is this a typo fix or a
 * rewrite" without the reader having to find the bottom first.
 *
 * It rides the panel's own header rather than the top of the scroll,
 * so it stays put while the diff moves under it.
 */
export function ChangeSummary({ files }: ChangeSummaryProps) {
  return (
    <Flex align="baseline" gap="md" minW={0}>
      <Text as="span" variant="eyebrow">
        {files.length === 1 ? '1 file' : `${files.length} files`}
      </Text>
      <LineCounts files={files} />
    </Flex>
  )
}
