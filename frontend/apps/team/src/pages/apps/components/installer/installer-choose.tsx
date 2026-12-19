import { PackagePlus } from 'lucide-react'
import { FileDropPanel } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  onChoose: (file: File) => void
}

/** The first step: a place to drop the app's .zip, or a button to choose it. */
export function InstallerChoose({ onChoose }: Props) {
  return (
    <FileDropPanel
      accept=".zip"
      onFiles={([file]) => file && onChoose(file)}
      dropLabel="Drop to check this app"
      icon={<AppMark icon={<PackagePlus size={20} aria-hidden />} size="lg" />}
      title="Drop the app's .zip here"
      hint="Studio checks it and shows what it adds and asks for before anything is added."
      pickLabel="Choose a file"
    />
  )
}
