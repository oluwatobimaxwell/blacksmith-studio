import { forwardRef, type FlexProps } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { ProjectMark } from './project-item'
import { SwitchBadge } from './switch-badge'

/** The project's mark with a badge of two arrows that says it switches, its name on hover: the top of the rail. */
export const ProjectMarkTrigger = forwardRef<FlexProps & { project: Project }, 'button'>(function ProjectMarkTrigger(
  { project, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      role="group"
      aria-label={`${project.name}: switch project`}
      title={`Switch project · ${project.name}`}
      position="relative"
      align="center"
      justify="center"
      w="40px"
      h="40px"
      flexShrink={0}
      borderRadius="md"
      bg="transparent"
      cursor="pointer"
      _hover={{ bg: 'surface.hover' }}
      transition="background 0.14s ease"
      {...rest}
    >
      <ProjectMark project={project} size="nav.mark" fontSize="12px" />
      <SwitchBadge />
    </Flex>
  )
})
