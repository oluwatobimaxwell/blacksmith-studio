# The studio is the app's shell

**Status:** proposed · **Builds on:** the studio's chats sidebar (`features/studio-panel`), the project layout
(`router/layouts/project-layout`), [new chat on first message](new-chat-on-first-message.md)

Every project page opens beside the studio's sidebar, the way Claude opens its library or plugins: the sidebar keeps its
place and the page fills the rest. There is one way around a project: the sidebar.

## Decisions

- **One frame.** The studio's frame becomes the project layout. The sidebar is drawn once and stays while the page
  beside it changes; a chat is one more page in it. The rail and the project bar go.
- **The sidebar, top to bottom:**
  - its head: hide the sidebar, and the project, to switch to another;
  - Chat or Code, with the small switch between them;
  - the pages, a row each with its rail icon: New chat, Search, Projects, Work (sprints and tickets), Artifacts,
    Infrastructure, Security, Apps;
  - the chats search, then Recents, the chats of the kind the switch shows;
  - its foot: the person and their account menu, which the rail's foot holds today.
- **A page's row is current while it is open**, as a chat's row is while it is shown. Opening a page keeps the
  sidebar's switch, search and scroll as they were.
- **Addresses do not change.** Each page keeps its path; only what is around it changes. Links into the app keep
  working.
- **Search** is the row that opens the search the project bar has today (also on ⌘K).
- **Projects** opens the workspace's projects page beside the sidebar; picking one opens that project with its own
  sidebar.
- **Notices and notifications** (who is working, what needs fixing, the bell) move from the project bar to the
  sidebar: notifications as a row with its count, notices as one line under the head when there are any.
- **A page's own sidebar** (Work's sprints, Artifacts' folders, Infrastructure's environments, Security's views) is
  drawn inside the page, as its first column, not beside the chats sidebar.
- **On a phone** the sidebar is a drawer, as it is in the studio today; the page fills the screen.
- **Settings** stays in the project's menu in the head, as today.

## Open questions

1. **A page's own sidebar:** inside the page as its first column (above), or does the chats sidebar make way for it,
   with a back arrow to the chats, while the page is open?
2. **Home:** the project's overview has no row in the list above. Does it stay (a Home row, the first), or does the
   studio's new chat become the project's home?
3. **The account menu and workspace pages** (billing, members, workspace settings): reached from the sidebar's foot, as
   Claude's account is?

## Steps

1. **The frame.** The project layout draws the studio's sidebar and frame around every project page; the rail and bar
   go; the page rows, current as their page is open; the account at the sidebar's foot.
2. **The pages' own sidebars,** drawn as the answer to question 1 decides.
3. **Search, notices and notifications** move into the sidebar.
4. **Projects** beside the sidebar.
