import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { CliError } from '../../core/cli-error.js'
import { pageFile } from './page-file.js'
import { PageNames } from './page-names.js'
import { PATH_MARK, pathLine, ROUTE_MARK, routeLine } from './router-lines.js'

/** A path a page can have: `/`-separated words, any of them a `:parameter`. */
const PATH = /^\/(?:(?::?[A-Za-z0-9_-]+)(?:\/(?::?[A-Za-z0-9_-]+))*)?$/

/** `add page`: a page added to a React app with pages, its file written and its path and route put in `ui/router/`. */
export class PageAdder {
  constructor(private readonly dir: string) {}

  /** The files it wrote or changed, under the app's folder. */
  async add(name: string, path = `/${name}`): Promise<string[]> {
    if (!PageNames.NAME.test(name))
      throw new CliError(`"${name}" can't name a page: use lower-case words like ticket-notes.`)
    if (!PATH.test(path)) throw new CliError(`"${path}" can't be a page's path: use one like /notes or /notes/:id.`)
    const page = new PageNames(name)
    const paths = await this.router('paths.ts', PATH_MARK)
    const routes = await this.router('routes.tsx', ROUTE_MARK)
    if (new RegExp(`^\\s*${page.member}\\s*=`, 'm').test(paths))
      throw new CliError(`The app has a ${name} page already.`)
    if (paths.includes(`= '${path}',`)) throw new CliError(`A page of the app has the path ${path} already.`)
    const file = join(this.dir, 'ui', page.file)
    if (
      await readFile(file).then(
        () => true,
        () => false,
      )
    )
      throw new CliError(`ui/${page.file} is there already.`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, pageFile(page, path))
    await writeFile(this.routerFile('paths.ts'), paths.replace(PATH_MARK, `${pathLine(page, path)}\n${PATH_MARK}`))
    await writeFile(this.routerFile('routes.tsx'), routes.replace(ROUTE_MARK, `${routeLine(page)}\n${ROUTE_MARK}`))
    return [`ui/${page.file}`, 'ui/router/paths.ts', 'ui/router/routes.tsx']
  }

  private routerFile(name: string): string {
    return join(this.dir, 'ui', 'router', name)
  }

  /** One of `ui/router/`'s files, which must keep the mark the page's line goes before. */
  private async router(name: string, mark: string): Promise<string> {
    const text = await readFile(this.routerFile(name), 'utf8').catch(() => '')
    if (!text.includes(mark)) {
      throw new CliError(
        `ui/router/${name} has no "${mark.trim()}" line: \`add page\` works on React apps started with pages.`,
      )
    }
    return text
  }
}
