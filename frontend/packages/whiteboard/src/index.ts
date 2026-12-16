import { registerElements } from './elements/register-elements'

registerElements()

export { Whiteboard } from './whiteboard'
export { registerElement } from './registry/element-registry'
export type { ElementDefinition, ElementViewProps, ControlProps } from './registry/element-definition'
export type { BoardDocument } from './model/board-document'
export { EMPTY_BOARD } from './model/board-document'
export { rebasedBoard } from './model/rebased-board'
export type { BoardFiles } from './files/board-files'
export type { BoardHandle } from './handle/board-handle'
export type { BoardElement } from './model/board-element'
export { BoardPicture } from './picture/board-picture'
export { PICTURE_ID } from './picture/picture-frame'
export { applyCanvasEdits } from './edits/apply-canvas-edits'
export type { CanvasEditBatch } from './edits/canvas-edit'
export type { AgentActivity } from './agent/agent-activity'
export type { Viewport } from './canvas/viewport'
