# The studio is the app's shell

**Status:** agreed, not built · **Builds on:** the studio's chats sidebar (`features/studio-panel`), the project layout
(`router/layouts/project-layout`), [new chat on first message](new-chat-on-first-message.md)

Every project page opens beside the studio's sidebar, the way Claude opens its library or plugins: the sidebar keeps its
place and the page fills the rest. There is one way around a project: the sidebar.

## Decisions

- **One frame.** The studio's frame becomes the project layout. The sidebar is drawn once and stays while the page
  beside it changes; a chat is one more page in it. The rail and the project bar go.
- **The sidebar, top to bottom:**
  - its head: hide the sidebar, and the project, to switch to another;
  - Chat or Code, with the small switch between them;
  - the pages, a row each with its rail icon: New chat, Search, Home, Projects, Work (sprints and tickets), Artifacts,
    Infrastructure, Security, Apps;
  - Recents, the chats of the kind the switch shows;
  - its foot: the person and their account menu, which the rail's foot holds today.
- **A page's row is current while it is open**, as a chat's row is while it is shown. Opening a page keeps the
  sidebar's switch, search and scroll as they were.
- **Addresses do not change.** Each page keeps its path; only what is around it changes. Links into the app keep
  working.
- **Search** is the row that opens the search the project bar has today (also on ⌘K).
- **Projects** opens the workspace's projects page beside the sidebar; picking one opens that project with its own
  sidebar. Projects shows the sidebar of the project last opened in the workspace; before any, or when that project
  can no longer open, it keeps the workspace's own frame.
- **Apps** is a page of the project (`/[projectId]/apps`), listing the workspace's apps beside the sidebar; it is no
  longer in the account menu.
- **One page frame:** every page beside the sidebar is a `ShellPage` (common), the kit's `Page` at one width (1040px)
  starting just under the bar; what a page shows inside it (a settings section, a server) adds no frame of its own.
- **No floating agent button:** the side chat panel opens from what hands it something (a dropped ticket, logs, a
  page's ask action).
- **Notices** (who is working, what needs fixing) move from the project bar to the sidebar, as one line under the head
  when there are any. **Notifications** stay on the bar's right, the bell opening their panel.
- **A page takes the form Claude's pages do:** it fills the space beside the sidebar as a chat does, with its title,
  then its own views as tabs and filters across its top (as Claude's Library has Recents, Artifacts, Code, and Plugins
  has All, Connectors, Skills), then its content. A page's own sidebar today (Work's sprints, Artifacts' folders,
  Infrastructure's environments, Security's views) becomes those tabs and filters; no page has a second sidebar.
- **Home stays,** as the project's overview, for now. Its parts (the project's standing, the queue, live activity, the
  sprint) are kept as they are, each one its own component, to become widgets a person arranges into a dashboard of
  their own later.
- **The person's account is at the sidebar's foot,** as Claude's is: their name and plan, opening the account menu,
  which reaches billing, members and the workspace's settings.
- **On a phone** the sidebar is a drawer, as it is in the studio today; the page fills the screen.
- **Settings** opens from the project's menu in the head as a modal of its own, like the workspace's, over the page it
  was opened from; closing it goes back there.

## Steps

1. **The frame.** The project layout draws the studio's sidebar and frame around every project page; the rail and bar
   go; the page rows, current as their page is open; the account at the sidebar's foot.
2. **The pages take Claude's form,** a page at a time: Work, Artifacts, Infrastructure, Security, Apps, Home; each
   page's own sidebar becomes tabs and filters across its top.
3. **Search and notices** move into the sidebar.
4. **Projects** beside the sidebar.
