import { isValidElement, type ComponentType, type ReactElement } from 'react'

/** What kind of chat card or line it is: an icon drawn at the size it is given, or an element drawn as it is, such as
 *  an app's own logo. */
export type ChatIconType = ComponentType<{ size?: number; 'aria-hidden'?: boolean }> | ReactElement

interface Props {
  icon: ChatIconType
  size: number
}

/** A chat card's or line's icon, at its size. */
export function ChatIcon({ icon: Icon, size }: Props) {
  return isValidElement(Icon) ? Icon : <Icon size={size} aria-hidden />
}
