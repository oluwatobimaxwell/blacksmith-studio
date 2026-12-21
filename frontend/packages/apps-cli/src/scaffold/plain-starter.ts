import { starterManifest } from './starter-manifest.js'
import { starterPackage } from './starter-package.js'
import { plainScreenFiles } from './plain-screen-files.js'
import { starterServerFiles } from './starter-server-files.js'
import { agentsGuide } from './agents-guide.js'
import { STARTER_GITIGNORE } from './starter-gitignore.js'

/** `init --plain`: a new app in plain HTML and JavaScript, with no framework. */
export class PlainStarter {
  static files(id: string, name: string): Record<string, string> {
    return {
      'manifest.json': starterManifest(id, name, 'server/index.js', { ui: 'ui/tab/index.html' }),
      'package.json': starterPackage(id, { '@blacksmith/apps-sdk': '^0.1.0' }),
      ...plainScreenFiles(name),
      ...starterServerFiles('js'),
      'AGENTS.md': agentsGuide(name, 'plain'),
      '.gitignore': STARTER_GITIGNORE,
    }
  }
}
