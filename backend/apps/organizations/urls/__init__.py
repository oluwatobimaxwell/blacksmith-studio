"""Per-domain URL modules. Aggregated under /api/organizations/.

Order matters — accept / token routes (no org_id) MUST be before the
org-id patterns so they don't collide with
`/<org_id>/managers|enrollments/...`.
"""

from .enrollment import urlpatterns as enrollment_urls
from .manager import urlpatterns as manager_urls
from .member import urlpatterns as member_urls
from .organization import urlpatterns as organization_urls
from .project_member import urlpatterns as project_member_urls
from .discipline import urlpatterns as discipline_urls

urlpatterns = [
    *manager_urls,        # /managers/accept/
    *enrollment_urls,     # /enrollments/accept/ + /<org_id>/enrollments/...
    *member_urls,         # /<org_id>/members/<user_id>/...
    *project_member_urls,  # /<org_id>/projects/<project_id>/members/...
    *discipline_urls,       # /<org_id>/disciplines/...
    *organization_urls,
]
