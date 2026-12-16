/** The widest or tallest a picture is when it is added, in board units. */
const LARGEST = 480

/** The size a picture is added at: its own, made smaller to fit the largest, keeping its shape. */
export function pictureSize(width: number, height: number) {
  const scale = Math.min(1, LARGEST / Math.max(width, height, 1))
  return { w: Math.round(width * scale), h: Math.round(height * scale) }
}
