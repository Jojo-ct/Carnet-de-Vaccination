from django.urls import path
from . import views


urlpatterns = [
    path('enfants/<str:id_child>/', views.espace_vaccinal_enfant_view, name='espace-vaccinal-enfant'),
    path('rendezvous/programmer/',views.programmer_rendez_vous_view, name='programmer-rdv'),
    path('enfants/<str:id_child>/vacciner/',views.vacciner)
]