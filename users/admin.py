from django.contrib import admin
from .models import Agents,Enfant,Parent,Centre,Stock,Rappel,JournalAudit
admin.site.register(Agents) 
admin.site.register(Enfant)
admin.site.register(Parent)
admin.site.register(Centre)
admin.site.register(Stock)
admin.site.register(Rappel)
admin.site.register(JournalAudit)
