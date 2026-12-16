import { Box, VStack } from '@chakra-ui/react'
import type { DocMapState } from '../use-doc-map'
import { docMapIndent } from '../utils/doc-map-sizes'

/** The doc's headings by name, set in by level, the one being read marked; choosing one goes to it. */
export function DocMapList({ map }: { map: DocMapState }) {
  return (
    <VStack as="nav" aria-label="Contents" align="stretch" spacing="1px">
      {map.headings.map((heading) => {
        const isActive = heading.id === map.activeId
        return (
          <Box
            key={heading.id}
            as="button"
            type="button"
            onClick={() => map.jump(heading.id)}
            aria-current={isActive ? 'location' : undefined}
            textAlign="left"
            fontSize="12.5px"
            lineHeight="18px"
            py="3px"
            pr="sm"
            pl={`calc(10px + ${docMapIndent(heading.level)})`}
            borderRadius="sm"
            color={isActive ? 'ink' : 'ink.muted'}
            fontWeight={isActive ? 500 : 400}
            position="relative"
            noOfLines={1}
            _hover={{ bg: 'surface.hover', color: 'ink' }}
            _before={{
              content: '""',
              position: 'absolute',
              left: '2px',
              top: '5px',
              bottom: '5px',
              width: '2px',
              borderRadius: 'full',
              bg: isActive ? 'ink' : 'transparent',
            }}
          >
            {heading.text}
          </Box>
        )
      })}
    </VStack>
  )
}
