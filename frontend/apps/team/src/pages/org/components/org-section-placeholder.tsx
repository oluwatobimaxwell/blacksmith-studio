import { EmptyState, Flex } from '@blacksmith/ui-kit'
import type { LucideIcon } from 'lucide-react'

interface OrgSectionPlaceholderProps {
  icon: LucideIcon
  title: string
  description: string
}

/**
 * Placeholder body for org sections that aren't wired up yet. Same
 * shape as the project-settings `SectionPlaceholder` so both modals
 * feel like the same product.
 */
export function OrgSectionPlaceholder({ icon: Icon, title, description }: OrgSectionPlaceholderProps) {
  return (
    <Flex flex={1} align="center" justify="center" minH="50vh">
      <EmptyState icon={<Icon size={28} strokeWidth={1.5} />} title={title} description={description} />
    </Flex>
  )
}
