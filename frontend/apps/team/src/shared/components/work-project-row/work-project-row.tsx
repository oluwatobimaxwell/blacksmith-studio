import type { WorkProject } from '@blacksmith/api'
import { RecordRow, Text } from '@blacksmith/ui-kit'
import { projectRowEnd } from '@/shared/utils/project-row-end'
import { projectWorkLine } from '@/shared/utils/project-work-line'

interface Props {
  project: WorkProject
  href: string
  /** Router state for the link, such as the page an overlay opens over. */
  linkState?: unknown
  /** Said in place of the sprint, such as that the project is still being set up. */
  note?: string
  /** An archived project, drawn quieter. */
  isDimmed?: boolean
  /** A row of a page's own list, with hairlines and no card. */
  isOnPage?: boolean
}

/** One project: its name, its sprint under it, and at its end the one thing worth a look, an environment in trouble
 *  or its open pull requests, when there is one. */
export function WorkProjectRow({ project, href, linkState, note, isDimmed, isOnPage }: Props) {
  const end = projectRowEnd(project)
  return (
    <RecordRow
      isOnPage={isOnPage}
      to={href}
      state={linkState}
      isDimmed={isDimmed}
      title={project.name}
      titleLines={1}
      subtitle={
        <Text as="span" fontSize="12.5px" color={note ? 'warning' : 'ink.muted'} noOfLines={1}>
          {note ?? projectWorkLine(project.sprint)}
        </Text>
      }
      end={
        end && (
          <Text as="span" fontSize="12.5px" color={end.color} whiteSpace="nowrap">
            {end.text}
          </Text>
        )
      }
    />
  )
}
