import { Outlet } from 'react-router-dom'
import { FolderGit2 } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { ShellPage } from '@blacksmith/common/shell-page'
import { PagedRecordList } from '@/shared/components/paged-record-list'
import { WorkProjectRow } from '@/shared/components/work-project-row'
import { NewProjectButton } from './components/new-project-button'
import { ProjectsHead } from './components/projects-head'
import { useProjectsPage } from './hooks/use-projects-page'

/**
 * The workspace's projects as one list for everyone: every one for someone who can run them, their own otherwise.
 * Each row says its sprint, and an environment in trouble or its open pull requests. A project opens into itself;
 * one the reader is not on opens its roster over this list.
 */
export default function ProjectsPage() {
  const page = useProjectsPage()
  const firstProject = <NewProjectButton onClick={page.onNewProject} />

  if (page.isPageEmpty) {
    return (
      <ShellPage isEmpty>
        <PageEmpty icon={<FolderGit2 />} {...page.empty} action={page.canCreate ? firstProject : undefined} />
      </ShellPage>
    )
  }

  return (
    <ShellPage
      header={
        <ProjectsHead
          tab={page.tab}
          onTabChange={page.setTab}
          search={page.search}
          onSearchChange={page.setSearch}
          onNewProject={page.canCreate ? page.onNewProject : undefined}
        />
      }
    >
      <PagedRecordList
        isOnPage
        items={page.rows}
        getItemKey={(row) => row.project.id}
        renderItem={(row) => (
          <WorkProjectRow
            isOnPage
            project={row.project}
            href={row.href}
            linkState={row.linkState}
            note={row.note}
            isDimmed={row.isDimmed}
          />
        )}
        isLoading={page.isLoading}
        errorMessage={page.errorMessage}
        errorTitle="Couldn't load the projects"
        page={page.page}
        pageCount={page.pageCount}
        pageSize={page.pageSize}
        total={page.total}
        onPageChange={page.setPage}
        empty={{ icon: <FolderGit2 />, ...page.empty, action: page.offersNewProject ? firstProject : undefined }}
      />
      {/* A project the reader is not on, its roster over the list. */}
      <Outlet />
    </ShellPage>
  )
}
