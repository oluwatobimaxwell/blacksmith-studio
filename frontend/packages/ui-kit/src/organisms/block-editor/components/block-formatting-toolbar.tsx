import {
  BasicTextStyleButton,
  BlockTypeSelect,
  ColorStyleButton,
  CreateLinkButton,
  FileCaptionButton,
  FileDeleteButton,
  FileDownloadButton,
  FilePreviewButton,
  FileRenameButton,
  FileReplaceButton,
  FormattingToolbar,
  TableCellMergeButton,
} from '@blocknote/react'
import { ClearFormattingButton } from './clear-formatting-button'
import { CommentButton } from './comment-button'
import { TextAlignMenu } from './text-align-menu'

/** The short bar over selected text: block type, the text styles, colour, clearing them, alignment in one menu, a
 *  link, and commenting on it where comments are taken; a file or a table cell gets its own buttons. */
export function BlockFormattingToolbar({ onComment }: { onComment?: () => void }) {
  return (
    <FormattingToolbar>
      <BlockTypeSelect />
      <TableCellMergeButton />
      <FileCaptionButton />
      <FileReplaceButton />
      <FileRenameButton />
      <FileDeleteButton />
      <FileDownloadButton />
      <FilePreviewButton />
      <BasicTextStyleButton basicTextStyle="bold" />
      <BasicTextStyleButton basicTextStyle="italic" />
      <BasicTextStyleButton basicTextStyle="underline" />
      <BasicTextStyleButton basicTextStyle="strike" />
      <BasicTextStyleButton basicTextStyle="code" />
      <ColorStyleButton />
      <ClearFormattingButton />
      <TextAlignMenu />
      <CreateLinkButton />
      {onComment && <CommentButton onComment={onComment} />}
    </FormattingToolbar>
  )
}
