/** The layout of an app's backend, for its guide, in the language its files end in: one job per layer, so no file has
 *  to grow long. */
export function serverLayout(ext: 'ts' | 'js'): string {
  return `server/
  index.${ext}              wiring only: new AppServer({ routes, tools, onEvent }).listen()
  routes/               one route per file: { method, path, run }; reads the request, calls a service, answers;
                        index.${ext} lists them
  checks/               one check per kind of input: takes a body, gives what is valid or throws RouteRefusal(400)
  services/             the app's rules, one class per file; calls stores, never storage itself
  stores/               one class per kind of data kept: the only code that reads or writes \`request.backend.storage\`
  tools/                one agent tool per file; index.${ext} lists them
  events/               one handler per event the app listens to
  utils/                small pure helpers`
}
