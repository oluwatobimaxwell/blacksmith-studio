import { DocumentFormatEnum } from '@blacksmith/api'

/** The types a new artifact can be made as from a New menu, in the order they are offered. */
export const CREATABLE_TYPES = [DocumentFormatEnum.DOC, DocumentFormatEnum.PAGE, DocumentFormatEnum.WHITEBOARD] as const

/** What a new artifact of each type is for, in a few words. */
export const CREATABLE_BLURBS: Record<(typeof CREATABLE_TYPES)[number], string> = {
  [DocumentFormatEnum.DOC]: 'Write and share',
  [DocumentFormatEnum.PAGE]: 'Build a web page',
  [DocumentFormatEnum.WHITEBOARD]: 'Sketch and diagram',
}
