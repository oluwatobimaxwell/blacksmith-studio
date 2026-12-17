# Contributing to Blacksmith Studio

Thanks for helping. Bug reports, fixes, docs and features are all welcome.

## Before you start

- **A bug:** open an issue with the steps to see it, unless one is open already.
- **A feature or a bigger change:** open an issue first and describe what you want to change and why. Agreeing on the
  approach before the code saves you rewriting it.
- **A security problem:** follow [SECURITY.md](SECURITY.md), not an issue.
- **A small fix** (a typo, a clear bug with an obvious fix): send the pull request straight away.

Look for issues labelled `good first issue` if you are new to the code.

## Sign the CLA

Before your first pull request can merge, you sign the [Contributor License Agreement](CLA.md). You keep the copyright
in your work; the agreement lets the project use it and license it, including under the licence Studio ships with. The
CLA Assistant asks you to sign by commenting on your pull request. You sign once, and it covers your later pull requests
too.

If you contribute as part of your job, check that your employer agrees, as the CLA asks you to confirm.

## Set up

Follow [Develop locally](README.md#develop-locally) in the README. You need Docker, Node 22 and Yarn 1, plus a Firebase
project for signing in and a DeepSeek or Anthropic key for the agent.

## Make the change

1. Fork the repository and create a branch from `main`.
2. Make the change, with tests.
3. Run the checks below.
4. Open a pull request against `main` and fill in its template.

### How the code is written

The conventions are in [CLAUDE.md](CLAUDE.md) and, in more detail, in [`.claude/skills/`](.claude/skills). The ones a
review checks first:

- **Backend:** object-oriented and modular. Every service is a class, one class per file, enums in `models/enums/`,
  and imports name the full path (`from apps.sprints.models import Task`).
- **Frontend:** UI comes from the kit (`@ui-kit/*`), never straight from Chakra. Pages compose, components render and
  hooks hold the logic. One component per file; mappings and helpers go in `utils/`.
- **Reuse before you write.** Search for an existing function or component first, and extend it rather than copying
  it.
- **Delete what your change leaves unused:** files, exports, props, fields.
- **Comments are rare.** Write one only to say why something is done a way that is not obvious.
- **Copy is plain.** Short, literal sentences that a new user understands.

### Tests

- Test names start with "should": `it('should show the overdue date', …)`, `def test_should_refuse_a_closed_sprint`.
- Page tests check behaviour, not snapshots.
- A change to an endpoint (views, serializers, URLs) also regenerates the API client: with the backend running, run
  `yarn openapi-ts` in `frontend/`.

### Checks

```bash
docker compose -f infra/docker-compose.yml exec backend python manage.py test   # backend tests
cd frontend && yarn test && yarn typecheck                                      # frontend tests and types
cd backend && uvx ruff format <files you changed>                               # backend formatting
cd frontend && npx prettier --write <files you changed>                          # frontend formatting
```

CI runs the tests and the typecheck on every pull request.

## Pull requests

- One change per pull request. Two unrelated fixes are two pull requests.
- The title says what the change does, as a sentence: "A closed sprint refuses new tickets".
- The description says why, what you changed, and how you checked it. Add a screenshot for a change people can see.
- Keep the branch up to date with `main`. A maintainer reviews it, and may ask for changes before it merges.

## Questions

Ask in an issue. For anything private, email info@theblacksmith.studio.
