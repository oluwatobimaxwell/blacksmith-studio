import { useContext } from 'react'
import { Box } from '@chakra-ui/react'
import { SetArtifactBarSlotContext } from '../context/artifact-bar-slot'

/** In an artifact's title bar: where the editor under it puts its own buttons. */
export function ArtifactBarSlot() {
  return <Box ref={useContext(SetArtifactBarSlotContext)} display="contents" />
}
