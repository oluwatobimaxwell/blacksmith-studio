import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { PageHeader, useDisclosure } from '@blacksmith/ui-kit'
import { ShellPage } from '@blacksmith/common/shell-page'
import type { ProjectNote } from '@/api/hooks/projects'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useAuth } from '@blacksmith/auth'
import { useCurrentProject } from '@/shared/hooks'
import { HeaderActions, NoteModal, NotesBody, useNotesPage } from './components'

/**
 * DEPRECATED (2026-07-18): Notes are being retired. The nav entry is
 * removed; the route stays reachable for now via saved links + the
 * planner's own consumption. Users capture the same signal by chatting
 * with an agent (report a bug → agent converts to a task) rather than
 * maintaining a parallel capture UI. Do NOT wire new surfaces to this
 * page. Remove once the planner + growth review migrate off notes.
 */
export default function ProjectNotesPage() {
  const { projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const { user } = useAuth()
  const modal = useDisclosure()
  const [activeNote, setActiveNote] = useState<ProjectNote | null>(null)
  const page = useNotesPage({ projectId: projectId ?? '' })

  if (!projectId) return <Navigate to={p.build(Path.Projects)} replace />

  const openAdd = () => {
    setActiveNote(null)
    modal.onOpen()
  }
  const openView = (note: ProjectNote) => {
    setActiveNote(note)
    modal.onOpen()
  }

  return (
    <>
      <ShellPage
        isEmpty={page.isEmpty}
        breadcrumbLinkAs={Link}
        breadcrumbItems={[
          {
            label: project?.name || 'Project',
            to: p.build(Path.Project),
          },
          { label: 'Notes' },
        ]}
        header={
          <PageHeader
            eyebrow="Notes"
            title="What you noticed"
            description="Capture bugs, refactors, debt, ideas, and questions as you work. Pick them onto the board when you plan the next sprint in the studio. They also count as evidence in your growth review."
            actions={<HeaderActions onAdd={openAdd} />}
          />
        }
      >
        <NotesBody
          filter={page.filter}
          setFilter={page.setFilter}
          isLoading={page.isLoading}
          isEmpty={page.isEmpty}
          notes={page.notes}
          unresolvedCount={page.unresolvedCount}
          resolvedCount={page.resolvedCount}
          onNoteClick={openView}
          onAdd={openAdd}
        />
      </ShellPage>

      <NoteModal
        isOpen={modal.isOpen}
        onClose={modal.onClose}
        note={activeNote}
        canManage={
          !activeNote || String(activeNote.created_by_user ?? '') === user?.id || !!project?.my_membership?.is_owner
        }
        isSaving={page.isCreating || page.isUpdating}
        isDeleting={page.isDeleting}
        isResolving={page.isResolving}
        onCreate={page.create}
        onUpdate={page.update}
        onDelete={page.remove}
        onResolve={page.resolve}
        onReopen={page.reopen}
      />
    </>
  )
}
