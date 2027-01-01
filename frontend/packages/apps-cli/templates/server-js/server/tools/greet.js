/** greet: the agent says hello to someone by name. */
export const greet = {
  name: 'greet',
  inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
  run: ({ name }) => `Hello, ${name}.`,
}
