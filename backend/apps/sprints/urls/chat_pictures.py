from django.urls import path

from apps.sprints.views.chat_picture import chat_picture

urlpatterns = [
    path('<str:token>', chat_picture, name='chat-picture'),
]
