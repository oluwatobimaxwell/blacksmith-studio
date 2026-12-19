import { spawn } from 'node:child_process'

/** Opens a link in the person's browser; when it can't, they open the printed link themselves. */
export class Browser {
  static open(url: string): void {
    const [command, ...args] =
      process.platform === 'darwin'
        ? ['open', url]
        : process.platform === 'win32'
          ? ['cmd', '/c', 'start', '""', url]
          : ['xdg-open', url]
    try {
      spawn(command ?? 'open', args, { stdio: 'ignore', detached: true })
        .on('error', () => {})
        .unref()
    } catch {
      // The link is printed too.
    }
  }
}
