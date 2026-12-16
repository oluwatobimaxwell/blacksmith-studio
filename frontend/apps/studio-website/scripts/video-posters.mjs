// Makes each recording's poster, the picture the site shows until it plays: the first frame of every MP4 in
// public/videos, as a WebP beside it. Run after `npm run videos`:
//   npm run videos:posters
//
// Needs ffmpeg, as the recording does.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pngToWebp } from './utils/png-to-webp.mjs'

const VIDEOS = process.env.VIDEOS_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'videos')
/** Room for a frame as a PNG. */
const FRAME_BYTES = 64 * 1024 * 1024

const firstFrame = (video) =>
  execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-i', video, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-'],
    { maxBuffer: FRAME_BYTES },
  )

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
for (const video of readdirSync(VIDEOS).filter((file) => file.endsWith('.mp4'))) {
  const name = video.replace(/\.mp4$/, '.webp')
  writeFileSync(join(VIDEOS, name), await pngToWebp(page, firstFrame(join(VIDEOS, video))))
  console.log(name)
}
await browser.close()
