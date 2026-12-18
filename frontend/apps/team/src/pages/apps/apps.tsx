import { VStack } from '@chakra-ui/react'
import { Alert, Page, PageHeader } from '@blacksmith/ui-kit'
import { AppsToolbar, UploadAppButton, UploadedApps } from './components'
import { useAppsPage } from './hooks'

/** The apps this workspace adds, by category and searchable, in the Apps modal. What Studio comes with is not listed: it
 *  is always on, for every project. */
export default function AppsPage() {
  const page = useAppsPage()
  const upload = page.canUpload && (
    <UploadAppButton onUpload={page.upload.upload} isUploading={page.upload.isUploading} />
  )
  return (
    <Page
      size="md"
      isLoading={page.isLoading}
      header={
        <PageHeader
          title="Apps"
          pb="lg"
          description="Tabs, tools and skills this workspace adds to Studio."
          actions={upload}
        >
          {page.hasApps && <AppsToolbar query={page.query} onQuery={page.setQuery} count={page.count} />}
        </PageHeader>
      }
    >
      <VStack align="stretch" spacing="xl">
        {page.hostingReason && <Alert intent="info">{page.hostingReason}</Alert>}
        <UploadedApps
          categories={page.categories}
          hasApps={page.hasApps}
          query={page.query}
          actions={page.actions}
          upload={upload}
        />
      </VStack>
    </Page>
  )
}
