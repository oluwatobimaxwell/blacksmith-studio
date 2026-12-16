import type { ReactNode } from 'react'
import { Center } from '@chakra-ui/react'
import { EmptyState } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  title: ReactNode
  description: ReactNode
  action?: ReactNode
}

/** A part of a page with nothing in it, under the page's title, as a Servers or Deployments list with none yet. A page
 *  with nothing at all on it shows `PageEmpty` instead. */
export function SectionEmpty({ icon, title, description, action }: Props) {
  return (
    <Center h="full" flex={1} minH="420px" px={{ base: 'md', md: 'xl' }}>
      <EmptyState icon={icon} title={title} description={description} action={action} />
    </Center>
  )
}
