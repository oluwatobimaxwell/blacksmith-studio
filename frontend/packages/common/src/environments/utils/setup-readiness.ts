import type { MachineChoice } from '@blacksmith/api'
import type { ChecklistItem } from '../../checklist'
import { isOpenToWeb } from './server-reach'

/** What an environment needs before it deploys and serves, each met or not: somewhere to deploy, its server online
 *  and open on ports 80 and 443. The ports do not stop a deploy, but its address will not load without them. Web
 *  services are not needed: a project may serve nothing on the web. */
export function deployChecklist(
  server: Pick<MachineChoice, 'state' | 'reach'> | null,
  serverFix: string,
): ChecklistItem[] {
  return [
    { label: 'Somewhere to deploy', isMet: !!server, fix: serverFix },
    {
      label: 'The server is online',
      isMet: server?.state === 'online',
      fix: 'Check the server is on and can reach the internet.',
    },
    {
      label: 'Open on ports 80 and 443',
      isMet: isOpenToWeb(server),
      fix: "Open them in the server's firewall, so its address loads.",
    },
  ]
}
