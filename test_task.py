from django.utils import timezone
import datetime
import importlib
import gestion_vaccinations.tasks as t
importlib.reload(t)
from users.models import Enfant

aujourd_hui = timezone.now().date()
j_moins_1 = aujourd_hui + datetime.timedelta(days=1)

for enfant in Enfant.objects.select_related('parent').all():
    parent = enfant.parent
    if not parent:
        continue
    _, prochains_rdv = t.calculer_situation_vaccinale(enfant)
    vaccins_j1 = [r["vaccin"] for r in prochains_rdv if r["date"] == j_moins_1]
    if vaccins_j1:
        print(f"Enfant: {enfant.firstname} → vaccins J-1: {vaccins_j1}")

print("Résultat tâche:", t.rappels_a_venir())