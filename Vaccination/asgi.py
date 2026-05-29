"""
ASGI config for Vaccination project.

It exposes the ASGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/6.0/howto/deployment/asgi/
"""
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from django.urls import path
from users.consumers import DashboardConsumer

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Vaccination.settings')

application = ProtocolTypeRouter({
    # 1. Gestion du HTTP normal (API Rest, Admin, etc.)
    "http": get_asgi_application(),
    
    # 2. Gestion des WebSockets
    "websocket": URLRouter([
        #  CORRECTION : .as_asgi() permet à Channels de comprendre votre Consumer
        path("ws/dashboard/", DashboardConsumer.as_asgi()), 
    ])
})
