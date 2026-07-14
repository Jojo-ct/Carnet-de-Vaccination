# tasks.py — Rappels vaccinaux CarnetVax
# Tâches Celery périodiques utilisant la même logique
# que espace_vaccinal_enfant_view pour déterminer
# les retards et les prochains rendez-vous.

from celery import shared_task
from django.utils import timezone
import datetime

from users.models import Enfant
from gestion_vaccinations.models import Vaccin, Vaccination, RendezVous
from users.models import Rappel  # adapte le chemin si besoin


# ═══════════════════════════════════════════════════════
#  UTILITAIRE — Simulation SMS
# ═══════════════════════════════════════════════════════

def simuler_sms(numero: str, message: str):
    print(f"[SMS SIMULÉ] → {numero}")
    print(f"  Message : {message}")
    print("-" * 60)


# ═══════════════════════════════════════════════════════
#  UTILITAIRE — Même logique que espace_vaccinal_enfant_view
#  Retourne (vaccins_en_retard, prochains_rdv_data)
#  prochains_rdv_data : liste de dict {"vaccin": obj, "date": date}
# ═══════════════════════════════════════════════════════

def calculer_situation_vaccinale(enfant):
    aujourd_hui = timezone.now().date()

    # Vaccinations effectuées
    vaccinations_effectuees = Vaccination.objects.filter(
        enfant=enfant
    ).select_related('vaccin')

    id_vaccins_faits = set()
    date_vaccination = {}

    for v in vaccinations_effectuees:
        if v.vaccin:
            id_vaccins_faits.add(v.vaccin.id)
            date_vaccination[v.vaccin.id] = v.date_administration

    # Rendez-vous planifiés futurs
    rdv_programmes = RendezVous.objects.filter(
        enfant=enfant,
        date_programmee__gte=aujourd_hui
    ).select_related('vaccin')

    dict_rdv_existants   = {rdv.vaccin.id: rdv.date_programmee for rdv in rdv_programmes if rdv.vaccin}
    id_vaccins_planifies = set(dict_rdv_existants.keys())

    # Tous les vaccins groupés par nom
    tous_les_vaccins = list(Vaccin.objects.all().order_by('nom', 'dosage'))
    vaccins_par_nom  = {}
    for vaccin in tous_les_vaccins:
        vaccins_par_nom.setdefault(vaccin.nom, []).append(vaccin)

    vaccins_en_retard  = []  # liste d'objets Vaccin
    prochains_rdv_data = []  # liste de dict {"vaccin": obj, "date": date ou None}

    for nom, doses in vaccins_par_nom.items():
        doses = sorted(doses, key=lambda d: d.dosage or 0)
        date_dose_prec = None

        for dose in doses:

            # Déjà reçue
            if dose.id in id_vaccins_faits:
                date_dose_prec = date_vaccination[dose.id]
                continue

            est_premiere = (dose.dosage is None or dose.dosage <= 1)

            # ── Calcul de la date limite ───────────────────────
            if est_premiere:
                date_limite = enfant.date_naissance + datetime.timedelta(days=dose.age_cible)
            else:
                dose_prec_obj = next((d for d in doses if d.dosage == dose.dosage - 1), None)
                intervalle    = (dose.age_cible - dose_prec_obj.age_cible) if dose_prec_obj else dose.age_cible

                if date_dose_prec is not None:
                    date_limite = date_dose_prec + datetime.timedelta(days=intervalle)
                else:
                    date_limite = enfant.date_naissance + datetime.timedelta(days=dose.age_cible)

            # ── Statut ────────────────────────────────────────
            if date_limite < aujourd_hui:
                

                rdv_date = dict_rdv_existants.get(dose.id)
                if rdv_date:
                    prochains_rdv_data.append({"vaccin": dose, "date": rdv_date})
                    date_dose_prec = rdv_date
                else:
                    vaccins_en_retard.append(dose)
                    date_dose_prec = None

            else:
                # À venir
                date_effective = dict_rdv_existants.get(dose.id, date_limite)
                prochains_rdv_data.append({"vaccin": dose, "date": date_effective})
                date_dose_prec = date_effective

    return vaccins_en_retard, prochains_rdv_data


# ═══════════════════════════════════════════════════════
#  TÂCHE 1 — Rappels vaccins à venir (J-7 et J-1)
#  Planification : tous les jours à 8h00
# ═══════════════════════════════════════════════════════

@shared_task(name="rappels_a_venir")
def rappels_a_venir():
    aujourd_hui = timezone.now().date()
    j_moins_7   = aujourd_hui + datetime.timedelta(days=7)
    j_moins_1   = aujourd_hui + datetime.timedelta(days=1)
    nb_envoyes  = 0

    enfants = Enfant.objects.select_related('parent').all()

    for enfant in enfants:
        parent = enfant.parent
        if not parent:
            continue

        _, prochains_rdv = calculer_situation_vaccinale(enfant)

        # Vaccins prévus dans 7 jours
        vaccins_j7 = [r["vaccin"] for r in prochains_rdv if r["date"] == j_moins_7]
        # Vaccins prévus demain
        vaccins_j1 = [r["vaccin"] for r in prochains_rdv if r["date"] == j_moins_1]

        
        for cas, vaccins, date_rdv, delai_txt in [
            ("a_venir_j7", vaccins_j7, j_moins_7, "dans 7 jours"),
            ("a_venir_j1", vaccins_j1, j_moins_1, "demain"),
        ]:
            if not vaccins:
                continue
            for v in vaccins:
               dose_txt = f" (dose {v.dosage})" if v.dosage else ""
            noms_vaccins = ", ".join(f"{v.nom}{dose_txt}" for v in vaccins)
            content = (
                f"Rappel PEV Bénin : Votre enfant {enfant.firstname} {enfant.lastname} "
                f"doit recevoir le(s) vaccin(s) suivant(s) {delai_txt} "
                f"({date_rdv.strftime('%d/%m/%Y')}) : {noms_vaccins}. "
                f"Présentez-vous au centre de santé le plus proche."
            )

            deja_envoye = Rappel.objects.filter(
                enfant=enfant,
                type=cas,
                created_at=aujourd_hui
            ).exists()

            if deja_envoye:
                continue

            rappel = Rappel.objects.create(
                enfant=enfant,
                type=cas,
                is_read=False,
                content=content
            )
            rappel.vaccins.set(vaccins)

            numero = parent.phone_number_mum or parent.phone_number_dad
            if numero:
                simuler_sms(numero, content)

            nb_envoyes += 1

    print(f"[rappels_a_venir] {nb_envoyes} rappels envoyés pour {aujourd_hui}")
    return f"{nb_envoyes} rappels à venir traités"


# ═══════════════════════════════════════════════════════
#  TÂCHE 2 — Rappels vaccins en retard (tous les 14 jours)
#  Planification : toutes les 2 semaines
#  Limite : 5 envois max par enfant
# ═══════════════════════════════════════════════════════

@shared_task(name="rappels_retard")
def rappels_retard():
    aujourd_hui = timezone.now().date()
    nb_envoyes  = 0

    enfants = Enfant.objects.select_related('parent').all()

    for enfant in enfants:
        parent = enfant.parent
        if not parent:
            continue

        vaccins_en_retard, _ = calculer_situation_vaccinale(enfant)

        if not vaccins_en_retard:
            continue

        # On garde uniquement les vaccins qui n'ont pas encore atteint 5 rappels
        # On garde uniquement les vaccins qui n'ont pas encore atteint 5 rappels
        vaccins_a_rappeler = []
        for vaccin in vaccins_en_retard:
            nb_rappels_vaccin = Rappel.objects.filter(
                enfant=enfant,
                type="retard",
                vaccins=vaccin
            ).count()
            if nb_rappels_vaccin < 5:
                vaccins_a_rappeler.append(vaccin)  # ← objet complet

        if not vaccins_a_rappeler:
            continue

        # Construction du message groupé
        lignes = []
        for vaccin in vaccins_a_rappeler:
            dose_txt = f" (dose {vaccin.dosage})" if vaccin.dosage else ""
            lignes.append(f"- {vaccin.nom}{dose_txt}")

        noms_vaccins = "\n".join(lignes)
        content = (
            f"ALERTE RETARD PEV Bénin : Votre enfant {enfant.firstname} {enfant.lastname} "
            f"est en retard pour le(s) vaccin(s) suivant(s) :\n{noms_vaccins}\n"
            f"Veuillez vous présenter au centre de santé le plus proche."
        )

        rappel = Rappel.objects.create(
            enfant=enfant,
            type="retard",
            is_read=False,
            content=content
        )
        rappel.vaccins.set(vaccins_a_rappeler)  # ← directement la liste d'objets

        numero = parent.phone_number_mum or parent.phone_number_dad
        if numero:
            simuler_sms(numero, content)

        nb_envoyes += 1

    print(f"[rappels_retard] {nb_envoyes} rappels de retard envoyés pour {aujourd_hui}")
    return f"{nb_envoyes} rappels retard traités"