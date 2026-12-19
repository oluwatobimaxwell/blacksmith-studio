import { Plus } from 'lucide-react'
import { FilePickButton } from '@blacksmith/ui-kit'

interface Props {
  onUpload: (file: File) => void
  isUploading: boolean
}

/** Picks an app's .zip bundle to add to the workspace. */
export function AddAppButton({ onUpload, isUploading }: Props) {
  return (
    <FilePickButton
      variant="primary"
      size="sm"
      leftIcon={<Plus size={15} aria-hidden />}
      accept=".zip,application/zip"
      inputLabel="App bundle"
      onFiles={([file]) => file && onUpload(file)}
      isLoading={isUploading}
    >
      Add app
    </FilePickButton>
  )
}
