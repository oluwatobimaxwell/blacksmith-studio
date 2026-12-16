import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'

/**
 * Through `<img>` rather than inlined into the page.
 *
 * An SVG is markup, and markup from the repository dropped into the
 * document would run whatever script it carried with the app's own
 * origin behind it. Loaded as an image it is a picture and nothing
 * else: browsers refuse scripts, external references and interaction
 * in an `<img>`-loaded SVG, which is the whole isolation needed here
 * and costs nothing.
 */
export function SvgPreview({ path, content }: { path: string; content: string }) {
  return (
    <Flex align="center" justify="center" h="full" minH="200px" p="lg">
      <Box
        as="img"
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`}
        alt={path}
        maxW="100%"
        maxH="100%"
      />
    </Flex>
  )
}
