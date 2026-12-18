import { Box, VStack, Wrap, WrapItem } from '@chakra-ui/react'
import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  type UIEvent,
} from 'react'
import { useLocalStorage } from '../../../hooks/use-local-storage'
import { useLayerStyle } from '../../../hooks/use-theme-style'
import { DropOverlay } from '../../../molecules/file-drop'
import { CommandHighlight, commandIn } from '../../../molecules/command-input'
import { AttachmentTile } from './attachment-tile'
import { ComposerTray } from './composer-tray'
import { StatusLine } from './status-line'
import { useAutoGrowTextarea } from '../../../hooks/use-auto-grow-textarea'
import { composerMaxHeight } from './utils/composer-max-height'
import { useComposerAttachments } from './hooks/use-composer-attachments'
import { useComposerDrop } from './hooks/use-composer-drop'
import { useComposerMentions } from './hooks/use-composer-mentions'
import { LINE_HEIGHT_PX, TEXTAREA_PAD_Y_PX, type ComposerProps, type ComposerSendPayload } from './types'

/**
 * Sticky composer used at the bottom of a conversation thread.
 *
 * Two-row card: textarea on top, action tray below. Owns its own draft
 * + attachments. Parent only reacts to `onSend`.
 *
 * State + side effects are split across four focused hooks
 * (auto-grow, attachments, mentions, drag-drop); this file just wires
 * them together and lays out the card.
 */
export function Composer({
  placeholder = 'Reply…',
  suggestion = '',
  disabled = false,
  disabledReason,
  isSending = false,
  onSend,
  onStop,
  showKeyboardHint = false,
  allowAttachments = false,
  attachmentOptions,
  renderAttach,
  maxAttachments = 4,
  maxFileSize,
  maxImageSize,
  maxLength,
  onSlashCommand,
  command,
  minRows = 1,
  maxRows = 8,
  leftTray,
  rightTray,
  layout = 'stacked',
  footer,
  onVoiceInput,
  isRecording = false,
  onMention,
  mentionApiRef,
  floatingPanel,
  header,
  persistDraftKey = null,
  value,
  onChange,
  context,
  hasContext = false,
  dropTarget,
  autoFocus = false,
  focusSignal,
  sendLabel,
}: ComposerProps) {
  const [stored, setStored] = useLocalStorage(value === undefined ? persistDraftKey : null, '')
  const draft = value ?? stored
  const setDraft = onChange ?? setStored
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const shownCommand = commandIn(draft, command)

  const {
    attachments,
    errorNote,
    setErrorNote,
    fileInputRef,
    acceptFiles,
    handleFilePick,
    openPicker,
    handlePaste,
    removeAttachment,
    clearAttachments,
    attachLimitReached,
  } = useComposerAttachments({
    allowAttachments,
    maxAttachments,
    maxFileSize,
    maxImageSize,
  })

  useAutoGrowTextarea({ ref: textareaRef, value: draft, maxHeight: composerMaxHeight(maxRows) })
  useEffect(() => {
    const box = textareaRef.current
    if (!focusSignal || !box) return
    box.focus()
    box.setSelectionRange(box.value.length, box.value.length)
  }, [focusSignal])

  const { detectMention } = useComposerMentions({
    draft,
    setDraft,
    textareaRef,
    onMention,
    mentionApiRef,
  })

  const { isDragging, isTargetDrag, dropHandlers } = useComposerDrop({
    allowAttachments: !!allowAttachments,
    disabled,
    acceptFiles,
    dropTarget,
    onLanded: () => textareaRef.current?.focus(),
  })

  // Slash-command echo — 3-line effect doesn't earn its own hook.
  useEffect(() => {
    if (!onSlashCommand) return
    onSlashCommand(draft.startsWith('/') ? draft.slice(1) : null)
  }, [draft, onSlashCommand])

  const trimmed = draft.trim()
  const hasContent = trimmed.length > 0 || attachments.length > 0 || hasContext
  // A caller's chips are often a list, empty when nothing waits: an empty list draws no row.
  const hasChips = Children.toArray(context).length > 0
  const canSend = hasContent && !disabled && !isSending

  const handleSend = useCallback(async () => {
    if (!canSend) return
    const payload: ComposerSendPayload = {
      text: trimmed,
      attachments: attachments.map((a) => a.file),
    }
    setDraft('')
    clearAttachments()
    setErrorNote(null)
    await onSend(payload)
    textareaRef.current?.focus()
  }, [canSend, trimmed, attachments, clearAttachments, setErrorNote, setDraft, onSend])

  const offered = draft === '' && !disabled ? suggestion : ''

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && offered && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      setDraft(offered)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSelect = (_e: SyntheticEvent<HTMLTextAreaElement>) => {
    detectMention()
  }

  // ── derived display values ─────────────────────────────────────────

  const attachDisabled = disabled || attachLimitReached
  const showCounter = maxLength !== undefined && draft.length >= Math.floor(maxLength * 0.8)
  const showHint = showKeyboardHint && draft.length > 0
  const frameStyle = useLayerStyle('composerFrame')
  const showStatusLine = (disabled && !!disabledReason) || showCounter || !!errorNote || showHint

  const isInline = layout === 'inline'
  // Where the text starts in its box, which the command's highlight over it matches.
  const fieldPadX = isInline ? '4px' : '18px'
  // One line of text fills a row as tall as the buttons beside it.
  const fieldPadTop = isInline ? 4 : 14
  const field = (
    <Box px={fieldPadX} pt={`${fieldPadTop}px`} pb={isInline ? '4px' : '6px'} position="relative">
      <Box
        as="textarea"
        ref={textareaRef as never}
        value={draft}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setDraft(e.target.value)}
        onSelect={handleSelect}
        onKeyUp={handleSelect}
        onClick={handleSelect}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onScroll={(e: UIEvent<HTMLTextAreaElement>) => setScrollTop(e.currentTarget.scrollTop)}
        placeholder={offered || placeholder}
        disabled={disabled}
        maxLength={maxLength}
        rows={minRows}
        aria-label="Message"
        autoFocus={autoFocus}
        display={isInline ? 'block' : undefined}
        w="full"
        bg="transparent"
        border="none"
        outline="none"
        resize="none"
        color={shownCommand ? 'transparent' : 'ink'}
        sx={{ caretColor: 'var(--chakra-colors-ink)' }}
        fontSize="15px"
        lineHeight={`${LINE_HEIGHT_PX}px`}
        py={`${TEXTAREA_PAD_Y_PX}px`}
        _placeholder={{ color: 'ink.faint' }}
        _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
      />
      {shownCommand && (
        <CommandHighlight
          value={draft}
          command={shownCommand}
          scroll={{ top: scrollTop, left: 0 }}
          onPress={() => textareaRef.current?.focus()}
          px={fieldPadX}
          pt={`${fieldPadTop + TEXTAREA_PAD_Y_PX}px`}
          whiteSpace="pre-wrap"
          overflowWrap="break-word"
          fontSize="15px"
          lineHeight={`${LINE_HEIGHT_PX}px`}
        />
      )}
    </Box>
  )

  return (
    <VStack gap="6px" align="stretch" w="full" position="relative">
      {floatingPanel && (
        <Box position="absolute" left="0" right="0" bottom="100%" mb="8px" zIndex={3}>
          {floatingPanel}
        </Box>
      )}
      <Box
        position="relative"
        bg="surface.paper"
        border="1.5px solid"
        borderColor={isDragging ? 'ink.muted' : 'border'}
        borderRadius="2xl"
        boxShadow="md"
        transition="border-color 0.2s ease, box-shadow 0.2s ease"
        _focusWithin={{
          borderColor: 'ink.muted',
        }}
        data-dragging={isDragging || undefined}
        sx={frameStyle}
        {...dropHandlers}
      >
        {isDragging && (
          <DropOverlay
            label={isTargetDrag && dropTarget ? dropTarget.label : 'Drop to attach'}
            icon={isTargetDrag ? dropTarget?.icon : undefined}
            borderRadius="2xl"
          />
        )}

        {header && (
          <Box px="18px" pt="16px" pb="14px" borderBottom="1px solid" borderColor="border.subtle">
            {header}
          </Box>
        )}

        {(hasChips || attachments.length > 0) && (
          <Wrap spacing="8px" px={isInline ? '12px' : '16px'} pt={isInline ? '12px' : '14px'} pb="2px">
            {/* Contents, so each chip the caller gives sits in the row as its own item. */}
            {hasChips && <WrapItem display="contents">{context}</WrapItem>}
            {attachments.map((a) => (
              <WrapItem key={a.id}>
                <AttachmentTile attachment={a} onRemove={() => removeAttachment(a.id)} />
              </WrapItem>
            ))}
          </Wrap>
        )}

        {/* row 1 — textarea, in its own row unless the layout keeps the card to one */}
        {!isInline && field}

        {/* row 2 — action tray */}
        <ComposerTray
          allowAttachments={allowAttachments}
          attachmentOptions={attachmentOptions}
          renderAttach={renderAttach}
          attachDisabled={attachDisabled}
          openPicker={openPicker}
          leftTray={leftTray}
          rightTray={rightTray}
          field={isInline ? field : undefined}
          onVoiceInput={onVoiceInput}
          isRecording={isRecording}
          isSending={isSending}
          disabled={disabled}
          onStop={onStop}
          canSend={canSend}
          onSend={handleSend}
          sendLabel={sendLabel}
        />

        {allowAttachments && (
          <input ref={fileInputRef} type="file" multiple onChange={handleFilePick} style={{ display: 'none' }} />
        )}
      </Box>

      {footer && <Box px="6px">{footer}</Box>}

      {showStatusLine && (
        <StatusLine
          disabled={disabled}
          disabledReason={disabledReason}
          errorNote={errorNote}
          showHint={showHint}
          showCounter={showCounter}
          draftLength={draft.length}
          maxLength={maxLength}
        />
      )}
    </VStack>
  )
}

// Re-exported here so the folder barrel surfaces the public API.
export type {
  ComposerAttach,
  ComposerAttachmentOption,
  ComposerDropTarget,
  ComposerMentionApi,
  ComposerProps,
  ComposerSendPayload,
} from './types'
