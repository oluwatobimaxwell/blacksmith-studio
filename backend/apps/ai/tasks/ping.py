from celery import shared_task


@shared_task(name='ai.ping')
def ping() -> str:
    return 'pong'
