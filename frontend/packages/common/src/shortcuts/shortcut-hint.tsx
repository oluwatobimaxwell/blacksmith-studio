import { Text } from '@blacksmith/ui-kit'
import { isMac } from './is-mac'
import { shortcutText } from './shortcut-label'

/** A shortcut's keys, quiet beside what it does: `⌘ P` on a Mac, `Ctrl+P` on Windows and Linux. */
export function ShortcutHint({ combo }: { combo: string }) {
  return (
    <Text as="kbd" fontFamily="mono" fontSize="11.5px" color="ink.faint" whiteSpace="nowrap" flexShrink={0}>
      {shortcutText(combo, isMac())}
    </Text>
  )
}
