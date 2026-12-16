import type { ReactNode } from 'react'
import { ActionDock, ActionDockDivider } from '@blacksmith/ui-kit'
import { BoardToolButton } from './board-tool-button'
import { PictureButton } from './picture-button'
import { BAR_TOOLS } from './utils/board-tools'

interface Props {
  /** Picking pictures from the computer, where the board can keep them. */
  onPickPictures?: (files: readonly File[]) => void
  /** Buttons of the page the board sits in, after the tools, such as commenting and asking the agent. */
  end?: ReactNode
}

/** The tools, on a bar at the foot of the board, the one in hand pressed, and picking pictures. */
export function BoardToolbar({ onPickPictures, end }: Props) {
  return (
    <ActionDock>
      {BAR_TOOLS.map((option) => (
        <BoardToolButton key={option.tool} option={option} />
      ))}
      {onPickPictures && <PictureButton onPick={onPickPictures} />}
      {end && (
        <>
          <ActionDockDivider />
          {end}
        </>
      )}
    </ActionDock>
  )
}
