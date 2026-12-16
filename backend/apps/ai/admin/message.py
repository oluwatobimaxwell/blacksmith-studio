from django.contrib import admin

from apps.ai.models import Message


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('conversation', 'role', 'sender_user', 'produced_by_run',
                    'stop_reason', 'created_at')
    list_filter = ('role',)
    readonly_fields = ('content_blocks',)
