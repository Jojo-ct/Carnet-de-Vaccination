from django.urls import path
from . import views


urlpatterns=[
    path('enregistrer_enfant/',views.enregistrer_enfant),

]