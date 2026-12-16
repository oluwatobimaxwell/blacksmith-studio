import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { TaskPrFile } from '@blacksmith/api'

/** The lines a change adds and removes, in their colours. */
export function LineCounts({ files, fontSize = '12px' }: { files: TaskPrFile[]; fontSize?: string }) {
  const additions = files.reduce((sum, f) => sum + f.additions, 0)
  const deletions = files.reduce((sum, f) => sum + f.deletions, 0)

  return (
    <Flex as="span" align="baseline" gap="sm" fontSize={fontSize} fontFamily="mono">
      {additions > 0 && (
        <Text as="span" color="success" fontSize="inherit">
          +{additions}
        </Text>
      )}
      {deletions > 0 && (
        <Text as="span" color="danger" fontSize="inherit">
          −{deletions}
        </Text>
      )}
    </Flex>
  )
}
