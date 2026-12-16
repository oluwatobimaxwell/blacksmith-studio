import { ActionDock } from '@blacksmith/ui-kit'
import { useElementActions } from '../hooks/use-element-actions'
import { useFloatingBar } from '../hooks/use-floating-bar'

/** The bar over what is selected: the controls its types share. */
export function FloatingBar() {
  const bar = useFloatingBar()
  const actions = useElementActions()
  if (!bar || !bar.controls.length) return null
  return (
    <ActionDock top={`${bar.at.y}px`} left={`${bar.at.x}px`} bottom="auto">
      {bar.controls.map((Control, index) => (
        <Control key={index} elements={bar.elements} actions={actions} />
      ))}
    </ActionDock>
  )
}
