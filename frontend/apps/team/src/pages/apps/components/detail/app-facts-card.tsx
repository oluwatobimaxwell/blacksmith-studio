import type { ReactNode } from 'react'
import { DescriptionList, Surface, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  facts: readonly { label: string; value: ReactNode }[]
  /** Under the facts, such as a way to change them. */
  footer?: ReactNode
}

/** A titled card of facts about an app, one a row, for the side of its page. */
export function AppFactsCard({ title, facts, footer }: Props) {
  return (
    <Surface tone="paper" size="xs" px="lg" pt="md" pb="sm" borderRadius="lg">
      <Text variant="eyebrow" mb="xs">
        {title}
      </Text>
      <DescriptionList items={[...facts]} divider size="sm" />
      {footer}
    </Surface>
  )
}
