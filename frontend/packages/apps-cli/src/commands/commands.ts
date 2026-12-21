import { AddCommand } from './app/add-command.js'
import { BundleCommand } from './app/bundle-command.js'
import { CheckCommand } from './app/check-command.js'
import { DevCommand } from './app/dev-command.js'
import type { Command } from './command.js'
import { HelpCommand } from './help-command.js'
import { InitCommand } from './app/init-command.js'
import { LoginCommand } from './account/login-command.js'
import { LogoutCommand } from './account/logout-command.js'
import { UploadCommand } from './app/upload-command.js'
import { WhoamiCommand } from './account/whoami-command.js'

/** Every command, by name. */
export class Commands {
  readonly all: readonly Command[] = [
    new LoginCommand(),
    new LogoutCommand(),
    new WhoamiCommand(),
    new InitCommand(),
    new AddCommand(),
    new BundleCommand(),
    new CheckCommand(),
    new UploadCommand(),
    new DevCommand(),
    new HelpCommand(() => this.all),
  ]

  named(name: string): Command | undefined {
    return this.all.find((each) => each.name === name)
  }
}
