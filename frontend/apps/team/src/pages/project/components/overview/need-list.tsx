import { RecordList } from '@blacksmith/ui-kit'
import type { NeedItem } from '../../utils'
import { NeedRow } from './need-row'

/** What waits on the reader, worst first, a row each, the first marked as where to start. */
export function NeedList({ needs }: { needs: NeedItem[] }) {
  return (
    <RecordList
      items={needs}
      getItemKey={(need) => need.key}
      renderItem={(need, index) => <NeedRow need={need} isFirst={index === 0} />}
      isOnPage
    />
  )
}
