import type { ComponentProps } from 'react'
import { PAGE_SIZE_MAX_W, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useInfrastructuresScope } from '../hooks/use-infrastructures-scope'

type Props = Omit<ComponentProps<typeof SettingsSectionPage>, 'isTitleHidden'>

/** One of an environment's pages, wherever it is open: titled with its name and the environment's, unless a page head
 *  above it already names it as a tab. */
export function EnvironmentSectionPage({ contentMaxW = PAGE_SIZE_MAX_W.xl, ...props }: Props) {
  const { hasHead } = useInfrastructuresScope()
  return <SettingsSectionPage contentMaxW={contentMaxW} isTitleHidden={hasHead} {...props} />
}
