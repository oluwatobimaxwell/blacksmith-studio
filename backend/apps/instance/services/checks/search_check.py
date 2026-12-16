import logging

from django.conf import settings

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

logger = logging.getLogger(__name__)


class SearchCheck(InstanceCheck):
    key = 'search'
    title = 'Search'
    group = CheckGroup.SEARCH
    kind = CheckKind.RECOMMENDED
    #: The first call may load the model from disk.
    timeout = 30

    def run(self, context):
        from apps.ai.services.embedding_service import EmbeddingService

        try:
            vector = EmbeddingService().embed_query('instance check')
        except Exception:  # noqa: BLE001 — any failure is the finding
            logger.warning('search check: the embedding model failed', exc_info=True)
            return CheckFinding.warning(
                'The search model did not load.',
                f'Check the backend can read {settings.EMBEDDING_MODEL}; it is downloaded on first use.',
            )
        if not vector:
            return CheckFinding.warning(
                'The search model gave nothing back.',
                f'Check EMBEDDING_PROVIDER and EMBEDDING_MODEL ({settings.EMBEDDING_MODEL}) in .env.',
            )
        return CheckFinding.passed('The search model is loaded.')
