/** How wide the site's pictures are, in pixels, and how closely they keep to their masters. */
const WIDTH = 1920
const QUALITY = 0.86

/** A PNG as a WebP for the site, encoded by the Chrome `page` is open in, so it needs no image library of its own. */
export async function pngToWebp(page, png) {
  const webp = await page.evaluate(
    async ({ png, width, quality }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round((image.height * width) / image.width)
      const context = canvas.getContext('2d')
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/webp', quality).split(',')[1]
    },
    { png: png.toString('base64'), width: WIDTH, quality: QUALITY },
  )
  return Buffer.from(webp, 'base64')
}
