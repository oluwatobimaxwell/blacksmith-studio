import { BundleCommand } from './bundle-command.js'
import { CheckCommand } from './check-command.js'
import { DevCommand } from './dev-command.js'
import type { Command } from './command.js'
import { HelpCommand } from './help-command.js'
import { InitCommand } from './init-command.js'
import { LoginCommand } from './login-command.js'
import { LogoutCommand } from './logout-command.js'
import { UploadCommand } from './upload-command.js'
import { WhoamiCommand } from './whoami-command.js'

/** Every command, by name. */
export class Commands {
  readonly all: readonly Command[] = [
    new LoginCommand(),
    new LogoutCommand(),
    new WhoamiCommand(),
    new InitCommand(),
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
