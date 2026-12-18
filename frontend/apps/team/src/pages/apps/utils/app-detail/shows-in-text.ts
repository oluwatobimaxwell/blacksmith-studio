import { formatList } from '@blacksmith/common/utils'
import { STUDIO_KIND_LABELS } from '../studio-kind-labels'

/** Where an app's tab shows, as a list a person reads: "Chats and Code chats". */
export function showsInText(kinds: readonly string[]): string {
  return formatList(kinds.map((kind) => STUDIO_KIND_LABELS[kind] ?? kind))
}
