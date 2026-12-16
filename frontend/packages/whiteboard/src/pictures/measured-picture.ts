/** A picture file's own width and height, read from the file. */
export async function measuredPicture(file: File) {
  const bitmap = await createImageBitmap(file)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}
