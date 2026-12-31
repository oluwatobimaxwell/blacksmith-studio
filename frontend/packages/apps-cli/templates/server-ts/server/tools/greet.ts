import type { AppTool } from '@blacksmith/apps-sdk/server'

/** greet: the agent says hello to someone by name. */
export const greet: AppTool<{ name: string }> = {
  name: 'greet',
  inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
  run: ({ name }) => `Hello, ${name}.`,
}
