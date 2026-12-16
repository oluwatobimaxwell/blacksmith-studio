import type { ReactNode } from 'react'
import { ChevronDown, FolderGit2 } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import type { MemberProject } from '@blacksmith/api'
import { RecordRow } from '@blacksmith/ui-kit'
import { memberProjectSummary } from '../utils/member-project-summary'
import { MemberProjectDetails } from './member-project-details'

interface MemberProjectRowProps {
  project: MemberProject
  /** What they do on it, as words for the folded row. */
  disciplineLabel: string
  /** What they do on it, and changing that, for the opened row. */
  discipline: ReactNode
  isOpen: boolean
  onToggle: () => void
  onOpen: () => void
  onRemove: () => void
}

/** One project they are on, folded to its name and what they do there; opened, the rest of it and what can be done. */
export function MemberProjectRow({
  project,
  disciplineLabel,
  discipline,
  isOpen,
  onToggle,
  onOpen,
  onRemove,
}: MemberProjectRowProps) {
  const detailsId = `member-project-${project.project_id}`
  return (
    <Box bg={isOpen ? 'surface.subtle' : undefined} transition="background-color 0.12s ease">
      <RecordRow
        title={project.project_name}
        subtitle={memberProjectSummary(project, disciplineLabel)}
        start={<FolderGit2 size={15} aria-hidden />}
        onClick={onToggle}
        hideChevron
        aria-expanded={isOpen}
        aria-controls={detailsId}
        end={
          <Box
            color="ink.faint"
            display="inline-flex"
            transform={isOpen ? 'rotate(180deg)' : undefined}
            transition="transform 0.16s ease"
          >
            <ChevronDown size={15} aria-hidden />
          </Box>
        }
      />
      <Collapse in={isOpen} animateOpacity unmountOnExit>
        <Box id={detailsId}>
          <MemberProjectDetails project={project} discipline={discipline} onOpen={onOpen} onRemove={onRemove} />
        </Box>
      </Collapse>
    </Box>
  )
}
