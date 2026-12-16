/** An image the server sent as base64, as a URL an `<img>` can load. */
export const imageDataUrl = (mediaType: string, base64: string) => `data:${mediaType};base64,${base64}`
