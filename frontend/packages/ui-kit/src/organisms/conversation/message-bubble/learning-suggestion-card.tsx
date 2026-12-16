import { Box, Flex } from '@chakra-ui/react'
import type { ElementType } from 'react'
import { BookOpen, ExternalLink, FileText, GraduationCap, PlayCircle } from 'lucide-react'
import { Text } from '../../../atoms/text'
import type { ConversationLearningResource, ConversationLearningSuggestion } from '../types'

/**
 * Something a teammate thought was worth learning, under the message
 * where they said so.
 *
 * **It is a list of places to go, not an invitation to a lesson.** The
 * first version had one button that opened a tutoring conversation,
 * which was wrong twice over: an agent explaining a concept it just
 * met is weaker than somebody who teaches it for a living, and it kept
 * the reader inside a chat when what they wanted was to go and watch
 * the thing. So the card carries real links, each saying what it is
 * and how long it takes, and every one of them leaves.
 *
 * **Quiet on purpose.** Nobody asked for this: it arrives in the
 * middle of a conversation the reader was already having, and it is
 * only worth showing if ignoring it costs them nothing. No accent
 * fill, no primary button, no badge. The message above does the
 * persuading.
 *
 * **No dismiss control**, deliberately. Not taking it is how you
 * decline. A decline button beside a passing remark would turn the
 * remark into something you have to action.
 */
export function LearningSuggestionCard({
  suggestion,
  linkAs,
}: {
  suggestion: ConversationLearningSuggestion
  /** Router link component, for the in-app topic page. Resources are
   *  external and always use a plain anchor. */
  linkAs?: ElementType
}) {
  const { topicHref, resources = [] } = suggestion

  return (
    <Box
      mt="md"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="lg"
      bg="surface.canvas"
      px="lg"
      py="md"
      maxW="480px"
    >
      <Flex align="center" gap="sm" mb="xs">
        <Box as={GraduationCap} boxSize="13px" color="ink.faint" aria-hidden />
        <Text variant="eyebrow" color="ink.faint">
          Worth learning
        </Text>
      </Flex>

      <Text fontSize="14px" fontWeight={600} color="ink">
        {suggestion.label}
      </Text>

      {/* The payload. The label alone is trivia — this is the moment it
          came from, in the teammate's own words. */}
      <Text fontSize="13px" color="ink.subtle" mt="xs">
        {suggestion.reason}
      </Text>

      {resources.length > 0 && (
        <Flex direction="column" gap="xs" mt="md">
          {resources.map((resource) => (
            <ResourceLink key={resource.id} resource={resource} />
          ))}
        </Flex>
      )}

      {topicHref && (
        <Box mt={resources.length > 0 ? 'sm' : 'md'}>
          <Box
            as={linkAs ?? 'a'}
            {...(linkAs ? { to: topicHref } : { href: topicHref })}
            fontSize="12px"
            fontWeight={600}
            color="ink.subtle"
            textDecoration="underline"
            textUnderlineOffset="2px"
            _hover={{ color: 'ink' }}
          >
            See the full topic
          </Box>
        </Box>
      )}
    </Box>
  )
}

/** One link out. Says what it is and how long it takes, because
 *  "twelve minutes" and "a 400-page manual" are different offers. */
function ResourceLink({ resource }: { resource: ConversationLearningResource }) {
  const Icon = iconFor(resource.kind)

  return (
    <Flex
      as="a"
      href={resource.url}
      target="_blank"
      rel="noreferrer noopener"
      align="center"
      gap="sm"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      bg="surface.paper"
      px="md"
      py="sm"
      _hover={{ borderColor: 'border.strong', bg: 'surface.raised' }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
    >
      <Box as={Icon} boxSize="14px" color="ink.faint" flexShrink={0} aria-hidden />
      <Box flex={1} minW={0}>
        <Text fontSize="13px" fontWeight={500} color="ink" noOfLines={1}>
          {resource.title}
        </Text>
        <Text fontSize="11px" color="ink.faint">
          {describe(resource)}
        </Text>
      </Box>
      <Box as={ExternalLink} boxSize="12px" color="ink.faint" flexShrink={0} aria-hidden />
    </Flex>
  )
}

function iconFor(kind: string) {
  if (kind === 'video') return PlayCircle
  if (kind === 'course') return GraduationCap
  if (kind === 'book') return BookOpen
  return FileText
}

const KIND_LABELS: Record<string, string> = {
  doc: 'Documentation',
  spec: 'Specification',
  book: 'Book',
  article: 'Article',
  video: 'Video',
  course: 'Course',
}

function describe(resource: ConversationLearningResource): string {
  const kind = KIND_LABELS[resource.kind] ?? 'Article'
  return resource.minutes ? `${kind} · ${resource.minutes} min` : kind
}
