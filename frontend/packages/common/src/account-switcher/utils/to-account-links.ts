import { isValidElement } from 'react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import type { AccountLink } from '../types'

/** An app's existing account menu items as switcher rows: dividers and
 *  groups dropped, labels kept as text. */
export function toAccountLinks(items: ActionMenuItem[]): AccountLink[] {
  return items.flatMap((item) => {
    if ('divider' in item || 'groupTitle' in item || !item.onClick) return []
    const label = typeof item.label === 'string' ? item.label : ''
    return [
      {
        key: label,
        label,
        icon: isValidElement(item.icon) ? item.icon : null,
        onClick: item.onClick,
      },
    ]
  })
}
