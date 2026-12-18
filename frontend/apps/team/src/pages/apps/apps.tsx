import { VStack } from '@chakra-ui/react'
import { Alert, Page, PageHeader } from '@blacksmith/ui-kit'
import { PageModal } from '@/shared/components/page-modal'
import { UploadAppButton, UploadedApps } from './components'
import { useAppsPage } from './hooks'

/** The apps this workspace adds, full screen over the page it was opened from. What Studio comes with is not listed:
 *  it is always on, for every project. */
export default function AppsPage() {
  const page = useAppsPage()
  const upload = page.canUpload && (
    <UploadAppButton onUpload={page.upload.upload} isUploading={page.upload.isUploading} />
  )
  return (
    <PageModal title="Apps" onClose={page.close}>
      <Page
        size="lg"
        isLoading={page.isLoading}
        header={
          <PageHeader
            title="Apps"
            description="The apps this workspace adds to Studio. Open one to see what it does."
            actions={upload}
          />
        }
      >
        <VStack align="stretch" spacing="xxl">
          {page.hostingReason && <Alert intent="info">{page.hostingReason}</Alert>}
          <UploadedApps apps={page.others} actions={page.actions} upload={upload} />
        </VStack>
      </Page>
    </PageModal>
  )
}
