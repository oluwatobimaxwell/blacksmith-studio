import { canvasPng } from '../sketch'

/** Whether this browser can capture the screen: desktop browsers can, phones cannot. */
export function canCaptureTab(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
}

/** The tab, shared with the page: the browser asks, offering this tab first where it can. Must be called straight
 *  from the reader's gesture. */
export function openTabStream(): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: 'browser' },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
  } as DisplayMediaStreamOptions)
}

/** The stream's video track, the one a frame is taken from. */
export function videoTrack(stream: MediaStream): MediaStreamTrack {
  const [track] = stream.getVideoTracks()
  if (!track) throw new Error('Nothing was shared.')
  return track
}

/** Waits out the browser's share prompt and our own overlay, so neither is in the frame. */
export async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 300))
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}

/** One frame of the stream on a canvas. The stream is stopped once it is taken, which ends the sharing. */
export async function grabFrame(stream: MediaStream): Promise<HTMLCanvasElement> {
  try {
    const video = document.createElement('video')
    video.srcObject = stream
    video.muted = true
    await video.play()
    await settle()
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)
    return canvas
  } finally {
    stream.getTracks().forEach((track) => track.stop())
  }
}

/** A canvas as a PNG file to attach to a note. */
export async function pngFile(canvas: HTMLCanvasElement, name: string): Promise<File> {
  return new File([await canvasPng(canvas)], name, { type: 'image/png' })
}
