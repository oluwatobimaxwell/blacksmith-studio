import Linkify from 'linkify-react'
import { LINK_OPTIONS } from '../utils/link-options'

/** Words as they were written, with every address in them a link that opens in a new tab. */
export function LinkedText({ children }: { children: string }) {
  return <Linkify options={LINK_OPTIONS}>{children}</Linkify>
}
