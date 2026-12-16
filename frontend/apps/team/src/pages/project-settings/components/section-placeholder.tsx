import { EmptyState, Flex } from '@blacksmith/ui-kit'
import type { LucideIcon } from 'lucide-react'

interface SectionPlaceholderProps {
  icon: LucideIcon
  title: string
  description: string
}

export function SectionPlaceholder({ icon: Icon, title, description }: SectionPlaceholderProps) {
  return (
    <Flex flex={1} align="center" justify="center" minH="50vh">
      <EmptyState icon={<Icon size={28} strokeWidth={1.5} />} title={title} description={description} />
    </Flex>
  )
}
