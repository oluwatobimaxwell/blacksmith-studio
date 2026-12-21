import { ScreenBuilder } from '../project/screen-builder.js'
import { ServerBundler } from '../project/server-bundler.js'

/** Which of the app's files its bundle carries, and under what names. */
export class BundleFiles {
  /** Carried as written outside the screens: the skills, and `server/` when the app has no entry to bundle. */
  static copied(files: readonly string[], entry: string | undefined): string[] {
    return files.filter((path) => path.startsWith('skills/') || (!entry && path.startsWith('server/')))
  }

  /** Every file the bundle holds by a name the app gave it, Vite's hashed assets aside: what Studio checks the
   *  manifest against. */
  static named(files: readonly string[], entry: string | undefined): string[] {
    const server = entry ? [ServerBundler.outputOf(entry)] : []
    return [...BundleFiles.copied(files, entry), ...ScreenBuilder.named(files), ...server].sort()
  }
}
