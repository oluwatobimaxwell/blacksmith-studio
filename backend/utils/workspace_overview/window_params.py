from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter

#: The date window every dashboard takes.
WINDOW_PARAMS = [
    OpenApiParameter('date_from', OpenApiTypes.DATE, description='Inclusive start. Defaults to 29 days before date_to.'),
    OpenApiParameter('date_to', OpenApiTypes.DATE, description='Inclusive end. Defaults to today.'),
]
