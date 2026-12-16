import { useRef } from 'react'
import { Button, type ButtonProps } from '../../atoms/button'

export interface FilePickButtonProps extends Omit<ButtonProps, 'onClick'> {
  onFiles: (files: File[]) => void
  /** As `<input accept>` takes it. */
  accept?: string
  multiple?: boolean
  /** The hidden file input's name, for assistive tech and tests. */
  inputLabel: string
}

/** A button that opens the file picker and hands over what was picked. */
export function FilePickButton({ onFiles, accept, multiple, inputLabel, ...button }: FilePickButtonProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button {...button} onClick={() => input.current?.click()} />
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        aria-label={inputLabel}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          if (files.length > 0) onFiles(files)
          event.target.value = ''
        }}
      />
    </>
  )
}
