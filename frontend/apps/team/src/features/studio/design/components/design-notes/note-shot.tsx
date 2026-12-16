import { Box } from '@chakra-ui/react'

/** A note's screenshot, small, in its preview. */
export function NoteShot({ url }: { url: string }) {
  return (
    <Box
      as="img"
      src={url}
      alt="The note's screenshot"
      draggable={false}
      w="full"
      maxH="180px"
      objectFit="contain"
      borderRadius="md"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.subtle"
    />
  )
}
