import { ExternalLink, FileWarning } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Button, Link, Text } from '@blacksmith/ui-kit'
import { describeFileRefusal } from '../utils'

interface FileRefusalProps {
  code: string | null | undefined
  message: string | null | undefined
  githubUrl: string | null
}

/**
 * A file that will not open, said properly.
 *
 * Centred in the panel rather than pinned to the top of it, which is
 * how this read before: a line of text against a wall of empty
 * canvas, with the file's own name nowhere on screen because the
 * frame had been dropped along with the code. The frame stays now, so
 * the header still says which file this is and Close still works from
 * the same place it always does.
 *
 * Where GitHub is the answer it is a button, not a phrase inside a
 * sentence. "Open it on GitHub" as prose is an instruction; as a
 * control it is the way out.
 */
export function FileRefusal({ code, message, githubUrl }: FileRefusalProps) {
  const refusal = describeFileRefusal(code, message)

  return (
    <Flex align="center" justify="center" h="full" w="full" p="xl">
      <Flex direction="column" align="center" gap="md" maxW="400px">
        <Box color="ink.faint">
          <FileWarning size={26} aria-hidden />
        </Box>

        <Flex direction="column" align="center" gap="xs">
          <Text fontSize="15px" fontWeight={600} color="ink" textAlign="center">
            {refusal.title}
          </Text>
          <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6" textAlign="center">
            {refusal.detail}
          </Text>
        </Flex>

        {refusal.showGithub && githubUrl && (
          <Button
            as={Link}
            href={githubUrl}
            isExternal
            variant="secondary"
            size="sm"
            rightIcon={<ExternalLink size={13} aria-hidden />}
            _hover={{ textDecoration: 'none' }}
          >
            Open on GitHub
          </Button>
        )}
      </Flex>
    </Flex>
  )
}
