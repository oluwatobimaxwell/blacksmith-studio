import { useRef } from 'react'
import { ActionDockToggle } from '@blacksmith/ui-kit'
import { ImagePlus } from 'lucide-react'

/** Picking pictures from the computer to put on the board. */
export function PictureButton({ onPick }: { onPick: (files: readonly File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <ActionDockToggle
        icon={ImagePlus}
        label="Picture"
        tooltip="Picture"
        isPressed={false}
        onClick={() => input.current?.click()}
      />
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          onPick([...(event.target.files ?? [])])
          event.target.value = ''
        }}
      />
    </>
  )
}
