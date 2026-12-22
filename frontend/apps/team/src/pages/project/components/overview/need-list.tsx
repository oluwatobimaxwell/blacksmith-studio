import { RecordList } from '@blacksmith/ui-kit'
import type { NeedItem } from '../../utils'
import { NeedRow } from './need-row'

/** What waits on the reader, worst first, a row each. */
export function NeedList({ needs }: { needs: NeedItem[] }) {
  return (
    <RecordList items={needs} getItemKey={(need) => need.key} renderItem={(need) => <NeedRow need={need} />} isOnPage />
  )
}
