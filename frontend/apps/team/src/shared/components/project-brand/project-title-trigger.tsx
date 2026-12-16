import { ChevronsUpDown } from 'lucide-react'
import { Box, forwardRef, type FlexProps } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { ProjectMark } from './project-item'

interface Props extends FlexProps {
  project: Project
  /** Its name alone, without its mark. */
  hideMark?: boolean
}

/** The project as a title that switches: its mark (unless hidden) and name, with the two arrows that say it opens a list, as the top of
 *  a sidebar such as the studio's. */
export const ProjectTitleTrigger = forwardRef<Props, 'button'>(function ProjectTitleTrigger(
  { project, hideMark = false, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      aria-label={`${project.name}: switch project`}
      align="center"
      gap="sm"
      minW={0}
      w="full"
      h="32px"
      pl={hideMark ? 'sm' : '4px'}
      pr="sm"
      borderRadius="md"
      cursor="pointer"
      transition="background 0.14s ease"
      _hover={{ bg: 'surface.hover' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '1px' }}
      {...rest}
    >
      {!hideMark && <ProjectMark project={project} size="22px" fontSize="10px" />}
      <Text as="span" flex={1} minW={0} textAlign="left" fontSize="14.5px" fontWeight={600} color="ink" noOfLines={1}>
        {project.name}
      </Text>
      <Box as="span" display="inline-flex" flexShrink={0} color="ink.faint">
        <ChevronsUpDown size={13} aria-hidden />
      </Box>
    </Flex>
  )
})
