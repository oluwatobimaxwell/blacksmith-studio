import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import type { Args } from '../../core/args.js'
import { AppProject } from '../../project/app-project.js'
import { BundleBuilder } from '../../bundle/bundle-builder.js'
import type { Command } from '../command.js'
import { Output } from '../../core/output.js'

export class BundleCommand implements Command {
  readonly name = 'bundle'
  readonly usage = 'bundle [folder] [--out <file.zip>]'
  readonly summary = "Build the app's bundle, to look at or upload by hand."

  constructor(private readonly out = new Output()) {}

  async run(args: Args): Promise<void> {
    const project = await AppProject.open(args.positionals[0])
    const bundle = await new BundleBuilder().build(project)
    const file = resolve(args.flag('out') ?? join(project.dir, 'dist', bundle.name))
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, bundle.bytes)
    this.out.line(
      `Bundled ${project.label}: ${bundle.files.length} files, ${Math.ceil(bundle.bytes.byteLength / 1024)} KB.`,
    )
    this.out.line(file)
  }
}
