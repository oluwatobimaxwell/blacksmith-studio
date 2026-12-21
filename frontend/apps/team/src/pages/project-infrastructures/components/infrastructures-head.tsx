import { Box } from '@chakra-ui/react'
import { PAGE_SIZE_MAX_W } from '@blacksmith/ui-kit'
import { EnvironmentSwitcher } from '@/features/infrastructures'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { useInfrastructuresEnvironment, useInfrastructureTabs } from '../hooks'

/** Over the environment's page: the title, the environment open in its switcher, and its pages as tabs. */
export function InfrastructuresHead() {
  const environment = useInfrastructuresEnvironment()
  const tabs = useInfrastructureTabs(environment?.current.id ?? null)
  return (
    <Box w="full" maxW={PAGE_SIZE_MAX_W.xl} mx="auto" px={{ base: 'lg', md: 'xxl' }} pt="xl">
      <ShellPageHead
        title="Infrastructure"
        actions={
          environment && (
            <Box w="240px">
              <EnvironmentSwitcher
                current={environment.current}
                face={environment.face}
                items={environment.items}
                onSelect={environment.onSwitch}
                onAdd={environment.onAdd}
              />
            </Box>
          )
        }
        tabs={tabs}
      />
    </Box>
  )
}
