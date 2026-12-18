import { Upload } from 'lucide-react'
import { FilePickButton } from '@blacksmith/ui-kit'

interface Props {
  onUpload: (file: File) => void
  isUploading: boolean
}

/** Picks an app's .zip bundle to add to the workspace. */
export function UploadAppButton({ onUpload, isUploading }: Props) {
  return (
    <FilePickButton
      variant="secondary"
      size="sm"
      leftIcon={<Upload size={14} aria-hidden />}
      accept=".zip,application/zip"
      inputLabel="App bundle"
      onFiles={([file]) => file && onUpload(file)}
      isLoading={isUploading}
    >
      Upload an app
    </FilePickButton>
  )
}
