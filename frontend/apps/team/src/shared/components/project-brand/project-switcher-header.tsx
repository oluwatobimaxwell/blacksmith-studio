import { Link } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import type { OverlayRouteState } from '@blacksmith/common/hooks'
import { ProjectMark } from './project-item'
import { RepoLine } from './repo-line'
import type { RepoStatusMeta } from './use-project-brand'

interface ProjectSwitcherHeaderProps {
  project: Project
  settingsPath: string
  githubSettingsPath: string
  /** Opens the settings over the page the menu is on. */
  settingsLinkState: OverlayRouteState
  repoUrl: string | null
  repoFullName: string
  status: RepoStatusMeta
  /** Close the popover when a header link is followed. */
  onNavigate: () => void
}

/**
 * The popover's pinned header: the project you're in, by its mark and name, its repository under it with how its
 * GitHub connection stands, and its settings a click away. The list below is everything else you could move to.
 */
export function ProjectSwitcherHeader({
  project,
  settingsPath,
  githubSettingsPath,
  settingsLinkState,
  repoUrl,
  repoFullName,
  status,
  onNavigate,
}: ProjectSwitcherHeaderProps) {
  return (
    <Flex align="center" gap="sm" px="md" py="md" minW={0}>
      <ProjectMark project={project} size="40px" fontSize="14px" />
      <Flex direction="column" gap="4px" flex={1} minW={0}>
        <Text fontSize="15px" fontWeight={600} lineHeight="1.2" letterSpacing="-0.01em" noOfLines={1}>
          {project.name}
        </Text>
        <RepoLine
          repoUrl={repoUrl}
          repoFullName={repoFullName}
          status={status}
          githubSettingsPath={githubSettingsPath}
          settingsLinkState={settingsLinkState}
          onNavigate={onNavigate}
        />
      </Flex>
      <Tooltip label="Project settings" placement="top" openDelay={250}>
        <IconButton
          as={Link}
          to={settingsPath}
          state={settingsLinkState}
          onClick={onNavigate}
          aria-label="Project settings"
          icon={<Settings size={15} />}
          size="sm"
          variant="ghost"
        />
      </Tooltip>
    </Flex>
  )
}
