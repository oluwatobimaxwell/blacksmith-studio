import { Flex } from '@chakra-ui/react'
import { Link as TextLink, Skeleton, Text } from '@blacksmith/ui-kit'
import { useCodebaseEntries } from '@/api/hooks/projects'
import { useProjectShape } from '../hooks'
import { startingPoints } from '../utils'
import { EditorSuggestions } from './editor-suggestions'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { ProjectStack } from './local-setup'

interface CodebaseWelcomeProps {
  projectId: string
  repoFullName: string | null | undefined
  onOpenFile: (path: string) => void
  onOpenSetup: () => void
}

/**
 * What the page says before anything is open.
 *
 * This is the first screen of the first repository most apprentices
 * on a guided build have ever been handed, and they did not clone it
 * — we made it while they watched a progress panel. So it answers
 * the two questions that follow from that rather than restating the
 * obvious: what am I looking at, and where do I start.
 *
 * The suggestions are real files from the root listing, not a
 * hardcoded guess at what a repository contains, and the root is the
 * one folder the tree has already fetched — so the list is free and
 * cannot point at something that is not there.
 *
 * What it is written in comes off the repository's own config, and
 * only where there is one: a repository somebody brought themselves
 * gets no guess. It sits under the sentence about what this view is
 * because "what am I looking at" is the question, and "a Django API
 * and a React front end" is more of an answer than anything else on
 * the screen.
 */
export function CodebaseWelcome({ projectId, repoFullName, onOpenFile, onOpenSetup }: CodebaseWelcomeProps) {
  const { data, isLoading } = useCodebaseEntries({ projectId }, '')
  const starters = startingPoints(data?.entries)
  // Shares its request with the panel behind "Run it locally":
  // same file, same query key, whichever is asked for first.
  const { stack } = useProjectShape({ projectId })

  return (
    <Flex align="center" justify="center" h="full" w="full" p="xl">
      <Flex direction="column" gap="xl" maxW="440px" w="full">
        <Flex direction="column" gap="sm">
          {repoFullName && (
            <Text variant="eyebrow" fontSize="10px" color="ink.faint">
              {repoFullName}
            </Text>
          )}
          <Text fontSize="20px" fontWeight={600} color="ink" letterSpacing="-0.02em">
            Your project’s code
          </Text>
          <Text fontSize="13.5px" color="ink.muted" lineHeight="1.6">
            Every file your agents work in is here, exactly as it stands on the default branch. This view is read only.
          </Text>
        </Flex>

        {stack.length > 0 && <ProjectStack halves={stack} heading="Built with" />}

        {isLoading ? (
          <Flex direction="column" gap="sm">
            <Skeleton h="14px" w="30%" borderRadius="sm" />
            <Skeleton h="30px" borderRadius="sm" />
            <Skeleton h="30px" w="80%" borderRadius="sm" />
          </Flex>
        ) : (
          starters.length > 0 && (
            <Flex direction="column" gap="xs">
              <Text variant="eyebrow" fontSize="10px" color="ink.faint">
                Start here
              </Text>
              {starters.map((name) => (
                <Starter key={name} name={name} onClick={() => onOpenFile(name)} />
              ))}
            </Flex>
          )
        )}

        <Flex direction="column" gap="md" borderTopWidth="1px" borderColor="border.subtle" pt="lg">
          <Flex direction="column" gap="xs">
            <Text variant="eyebrow" fontSize="10px" color="ink.faint">
              Editing happens on your machine
            </Text>
            <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
              Copy the project onto your computer, open the folder in a code editor, and push your work back when you
              are done. Any editor opens it: these are the common ones.
            </Text>
          </Flex>

          <EditorSuggestions />

          <Flex>
            <TextLink as="button" type="button" fontSize="12.5px" onClick={onOpenSetup}>
              Run it locally
            </TextLink>
          </Flex>
        </Flex>
      </Flex>
    </Flex>
  )
}

function Starter({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      align="center"
      gap="sm"
      px="sm"
      py="7px"
      w="full"
      textAlign="left"
      borderRadius="sm"
      color="ink.muted"
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Flex as="span" color="ink.faint" flexShrink={0}>
        <FileIcon name={name} />
      </Flex>
      <Text as="span" fontSize="13.5px" fontFamily="mono" noOfLines={1} minW={0}>
        {name}
      </Text>
    </Flex>
  )
}
