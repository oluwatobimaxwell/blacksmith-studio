import { Link as RouterLink, NavLink, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, IconButton, NavItem, Text, Tooltip, useNavRailContext } from '@blacksmith/ui-kit'
import { StandingDot } from '@/shared/components/standing-dot'
import { useYourProjects } from './hooks/use-your-projects'

/** The reader's projects under the workspace's pages: the most recent few, each with a dot for how it stands, to
 *  open straight into, and starting another. Gone when the sidebar is folded. */
export function YourProjectsNav() {
  const { isCollapsed } = useNavRailContext()
  const { pathname } = useLocation()
  const projects = useYourProjects()

  if (isCollapsed || projects.isEmpty) return null

  return (
    <Flex as="section" aria-label="Your projects" direction="column" gap="2px" mt="lg">
      <Flex align="center" justify="space-between" px="sm" pb="xs">
        <Text variant="eyebrow" fontSize="10.5px" color="ink.faint">
          Your projects
        </Text>
        {projects.newProjectHref && (
          <Tooltip label="New project" placement="right" openDelay={120}>
            <IconButton
              as={RouterLink}
              to={projects.newProjectHref}
              aria-label="New project"
              icon={<Plus size={13} />}
              size="xs"
              variant="ghost"
            />
          </Tooltip>
        )}
      </Flex>
      {projects.items.map((project) => (
        <NavItem
          key={project.id}
          as={NavLink}
          to={project.href}
          isActive={pathname.startsWith(project.href)}
          icon={
            <Box w="16px" display="flex" justifyContent="center">
              <StandingDot dot={project.dot} />
            </Box>
          }
          label={project.name}
        />
      ))}
      {projects.allHref && (
        <NavItem
          as={NavLink}
          to={projects.allHref}
          label={
            <Text as="span" fontSize="12.5px" color="ink.muted">
              View all
            </Text>
          }
        />
      )}
    </Flex>
  )
}
