/** What each upload holds once sent, as an address the page can show. */
const uploaded = new Map<string, string>()

/** Keeps a sent upload's file, to be shown at an address of its own. */
export function keepUpload(id: string, file: Blob) {
  uploaded.set(id, URL.createObjectURL(file))
}

/** Where an upload can be seen once it is sent; empty before. */
export function uploadedUrl(id: string | null | undefined): string {
  return (id && uploaded.get(id)) ?? ''
}
