import { useMemo, type ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Divider, Flex, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { parseTaskBrief, type BriefSection as Section } from '../../utils'
import { BriefProse } from './brief-prose'
import { BriefProvenance } from './brief-provenance'
import { BriefSection } from './brief-section'

interface TaskBriefProps {
  task: Task
  /** Rendered immediately above the acceptance criteria, or last
   *  among the brief's own sections when the ticket has none. The
   *  page fills it with the newest view filed against the ticket: a
   *  drawing of the thing belongs next to the list of what the thing
   *  has to do, and the criteria are what the reader checks it
   *  against. */
  beforeCriteria?: ReactNode
  /** Before the brief, in its list: on Flow, the ticket's intent. The first thing the ticket says is open, so with a
   *  lead the brief's own sections all start folded. */
  lead?: ReactNode
}

const ASIDE_KINDS: Section['kind'][] = ['out-of-scope', 'open-questions']

/**
 * The ticket, read as the brief it was written as.
 *
 * Every AI-written description follows one template — context, outcome,
 * acceptance criteria, then two optional tails — and the page used to
 * pour all of it through one markdown renderer at one weight. What
 * landed was forty lines of prose with the part that says what you have
 * to deliver buried in the middle of it.
 *
 * So: context and outcome as prose, outcome at lede size because it is
 * the sentence that defines done; the criteria as their own object,
 * since they are the only part of a ticket that is a contract. Each
 * section folds under its heading, only the first open, so the ticket
 * opens on a screen and not a scroll.
 *
 * A description with no headings is rendered whole. A hand-written
 * one-liner has no shape, and inventing one for it would be a lie.
 */
export function TaskBrief({ task, beforeCriteria, lead }: TaskBriefProps) {
  // Parsed and split in one pass: the section arrays are what the
  // memoised leaves below compare on, so they have to keep identity
  // across a re-render of the page around them.
  const { brief, main, asides } = useMemo(() => {
    const parsed = parseTaskBrief(task.description)
    return {
      brief: parsed,
      main: parsed.sections.filter((s) => !ASIDE_KINDS.includes(s.kind)),
      asides: parsed.sections.filter((s) => ASIDE_KINDS.includes(s.kind)),
    }
  }, [task.description])

  if (brief.isUnstructured) {
    return (
      <Flex direction="column" gap="xl" align="stretch">
        {lead}
        {brief.preamble ? (
          <BriefProse body={brief.preamble} />
        ) : (
          <Text as="span" color="ink.faint" fontSize="14px">
            No description.
          </Text>
        )}
        {beforeCriteria}
        <BriefProvenance task={task} />
      </Flex>
    )
  }

  // Inside the criteria when there are any, otherwise after everything
  // the brief itself says. A ticket written without criteria still has
  // a view worth showing, so the slot cannot be tied to a section that
  // may not exist.
  const hasCriteria = main.some((s) => s.kind === 'criteria')

  return (
    <Flex direction="column" gap="xl" align="stretch">
      <VStack align="stretch" spacing="md" divider={<Divider borderColor="border.subtle" />}>
        {lead}
        {brief.preamble && <BriefProse body={brief.preamble} />}
        {main.map((section, index) => (
          <BriefSection
            // A lead that loads after the brief folds the first section again: a fold reads its start once.
            key={`${section.title}${lead ? ' after the lead' : ''}`}
            section={section}
            isOpen={!lead && index === 0}
            before={section.kind === 'criteria' ? beforeCriteria : undefined}
          />
        ))}
        {asides.map((section) => (
          <BriefSection key={section.title} section={section} />
        ))}
      </VStack>
      {!hasCriteria && beforeCriteria}

      <BriefProvenance task={task} />
    </Flex>
  )
}
