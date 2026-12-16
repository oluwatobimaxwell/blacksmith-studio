"""FastEmbed provider — local ONNX-based embedding, no API key, $0.

Default model is `BAAI/bge-small-en-v1.5` (384 dim, ~130MB cached on
first call). The model is loaded lazily into a process-local cache;
subsequent calls in the same process reuse it.

For Celery deployments with many workers, the first embed call in
each worker pays the model-load cost (~1-3 seconds). Subsequent calls
are ~50ms each on CPU.
"""

from __future__ import annotations

import fcntl
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path
from threading import Lock

from apps.ai.framework.embeddings.base import (
    EmbeddingProvider,
    EmbeddingProviderUnavailable,
    EmbeddingResponse,
)

DEFAULT_MODEL = 'BAAI/bge-small-en-v1.5'
DEFAULT_DIMENSIONS = 384


# Process-wide cache so the ONNX model is loaded once per worker even
# if multiple `FastEmbedProvider` instances get created over the
# lifetime of the process.
_MODEL_CACHE: dict[str, object] = {}
_MODEL_LOCK = Lock()

# Inside fastembed's own cache dir, resolved as fastembed resolves it, so
# containers sharing that dir as a volume share the lock too.
_DOWNLOAD_LOCK_PATH = Path(os.getenv('FASTEMBED_CACHE_PATH', Path(tempfile.gettempdir()) / 'fastembed_cache')) / '.download.lock'


@contextmanager
def _download_guard():
    """Let one process at a time take a cache miss.

    fastembed writes the model into a cache directory shared by every
    process on the box, without a lock of its own. A prefork worker
    pool that all miss at once interleaves those writes and leaves a
    half-written model dir behind — which then fails every later load
    with `ONNXRuntimeError: NoSuchFile`, and keeps failing, because as
    far as fastembed is concerned the model is already downloaded.

    The image pre-warms the cache so this path is normally never taken,
    but that warm is best-effort (HuggingFace rate-limits), so the cold
    path has to be safe standing alone.
    """
    try:
        handle = _DOWNLOAD_LOCK_PATH.open('w')
    except OSError:
        # Nowhere writable to put the lock. An unguarded load is worse
        # than a guarded one and better than no embeddings at all.
        yield
        return

    try:
        fcntl.flock(handle, fcntl.LOCK_EX)
        yield
    finally:
        handle.close()


def _load_model(name: str):
    with _MODEL_LOCK:
        cached = _MODEL_CACHE.get(name)
        if cached is not None:
            return cached
        from fastembed import TextEmbedding

        try:
            with _download_guard():
                model = TextEmbedding(model_name=name)
        except Exception as exc:
            # A cold-start download can fail on HuggingFace's rate
            # limit. Raising the provider's own error is what makes
            # `ai.refresh_embedding` retry it rather than dropping the
            # row's vector on the floor.
            raise EmbeddingProviderUnavailable(
                f'FastEmbed could not load {name}: {exc}',
            ) from exc

        _MODEL_CACHE[name] = model
        return model


class FastEmbedProvider(EmbeddingProvider):
    vendor = 'fastembed'

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        *,
        dimensions: int = DEFAULT_DIMENSIONS,
    ) -> None:
        super().__init__()
        self._model = model
        self._dimensions = dimensions
        self._embedder = None

    def embed_texts(self, texts: list[str]) -> EmbeddingResponse:
        embedder = self._embedder or _load_model(self._model)
        self._embedder = embedder
        try:
            vectors = [list(v) for v in embedder.embed(texts)]
        except Exception as exc:
            raise EmbeddingProviderUnavailable(
                f'FastEmbed call failed: {exc}',
            ) from exc

        # Token count isn't surfaced by fastembed. Character length is a
        # cheap stand-in so the LLMUsage row still tracks something
        # comparable across providers — never used for billing here
        # because fastembed is free.
        return EmbeddingResponse(
            vectors=vectors,
            input_tokens=sum(len(t) for t in texts),
        )
