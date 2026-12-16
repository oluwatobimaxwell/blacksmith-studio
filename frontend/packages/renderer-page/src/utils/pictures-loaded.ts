/** Once every picture drawn inside `root` has loaded, or failed to, so a screenshot does not catch a blank one. */
export async function picturesLoaded(root: ParentNode) {
  const links = [...root.querySelectorAll('image')].map((image) => image.getAttribute('href') ?? '').filter(Boolean)
  await Promise.all(
    links.map((link) => {
      const picture = new Image()
      picture.src = link
      return picture.decode().catch(() => undefined)
    }),
  )
}
