"""The shell a box runs on the folder of a Studio app a chat works on: beside the repository, a git history of its own,
filled from the app's latest save and packed back into a new one."""

from __future__ import annotations

__all__ = ['APPS_KIT', 'PUT_FILE', 'READ_SAVE', 'SAVED_AS', 'SAVE_APP', 'UNPACK_APP']

#: Where the image keeps the apps packages: an app's folder links their `node_modules`, so its imports resolve with
#: nothing from npm.
APPS_KIT = '/opt/blacksmith-apps'

#: `$0` the folder. The save it was last filled from or saved as; nothing when there is no folder.
READ_SAVE = 'cat "$0/.git/studio-save" 2>/dev/null || true'

#: `$0` the folder, `$1` a link to the zip or '' for an app not saved yet, `$2` the kit, `$3` the save's id. Made anew:
#: a repository of its own over an empty first commit, standing where a clone's default branch would so a read of the
#: folder keeps every file, then a commit of what the zip held, with `node_modules` and `dist` never part of it.
UNPACK_APP = (
    'set -e; rm -rf "$0"; mkdir -p "$0"; cd "$0"; '
    'if [ -n "$1" ]; then curl -fsSL "$1" -o /tmp/app.zip; python3 -m zipfile -e /tmp/app.zip .; rm -f /tmp/app.zip; fi; '
    'git init -q -b main; printf "node_modules\\ndist\\n" >> .git/info/exclude; '
    'git -c user.name=Studio -c user.email=studio@localhost commit -q --allow-empty --no-verify -m "Nothing yet"; '
    'git update-ref refs/remotes/origin/HEAD HEAD; '
    'if [ -d "$2/node_modules" ]; then ln -sfn "$2/node_modules" node_modules; fi; '
    'git add --all; git -c user.name=Studio -c user.email=studio@localhost commit -q --allow-empty --no-verify '
    '-m "The latest save"; printf "%s" "$3" > .git/studio-save'
)

#: `$0` the folder, `$1` the author, `$2` their email, `$3` where the zip goes. What changed is committed, and what is
#: committed packed: `head <sha>`, then `size <bytes>`.
SAVE_APP = (
    'set -e; cd "$0"; git add --all; '
    'git -c user.name="$1" -c user.email="$2" commit -q --no-verify -m "Saved in Studio" || true; '
    'echo "head $(git rev-parse HEAD)"; git archive --format=zip -o "$3" HEAD; echo "size $(stat -c %s "$3")"'
)

#: `$0` the folder, `$1` the save it now is.
SAVED_AS = 'printf "%s" "$1" > "$0/.git/studio-save"'

#: `$0` the file, `$1` a signed link to PUT it to, `$2` its type.
PUT_FILE = 'curl -fsS -X PUT -H "Content-Type: $2" --upload-file "$0" "$1"'
