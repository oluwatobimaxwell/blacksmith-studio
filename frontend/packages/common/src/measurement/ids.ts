/** Where this build reports, each empty when it was built without one. */
export const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID
export const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID

/** Whether this build reports anywhere. One built without either id, as a self-hosted Studio's is, sends nothing and
 *  has nothing to ask consent for. */
export function hasMeasurement(): boolean {
  return Boolean(MEASUREMENT_ID || PIXEL_ID)
}
