import { createElement } from 'react'
import { useComponentsContext, usePortalElement } from '@blocknote/react'
import { useTextAlign } from '../use-text-align'
import { TEXT_ALIGNMENTS } from '../utils/text-alignments'

/** One button for the selection's alignment, opening the four: the selection bar stays short. */
export function TextAlignMenu() {
  const Components = useComponentsContext()!
  const portalElement = usePortalElement()
  const align = useTextAlign()
  if (!align) return null
  const current = TEXT_ALIGNMENTS.find((option) => option.value === align.current) ?? TEXT_ALIGNMENTS[0]!
  return (
    <Components.Generic.Menu.Root portalElement={portalElement}>
      <Components.Generic.Menu.Trigger>
        <Components.FormattingToolbar.Button
          className="bn-button"
          label="Align"
          mainTooltip="Align"
          icon={createElement(current.icon, { size: 16, 'aria-hidden': true })}
        />
      </Components.Generic.Menu.Trigger>
      <Components.Generic.Menu.Dropdown className="bn-menu-dropdown">
        {TEXT_ALIGNMENTS.map((option) => (
          <Components.Generic.Menu.Item
            key={option.value}
            icon={createElement(option.icon, { size: 15, 'aria-hidden': true })}
            checked={option.value === align.current}
            onClick={() => align.set(option.value)}
          >
            {option.label}
          </Components.Generic.Menu.Item>
        ))}
      </Components.Generic.Menu.Dropdown>
    </Components.Generic.Menu.Root>
  )
}
