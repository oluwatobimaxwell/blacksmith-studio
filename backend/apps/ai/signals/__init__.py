from apps.ai.signals import canvas_retention, embedding, message_broadcast


def connect() -> None:
    canvas_retention.connect()
    embedding.connect()
    message_broadcast.connect()


__all__ = [
    'canvas_retention',
    'connect',
    'embedding',
    'message_broadcast',
]
