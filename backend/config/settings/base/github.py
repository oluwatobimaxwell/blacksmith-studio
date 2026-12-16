"""GitHub — the OAuth grant, the App, and where its install lives.

Like `attachments.py` and `payments.py`, this module reads its own
environment rather than taking it from `env.py`. The three halves here
answer to each other: the OAuth client mints a user-to-server token,
that token holds whatever the App's installations hold, and the App is
identified one way for its private key (`GITHUB_APP_ID`) and another
for the page people install it from (`GITHUB_APP_SLUG`). Settings that
have to agree are easiest to keep in step sitting together.

Two things worth knowing before changing anything here:

*The callback URLs are shared with github.com.* Every entry in
`GITHUB_REDIRECT_URIS` must also be registered on the App, or GitHub
refuses the `redirect_uri` and the popup dies on a page nobody wrote.

*The private key arrives with its newlines escaped.* The prod deploy
renders this variable through a bash heredoc, and real newlines would
shatter the `.env` file — so the convention is literal `\n` between
rows, decoded on the way in. A no-op for blank values, and for values
that already carry real newlines.
"""

from config.settings.base.__utils__ import csv, text

# --- OAuth (the user's grant) ---
GITHUB_CLIENT_ID = text('GITHUB_CLIENT_ID')
GITHUB_CLIENT_SECRET = text('GITHUB_CLIENT_SECRET')
GITHUB_REDIRECT_URI = text(
    'GITHUB_REDIRECT_URI',
    'https://app.blacksmithexp.dev/auth/github/callback',
)
#: Extra callback URLs the frontend may ask for. Lets a second surface
#: (the org-admin app) own its own OAuth round-trip instead of bouncing
#: through the apprentice app.
GITHUB_REDIRECT_URIS = csv(
    'GITHUB_REDIRECT_URIS', default=(GITHUB_REDIRECT_URI,),
)

GITHUB_WEBHOOK_SECRET = text('GITHUB_WEBHOOK_SECRET')

# --- The Blacksmith App ---
#: JWT auth, so an installation can be looked up by repo without
#: enumerating every repo the App can see.
GITHUB_APP_ID = text('GITHUB_APP_ID')
GITHUB_APP_PRIVATE_KEY = text('GITHUB_APP_PRIVATE_KEY').replace('\\n', '\n')
#: The PEM as a mounted file, for deployments that would rather not
#: put a private key in an environment variable.
GITHUB_APP_PRIVATE_KEY_PATH = text('GITHUB_APP_PRIVATE_KEY_PATH')
#: The App's handle on github.com, which is what its install URL is
#: built from. Public — it is in every install link anyone is sent —
#: but per-App, so a staging App points at itself rather than at prod.
#: No default: GitHub sends people to the Setup URL of whichever App
#: they install, and falling back to another deployment's App sent
#: production installs to a localhost Setup URL. Production refuses to
#: start without it; local development supplies its own.
GITHUB_APP_SLUG = text('GITHUB_APP_SLUG')
