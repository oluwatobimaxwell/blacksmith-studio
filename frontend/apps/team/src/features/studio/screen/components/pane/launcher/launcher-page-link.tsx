import { Tooltip } from '@blacksmith/ui-kit'
import { ShortcutHint } from '@blacksmith/common/shortcuts'
import type { StudioLauncherItem } from '../../../hooks/use-studio-tabs'
import { LauncherMenuRow } from './launcher-menu-row'

/** One page the studio opens beside the chat, as a line: its mark, its name and its shortcut, with what it is for on
 *  hover; `onPicked` after it opens. */
export function LauncherPageLink({ item, onPicked }: { item: StudioLauncherItem; onPicked?: () => void }) {
  return (
    <Tooltip label={item.hint} placement="bottom-start" openDelay={400}>
      <LauncherMenuRow
        icon={item.icon}
        label={item.label}
        end={item.shortcut && <ShortcutHint combo={item.shortcut} />}
        onClick={() => {
          item.onOpen()
          onPicked?.()
        }}
      />
    </Tooltip>
  )
}
