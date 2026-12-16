import { Fragment, useMemo, type ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { parseTaskBrief, type BriefSection } from '../../utils'
import { BriefAside } from './brief-aside'
import { BriefProse } from './brief-prose'
import { BriefProvenance } from './brief-provenance'
import { CriteriaList } from './criteria-list'

interface TaskBriefProps {
  task: Task
  /** Rendered immediately above the acceptance criteria, or last
   *  among the brief's own sections when the ticket has none. The
   *  page fills it with the newest view filed against the ticket: a
   *  drawing of the thing belongs next to the list of what the thing
   *  has to do, and the criteria are what the reader checks it
   *  against. */
  beforeCriteria?: ReactNode
}

const ASIDE_KINDS: BriefSection['kind'][] = ['out-of-scope', 'open-questions']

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
 * since they are the only part of a ticket that is a contract; and the
 * tails folded away until someone goes looking.
 *
 * A description with no headings is rendered whole. A hand-written
 * one-liner has no shape, and inventing one for it would be a lie.
 */
export function TaskBrief({ task, beforeCriteria }: TaskBriefProps) {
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

  // Above the criteria when there are any, otherwise after everything
  // the brief itself says. A ticket written without criteria still has
  // a view worth showing, so the slot cannot be tied to a section that
  // may not exist.
  const criteriaIndex = main.findIndex((s) => s.kind === 'criteria')
  const slotIndex = criteriaIndex === -1 ? main.length : criteriaIndex

  return (
    <Flex direction="column" gap="xl" align="stretch">
      {brief.preamble && <BriefProse body={brief.preamble} />}

      {main.map((section, index) => (
        <Fragment key={section.title}>
          {index === slotIndex && beforeCriteria}
          {section.kind === 'criteria' ? (
            <CriteriaList items={section.items} fallback={section.body} />
          ) : (
            <BriefProse label={section.title} body={section.body} isLede={section.kind === 'outcome'} />
          )}
        </Fragment>
      ))}
      {slotIndex === main.length && beforeCriteria}

      {asides.length > 0 && (
        <Flex direction="column" align="stretch">
          {asides.map((section) => (
            <BriefAside key={section.title} title={section.title} count={section.items.length} body={section.body} />
          ))}
        </Flex>
      )}

      <BriefProvenance task={task} />
    </Flex>
  )
}
