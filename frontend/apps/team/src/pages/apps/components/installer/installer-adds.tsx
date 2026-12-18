import { VStack } from '@chakra-ui/react'
import { RowItem } from '@blacksmith/ui-kit'
import type { ReviewAdd } from '../../utils/installer'
import { AppDetailSection } from '../detail/app-detail-section'

interface Props {
  adds: readonly ReviewAdd[]
}

/** What the app adds to Studio: its tab, and any tools and skills. */
export function InstallerAdds({ adds }: Props) {
  return (
    <AppDetailSection title="It adds">
      <VStack align="stretch" spacing={0}>
        {adds.map((add) => (
          <RowItem key={add.kind} py="sm" titleSize="sm" subtitleSize="13px" title={add.title} subtitle={add.detail} />
        ))}
      </VStack>
    </AppDetailSection>
  )
}
