import { Box } from '@chakra-ui/react'
import { artifactMark } from '../../utils/artifact-mark'

/** An artifact type's own glyph in its colour, sized to sit in a line of text, such as a menu item. */
export function ArtifactTypeIcon({ type, size = 13 }: { type: string; size?: number }) {
  const { icon, color } = artifactMark(type)
  return <Box as={icon} boxSize={`${size}px`} color={color} flexShrink={0} aria-hidden />
}
