/** The file's name from its address: the last part of the path, decoded, with underscores read as spaces;
 *  '' when there is none. */
export function fileNameFromUrl(url: string): string {
  const path = url.split(/[?#]/)[0] ?? ''
  const last = path.slice(path.lastIndexOf('/') + 1)
  try {
    return decodeURIComponent(last).replace(/_+/g, ' ').trim()
  } catch {
    return last
  }
}
