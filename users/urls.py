from django.urls import path
from . import views


urlpatterns=[
    path('enregistrer_enfant/',views.enregistrer_enfant),
    path('login/',views.login),
    path('update-password/',views.change_password),
    path('enfants/enregistrer/',views.enregistrer_enfant_vax),
    path('enfants/recherche/',views.recherche_enfant_dashboard),
    path('verify-otp/', views.verify_otp_view),
    path('generer-otp/', views.generer_otp),
    path("parent/update/", views.parent_update, name="update_parent_info"),
    path("superviseur/dashboard/", views.dashboard_superviseur),
    path("notifications/<str:id_enfant>/", views.notifications_enfant, name="notifications_enfant"),
]