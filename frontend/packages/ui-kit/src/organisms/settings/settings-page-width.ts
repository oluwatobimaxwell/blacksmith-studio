import { createContext, useContext } from 'react'

/** How wide every settings page inside it lays out its content, unless a page says its own: for a frame that shows
 *  them full width, where their content should still keep to a page's measure. */
export const SettingsPageWidth = createContext<string | undefined>(undefined)

export function useSettingsPageWidth(): string | undefined {
  return useContext(SettingsPageWidth)
}
