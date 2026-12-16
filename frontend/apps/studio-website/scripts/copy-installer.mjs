// Puts the self-hosted package (infra/self-host) into the exported site, under install/, so
// get.theblacksmith.studio can serve the installer and the files it downloads:
//   curl -fsSL https://get.theblacksmith.studio | bash
// Runs after the export, and copies every file at the package's top level (the web image's
// folder is not part of it); the files stay in infra/self-host alone.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PACKAGE = join(HERE, '..', '..', '..', '..', 'infra', 'self-host')
const OUT = join(HERE, '..', 'out', 'install')

mkdirSync(OUT, { recursive: true })
for (const entry of readdirSync(PACKAGE, { withFileTypes: true })) {
  if (entry.isFile() && !entry.name.startsWith('.')) copyFileSync(join(PACKAGE, entry.name), join(OUT, entry.name))
}
console.log(`Copied the self-hosted package into ${OUT}.`)
