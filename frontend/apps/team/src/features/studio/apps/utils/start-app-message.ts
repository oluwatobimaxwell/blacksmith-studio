/** What the chat is sent to start a dev app in it while its machine is asleep: the message wakes the chat, whose
 *  machine starts the chat's apps as it comes up. */
export function startAppMessage(name: string): string {
  return `Start ${name} in dev, so I can use it in its tab.`
}
