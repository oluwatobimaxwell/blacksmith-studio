import { Suspense } from 'react'
import { Box } from '@chakra-ui/react'
import type { StudioTabContext } from '../../../apps/utils/built-in-screens'
import { OutsideAppTab } from '../../../apps/components/outside-app-tab'
import { subjectId } from '../../utils/studio-subject'
import { isOutsidePage, type StudioPage } from '../../utils/studio-pages'
import { useKeptPages } from '../../hooks/use-kept-pages'
import { StudioMain } from '../studio-main'
import { TabLoading } from './tab-loading'
import { TabShownContext } from './tab-shown-context'

type Props = StudioTabContext & {
  /** The tab shown; none while the chat is alone or a step picked in it is shown, which hides them all. */
  page: StudioPage | null
}

/** The tabs opened in this chat that stay drawn while another is shown, outside apps' and the built-in ones that would
 *  lose something, each shown only while its tab is, so going to another tab, a step or the chat alone and back finds
 *  it as it was left. */
export function KeptTabs({ page, ...context }: Props) {
  const kept = useKeptPages(subjectId(context.subject), page)
  return kept.map((each) => (
    <Box key={each} display={each === page ? 'flex' : 'none'} flexDirection="column" flex={1} minH={0}>
      <TabShownContext.Provider value={each === page}>
        {isOutsidePage(each) ? (
          <OutsideAppTab page={each} subject={context.subject} work={context.work} />
        ) : (
          <Suspense fallback={<TabLoading />}>
            <StudioMain page={each} {...context} />
          </Suspense>
        )}
      </TabShownContext.Provider>
    </Box>
  ))
}
