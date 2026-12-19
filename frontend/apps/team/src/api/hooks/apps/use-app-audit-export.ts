import { useMutation } from '@tanstack/react-query'
import { organizationsAppsAuditExportRetrieve } from '@blacksmith/api'
import { downloadBlob } from '@blacksmith/common'

/** Saves an installed app's whole audit log as a CSV file. */
export function useAppAuditExport(workspaceId: string, installationId: string, fileName: string) {
  return useMutation({
    mutationFn: async () => {
      const { data } = await organizationsAppsAuditExportRetrieve({
        path: { org_id: workspaceId, installation_id: installationId },
        parseAs: 'text',
        throwOnError: true,
      })
      downloadBlob(new Blob([data], { type: 'text/csv;charset=utf-8' }), fileName)
    },
  })
}
