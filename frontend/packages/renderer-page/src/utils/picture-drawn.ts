/** Once the fonts a picture uses are loaded, the page's other fonts are in, and two frames have been drawn, so a
 *  screenshot shows the picture as people see it. A face is asked for by name, as `600 16px Inter`: a face no one has
 *  asked for yet is never loaded, so waiting on the page's fonts alone would not wait for it. */
export async function pictureDrawn(faces: readonly string[] = []) {
  await Promise.all(faces.map((face) => document.fonts.load(face)))
  await document.fonts.ready
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
}
