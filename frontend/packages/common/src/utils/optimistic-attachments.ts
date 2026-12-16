import type { ConversationAttachment } from '@blacksmith/ui-kit'

export function buildOptimisticAttachments(files: File[]): ConversationAttachment[] {
  return files.map((file, idx) => {
    const isImage = file.type.startsWith('image/')
    return {
      id: `optim-attach-${idx}-${file.name}-${file.size}`,
      name: file.name,
      contentType: file.type,
      size: file.size,
      previewUrl: isImage ? URL.createObjectURL(file) : undefined,
    }
  })
}

export function revokeOptimisticPreviews(attachments: ConversationAttachment[]): void {
  for (const a of attachments) {
    if (a.previewUrl) URL.revokeObjectURL(a.previewUrl)
  }
}
