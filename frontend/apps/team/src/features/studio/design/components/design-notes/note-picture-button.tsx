import { useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'

/** Picking a screenshot from the computer, for whoever does not paste or drop one. */
export function NotePictureButton({ onPick }: { onPick: (file: File | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Tooltip label="Add a screenshot, or paste one" openDelay={300}>
        <IconButton
          aria-label="Add a screenshot"
          icon={<ImagePlus size={15} aria-hidden />}
          size="sm"
          variant="ghost"
          onClick={() => input.current?.click()}
        />
      </Tooltip>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          onPick(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </>
  )
}
