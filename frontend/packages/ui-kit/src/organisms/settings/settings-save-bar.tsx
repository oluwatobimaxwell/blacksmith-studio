import { useEffect } from 'react'
import { Button } from '../../atoms/button'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import { useLayerStyle } from '../../hooks/use-theme-style'
import { FloatingBar } from '../../molecules/floating-bar'

interface SettingsSaveBarProps {
  isDirty: boolean
  isValid: boolean
  isSubmitting: boolean
  onSave: () => void
  onDiscard: () => void
  /** What the save button says. Override where "Save changes" is
   *  vaguer than the page can afford — a password form commits one
   *  specific thing and should say so. */
  saveLabel?: string
  /** Floating at the foot of the page's column, in place of a strip across the whole page: put it last in the
   *  content rather than in the page's footer. */
  isFloating?: boolean
}

/**
 * Sticky save bar — appears only when the form is dirty. Cmd/Ctrl-S
 * submits while visible. Used by both project- and user-settings forms;
 * `isFloating` draws it as a FloatingBar in the page's column.
 */
export function SettingsSaveBar({
  isDirty,
  isValid,
  isSubmitting,
  onSave,
  onDiscard,
  saveLabel = 'Save changes',
  isFloating = false,
}: SettingsSaveBarProps) {
  const frosted = useLayerStyle('saveBar')
  useEffect(() => {
    if (!isDirty) return
    const handler = (e: KeyboardEvent) => {
      const isSave = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's'
      if (!isSave) return
      e.preventDefault()
      if (isValid && !isSubmitting) onSave()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isDirty, isValid, isSubmitting, onSave])

  const actions = (
    <>
      <Button variant="subtle" size="sm" onClick={onDiscard} isDisabled={isSubmitting}>
        Discard
      </Button>
      <Button variant="primary" size="sm" onClick={onSave} isLoading={isSubmitting} isDisabled={!isValid}>
        {saveLabel}
      </Button>
    </>
  )

  if (isFloating) {
    return (
      <FloatingBar isShown={isDirty} actions={actions}>
        Unsaved changes
      </FloatingBar>
    )
  }

  return (
    <Flex
      position="sticky"
      bottom={0}
      left={0}
      right={0}
      zIndex={2}
      px="xl"
      py="md"
      bg="surface.canvas"
      borderTop="1px solid"
      borderColor="border.subtle"
      boxShadow="pinnedBar"
      transform={isDirty ? 'translateY(0)' : 'translateY(100%)'}
      opacity={isDirty ? 1 : 0}
      pointerEvents={isDirty ? 'auto' : 'none'}
      transition="transform 180ms ease, opacity 180ms ease"
      aria-hidden={!isDirty}
      align="center"
      justify="space-between"
      gap="md"
      sx={frosted}
    >
      <Text fontSize="13px" color="ink.muted">
        Unsaved changes
      </Text>
      <Flex gap="sm">{actions}</Flex>
    </Flex>
  )
}
