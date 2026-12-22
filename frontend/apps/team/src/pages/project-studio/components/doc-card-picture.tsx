import type { ProjectDocument } from '@blacksmith/api'
import { Box, Flex } from '@chakra-ui/react'
import { DocPicture } from '@blacksmith/common/docs-screen'
import { docCardKind } from '../utils/doc-card-kind'
import { CardKicker } from './card-kicker'

/** An artifact as the picture on its card: what kind it is in its colour, then how it starts, or its mark. */
export function DocCardPicture({ doc }: { doc: ProjectDocument }) {
  const kind = docCardKind(doc)
  return (
    <Flex direction="column" w="full" h="full" textAlign="left">
      <Box px="md" pt="md">
        <CardKicker icon={kind.icon} color={kind.color} text={kind.label} />
      </Box>
      <Flex flex={1} minH={0} align="center" justify="center" position="relative" mt="-6px">
        <DocPicture doc={doc} showsExcerpt />
      </Flex>
    </Flex>
  )
}
