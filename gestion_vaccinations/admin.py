from django.contrib import admin

from .models import Vaccin,Vaccination,RendezVous
admin.site.register(Vaccination)
admin.site.register(Vaccin) 
admin.site.register(RendezVous)

