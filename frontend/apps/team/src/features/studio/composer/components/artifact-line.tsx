import type { ProjectDocument } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { ArtifactTypeIcon, artifactMark } from '@blacksmith/common/docs-screen'

/** An artifact in a picker's line: its type's icon, its title and what type it is. */
export function ArtifactLine({ doc }: { doc: Pick<ProjectDocument, 'title' | 'format'> }) {
  return (
    <Flex align="center" gap="sm" minW={0} flex={1}>
      <ArtifactTypeIcon type={doc.format ?? 'doc'} size={15} />
      <Text as="span" fontSize="13px" color="ink" noOfLines={1} flex={1}>
        {doc.title}
      </Text>
      <Text as="span" fontSize="11px" color="ink.faint" flexShrink={0}>
        {artifactMark(doc.format).label}
      </Text>
    </Flex>
  )
}
