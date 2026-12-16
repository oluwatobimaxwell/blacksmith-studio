from dotenv import load_dotenv

load_dotenv()

# Imported here rather than at the top: reaching into `.base` runs the
# whole settings package, and every module in it reads the environment
# — which has to be the one `load_dotenv` has just put in place.
from .base.__utils__ import text  # noqa: E402

# Private, so the star import below cannot replace it: `.base` has a
# module named `env`, and a public `env` here was that module by the time
# it was compared, which put production on the development settings.
_ENVIRONMENT = text('DJANGO_ENV', 'development')

from .base import *  # noqa: F401, F403, E402

if _ENVIRONMENT == 'production':
    from .production import *  # noqa: F401, F403
else:
    from .development import *  # noqa: F401, F403
