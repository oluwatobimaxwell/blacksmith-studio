import { ExternalLink } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { CodeViewer, Link, Text } from '@blacksmith/ui-kit'
import type { Platform, Requirement } from '../../utils'
import { MarkTile } from './mark-tile'

interface RequirementRowProps {
  requirement: Requirement
  platform: Platform
}

/**
 * One runtime: what it is, why this project wants it, how to find out
 * whether it is already there, and the one line that installs it.
 *
 * Same tile and same rhythm as the stack above it, because it is the
 * same kind of fact one step further out — that is Django, and this
 * is the Python underneath it. Reading as one list is the point.
 *
 * The check comes before the install because most people reading this
 * already have Node, and telling them to install it again is how a
 * page of instructions starts feeling like it was written for
 * somebody else. The download link goes under the command rather than
 * instead of it: the one-liner assumes Homebrew, winget or apt, and a
 * machine with none of those belongs to exactly the person who needs
 * a page rather than a command.
 */
export function RequirementRow({ requirement, platform }: RequirementRowProps) {
  return (
    <Flex gap="md" align="flex-start">
      <MarkTile value={requirement.id} />

      <Box minW={0} flex="1">
        <Flex align="baseline" gap="sm" wrap="wrap">
          <Text fontSize="13.5px" fontWeight={600} color="ink">
            {requirement.name} {requirement.version}
          </Text>
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
            {requirement.check}
          </Text>
        </Flex>

        <Text fontSize="12px" color="ink.muted" lineHeight="1.55" mb="sm">
          {requirement.why}
        </Text>

        <CodeViewer
          code={requirement.install[platform]}
          language="bash"
          showLineNumbers={false}
          wrap
          h="auto"
          borderRadius="md"
        />

        <Link
          href={requirement.url}
          isExternal
          display="inline-flex"
          alignItems="center"
          gap="xs"
          fontSize="11.5px"
          color="ink.faint"
          mt="xs"
          _hover={{ color: 'accent' }}
        >
          Installers for every machine
          <ExternalLink size={10} aria-hidden />
        </Link>
      </Box>
    </Flex>
  )
}
