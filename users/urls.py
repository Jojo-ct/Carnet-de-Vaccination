from django.urls import path
from . import views


urlpatterns=[
    path('enregistrer_enfant/',views.enregistrer_enfant),
    path('login/',views.login),
    path('update-password/',views.change_password),
    path('enfants/enregistrer/',views.enregistrer_enfant_vax),
    path('enfants/recherche/',views.recherche_enfant_dashboard)

]