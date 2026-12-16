/** A job's `files`, each a link read here into a data URL, since the page may not reach where they are kept. A file
 *  that cannot be read is left out, and the job draws it as missing. */
export async function readFiles(links = {}) {
  const read = await Promise.all(
    Object.entries(links).map(async ([id, url]) => {
      const response = await fetch(url)
      if (!response.ok) return null
      const type = response.headers.get('content-type') ?? 'application/octet-stream'
      return [id, `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`]
    }),
  )
  return Object.fromEntries(read.filter(Boolean))
}
