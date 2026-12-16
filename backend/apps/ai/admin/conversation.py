from django.contrib import admin

from apps.ai.models import Conversation, ConversationParticipant


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ('kind', 'title', 'project', 'last_message_at', 'created_at')
    list_filter = ('kind',)
    search_fields = ('title',)


@admin.register(ConversationParticipant)
class ConversationParticipantAdmin(admin.ModelAdmin):
    list_display = ('conversation', 'user', 'agent_slug', 'role_in_convo', 'created_at')
    list_filter = ('role_in_convo', 'agent_slug')
