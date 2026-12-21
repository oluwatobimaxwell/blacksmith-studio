"""The shell a box runs on the folder of a Studio app a chat works on: beside the repository, a git history of its own,
filled from the app's latest save and packed back into a new one.

The folder's mark, `.git/studio-save`, is `<save id> <commit>`: the save it holds and the commit that save's files are,
so what changed since is what lies past that commit."""

from __future__ import annotations

__all__ = [
    'APPS_KIT', 'BUNDLE_APP', 'MERGE_SAVE', 'PUT_FILE', 'READ_MARK', 'REMOVE_APP', 'SAVED_AS', 'SAVE_APP', 'SET_VERSION',
    'UNPACK_APP',
]

#: Where the image keeps the apps packages: an app's folder links their `node_modules`, so its imports resolve with
#: nothing from npm.
APPS_KIT = '/opt/blacksmith-apps'

#: What changed committed, when anything did; a commit that fails fails the script, so nothing is taken as saved.
_COMMIT_ALL = (
    'git add --all; if ! git diff --cached --quiet; then '
    'git -c user.name="$A" -c user.email="$E" commit -q --no-verify -m "Saved in Studio" >/dev/null; fi; '
)
#: Whether git still has a file unresolved: only `git add` or `git rm` settles one, never what is in the file.
_UNRESOLVED = '[ -n "$(git ls-files -u)" ]'
_MARK = 'printf "%s %s" "$S" "$(git rev-parse HEAD)" > .git/studio-save'

#: `$0` the folder. Its mark, then ` clash` while git has a file unresolved; nothing when there is no folder.
READ_MARK = (
    'cat "$0/.git/studio-save" 2>/dev/null || true; '
    f'if [ -d "$0/.git" ] && (cd "$0" && {_UNRESOLVED}); then printf " clash"; fi'
)

#: `$0` the folder, `$1` a link to the zip or '' for an app not saved yet, `$2` the kit, `$3` the save's id. Made anew:
#: a repository of its own over an empty first commit, standing where a clone's default branch would so a read of the
#: folder keeps every file, then a commit of what the zip held, with `node_modules` and `dist` never part of it.
UNPACK_APP = (
    'set -e; S="$3"; rm -rf "$0"; mkdir -p "$0"; cd "$0"; '
    'if [ -n "$1" ]; then curl -fsSL "$1" -o /tmp/app.zip; python3 -m zipfile -e /tmp/app.zip .; rm -f /tmp/app.zip; fi; '
    'git init -q -b main; printf "node_modules\\ndist\\n" >> .git/info/exclude; '
    'git -c user.name=Studio -c user.email=studio@localhost commit -q --allow-empty --no-verify -m "Nothing yet"; '
    'git update-ref refs/remotes/origin/HEAD HEAD; '
    'if [ -d "$2/node_modules" ]; then ln -sfn "$2/node_modules" node_modules; fi; '
    'git add --all; git -c user.name=Studio -c user.email=studio@localhost commit -q --allow-empty --no-verify '
    f'-m "The latest save"; {_MARK}'
)

#: `$0` the folder, `$1` the author, `$2` their email, `$3` where the zip goes, `$4` the mark's commit. What changed is
#: committed: `head <sha>`, then, only when that is past the mark's commit, what is committed packed: `size <bytes>`.
#: Only `unsettled`, with nothing staged or committed, while git has a file unresolved.
SAVE_APP = (
    'set -e; cd "$0"; A="$1"; E="$2"; '
    f'if {_UNRESOLVED}; then echo unsettled; exit 0; fi; ' + _COMMIT_ALL + 'H=$(git rev-parse HEAD); echo "head $H"; '
    'if [ "$H" != "$4" ]; then git archive --format=zip -o "$3" HEAD; echo "size $(stat -c %s "$3")"; fi'
)

#: `$0` the folder, `$1` the author, `$2` their email, `$3` a link to a newer save's zip, `$4` its id, `$5` the mark's
#: commit. The chat's own changes committed, the newer save's files committed over the mark's commit, and the two merged:
#: `merged`, or `conflict` with the clashes left in the files for the agent to settle, the mark the newer save either way.
#: A merge git would not start fails the script, the mark left as it was.
MERGE_SAVE = (
    'set -e; cd "$0"; A="$1"; E="$2"; S="$4"; ' + _COMMIT_ALL + 'T=$(mktemp -d); '
    'curl -fsSL "$3" -o "$T.zip"; python3 -m zipfile -e "$T.zip" "$T"; rm -f "$T.zip"; '
    'I="$T.index"; GIT_INDEX_FILE="$I" git --work-tree="$T" add --all; W=$(GIT_INDEX_FILE="$I" git write-tree); '
    'rm -rf "$T" "$I"; '
    'C=$(git -c user.name=Studio -c user.email=studio@localhost commit-tree "$W" -p "$5" -m "Saved in another chat"); '
    'if git -c user.name="$A" -c user.email="$E" merge -q --no-edit "$C" >/dev/null 2>&1; then R=merged; '
    'elif [ -f .git/MERGE_HEAD ]; then R=conflict; else exit 1; fi; '
    'printf "%s %s" "$S" "$C" > .git/studio-save; echo "$R"'
)

#: `$0` the folder, `$1` the save it now is.
SAVED_AS = 'cd "$0"; S="$1"; ' + _MARK

#: `$0` the folder. Gone from the sandbox.
REMOVE_APP = 'rm -rf "$0"'

#: `$0` the folder, `$1` the version. Written into its manifest.json, the rest of the manifest as it was.
SET_VERSION = (
    'cd "$0" && python3 -c \'import json, sys; m = json.load(open("manifest.json")); m["version"] = sys.argv[1]; '
    'open("manifest.json", "w").write(json.dumps(m, indent=2) + "\\n")\' "$1"'
)

#: `$0` the folder, `$1` where the bundle goes. Built by the CLI: its size in bytes, or what the CLI said.
BUNDLE_APP = 'cd "$0" && blacksmith-apps bundle . --out "$1" >/tmp/bundle.log 2>&1 && stat -c %s "$1" || cat /tmp/bundle.log'

#: `$0` the file, `$1` a signed link to PUT it to, `$2` its type.
PUT_FILE = 'curl -fsS -X PUT -H "Content-Type: $2" --upload-file "$0" "$1"'

#: `$0` the file. Gone, if it was there.
DROP_FILE = 'rm -f "$0"'

#: Where `dev` keeps its sign-in, its process and what it says, inside the box, away from the apps' folders.
DEV_HOME = '/tmp/blacksmith-dev'
DEV_KEY = f'{DEV_HOME}/key'

#: Whether `dev` has a sign-in in this box yet.
HAS_DEV_KEY = f'test -s {DEV_KEY}'

#: `$0` Studio's address, `$1` the workspace's id, `$2` its name, `$3` a key to keep, or '', then the apps' folders.
#: `dev` started on its own for each folder, reading the key kept, unless it runs there already.
START_DEV = (
    f'mkdir -p {DEV_HOME} && chmod 700 {DEV_HOME} || exit 1; '
    f'if [ -n "$3" ]; then (umask 077; printf %s "$3" > {DEV_KEY}); fi; '
    'U="$0" W="$1" N="$2"; shift 3; '
    'for F; do '
    # Running unless gone or a zombie: nothing in the box reaps a `dev` that exited, so its pid stays taken.
    f'P={DEV_HOME}/"$(basename "$F")".pid; '
    'Q=$(cat "$P" 2>/dev/null); S=$([ -n "$Q" ] && sed "s/.*) //" /proc/"$Q"/stat 2>/dev/null | cut -c1); '
    '[ -n "$S" ] && [ "$S" != Z ] && continue; '
    'cd "$F" || exit 1; '
    f'BLACKSMITH_STUDIO_URL="$U" BLACKSMITH_APPS_WORKSPACE_ID="$W" BLACKSMITH_APPS_WORKSPACE_NAME="$N" '
    f'BLACKSMITH_APPS_KEY="$(cat {DEV_KEY})" setsid nohup blacksmith-apps dev . '
    f'> {DEV_HOME}/"$(basename "$F")".log 2>&1 < /dev/null & '
    'echo $! > "$P"; '
    'done'
)

#: `$0` the folder's name. Its `dev` stopped, if it runs, with all it started: `setsid` made it lead its own group.
STOP_DEV = f'P={DEV_HOME}/"$0".pid; [ -f "$P" ] && kill -- -"$(cat "$P")" 2>/dev/null; rm -f "$P"; exit 0'
