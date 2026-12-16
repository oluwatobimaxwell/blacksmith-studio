import { ExternalLink, Globe, RotateCw } from 'lucide-react'
import { Flex, IconButton, SegmentedControl, TextField, Tooltip } from '@blacksmith/ui-kit'
import type { DesignViewState } from '../../hooks/use-design-view'
import { SCREEN_WIDTH_OPTIONS, type ScreenWidth } from '@/shared/utils/screen-widths'

/** Above the page: where it is, to type another address on the test environment; reload; the width it is shown at;
 *  and the page in a new tab. */
export function DesignToolbar({ view, canFrame }: { view: DesignViewState; canFrame: boolean }) {
  return (
    <Flex
      as="form"
      align="center"
      gap="sm"
      px="md"
      py="sm"
      borderBottom="1px solid"
      borderColor="border.subtle"
      onSubmit={(event) => {
        event.preventDefault()
        view.open()
      }}
    >
      <TextField
        aria-label="Address"
        size="sm"
        leftIcon={<Globe size={14} aria-hidden />}
        value={view.typed}
        onChange={(event) => view.setTyped(event.target.value)}
        spellCheck={false}
      />
      {canFrame && (
        <>
          <Tooltip label="Reload" placement="bottom">
            <IconButton
              aria-label="Reload"
              icon={<RotateCw size={15} aria-hidden />}
              variant="ghost"
              size="sm"
              onClick={view.reload}
            />
          </Tooltip>
          <SegmentedControl<ScreenWidth>
            ariaLabel="Width"
            size="sm"
            isFullWidth={false}
            options={SCREEN_WIDTH_OPTIONS}
            value={view.width}
            onChange={view.setWidth}
            flexShrink={0}
          />
        </>
      )}
      <Tooltip label="Open in a new tab" placement="bottom">
        <IconButton
          as="a"
          href={view.address}
          target="_blank"
          rel="noreferrer"
          aria-label="Open in a new tab"
          icon={<ExternalLink size={15} aria-hidden />}
          variant="ghost"
          size="sm"
        />
      </Tooltip>
    </Flex>
  )
}
