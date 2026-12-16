/** What an empty workspace says: start the first project, for someone who may; wait to be added, for anyone else. */
export function workspaceEmptyCopy(canCreate: boolean): { title: string; description: string } {
  return canCreate
    ? {
        title: 'No projects yet',
        description: 'Start the first project, and its sprints, environments and pull requests show up here.',
      }
    : {
        title: 'No projects yet',
        description: 'When someone adds you to a project in this workspace, it shows up here.',
      }
}
