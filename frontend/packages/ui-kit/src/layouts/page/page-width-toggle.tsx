import { useContext } from 'react'
import { WidthToggle } from '../../atoms/width-toggle'
import { PageWidthContext } from './page-width-context'

/** The page's own width toggle, where the page puts it, such as beside its header's actions; nothing outside a page
 *  that can be widened. */
export function PageWidthToggle() {
  const width = useContext(PageWidthContext)
  return width && <WidthToggle isWide={width.isWide} onToggle={width.toggle} />
}
