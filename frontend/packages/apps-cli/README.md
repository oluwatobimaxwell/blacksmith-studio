# Blacksmith Studio apps CLI

`blacksmith-apps` makes, checks and uploads Studio apps, and runs one from its folder in Studio while it is being
built. `blacksmith-apps help` lists the commands.

```sh
blacksmith-apps login --server https://studio.example.com
blacksmith-apps init my-app --id acme.my-app   # a React app; --plain for HTML and JavaScript
blacksmith-apps dev my-app      # see it in Studio as you change it
blacksmith-apps upload my-app   # add it, or its new version, to the workspace
```

## Layout

| Folder          | What is in it                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/cli.ts`    | The entry: reads the arguments and runs the command.                                                                                                         |
| `src/core/`     | What every command uses: the argument parser, output, and `CliError`.                                                                                        |
| `src/commands/` | The command list and `help`; `account/` (login, logout, whoami) and `app/` (init, check, bundle, upload, dev).                                               |
| `src/project/`  | The app's folder on disk: its manifest, its files, and its scripts and how they are bundled.                                                                 |
| `src/bundle/`   | Building the app's zip from its folder.                                                                                                                      |
| `src/studio/`   | Talking to Studio: `api/` (the client, saved credentials, signing in), `sign-in/` (browser approval), `upload/` (uploading and Studio's review).             |
| `src/dev/`      | `blacksmith-apps dev`: `session/` runs it, `tunnel/` is the websocket to Studio, `screens/` serves `ui/`, `backend/` runs `server/`, `watch/` follows saves. |
| `src/scaffold/` | The starter files `init` writes: React by default, plain HTML with `--plain`.                                                                                |

Tests sit in a `__tests__` folder next to what they test; helpers they share are in `src/__tests__/`.
