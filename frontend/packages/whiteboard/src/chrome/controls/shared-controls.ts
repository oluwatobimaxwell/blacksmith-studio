import type { ComponentType } from 'react'
import type { ControlName, ControlProps } from '../../registry/element-definition'
import { AlignControl } from './align-control'
import { BoldControl } from './bold-control'
import { DeleteControl } from './delete-control'
import { FillControl } from './fill-control'
import { ItalicControl } from './italic-control'
import { LockControl } from './lock-control'
import { TextSizeControl } from './text-size-control'

/** The controls any type can ask for by name. */
export const SHARED_CONTROLS: Record<ControlName, ComponentType<ControlProps>> = {
  textSize: TextSizeControl,
  bold: BoldControl,
  italic: ItalicControl,
  fill: FillControl,
  align: AlignControl,
  lock: LockControl,
  delete: DeleteControl,
}
