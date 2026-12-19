import { Box } from '@chakra-ui/react'
import type { StudioBranch } from '../../utils/studio-branch'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import type { StudioPage } from '../../screen/utils/studio-pages'
import { useKeptAppPages } from '../hooks/use-kept-app-pages'
import { OutsideAppTab } from './outside-app-tab'

interface Props {
  /** The tab shown; none while the chat is alone or a step picked in it is shown, which hides them all. */
  page: StudioPage | null
  subject: StudioSubject
  work: StudioBranch | null
}

/** The outside apps' tabs opened in this chat, kept loaded beside whatever the pane shows and shown only while their
 *  tab is, so going to another tab, a step or the chat alone and back finds the app as it was left. */
export function KeptAppTabs({ page, subject, work }: Props) {
  const kept = useKeptAppPages(subjectId(subject), page)
  return kept.map((each) => (
    <Box key={each} display={each === page ? 'flex' : 'none'} flexDirection="column" flex={1} minH={0}>
      <OutsideAppTab page={each} subject={subject} work={work} />
    </Box>
  ))
}
