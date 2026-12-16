import { Box } from '@chakra-ui/react'
import { UnderlineTabs, type UnderlineTab } from '@blacksmith/ui-kit'

interface Props<T extends string> {
  tabs: readonly UnderlineTab<T>[]
  value: T
  onChange: (tab: T) => void
  ariaLabel: string
}

/** An environment page's tabs, on the hairline over the open one. */
export function SectionTabs<T extends string>({ tabs, value, onChange, ariaLabel }: Props<T>) {
  return (
    <Box h="40px" borderBottom="1px solid" borderColor="border" mb="lg">
      <UnderlineTabs tabs={tabs} value={value} onChange={onChange} ariaLabel={ariaLabel} />
    </Box>
  )
}
