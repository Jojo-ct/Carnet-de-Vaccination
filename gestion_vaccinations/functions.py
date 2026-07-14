from datetime import date,timedelta
import holidays
from .models import Vaccin,Vaccination,RendezVous
from users.models import Enfant,Agents,Parent
from django.utils import timezone
import datetime


def age(date1,date2):
        diff=date2-date1
        days=diff.days
        a=days/365
        m=days/30
        s=days/7

        if int(a) > 0:
            return f"{int(a)} années"
        elif int(m) > 0:
            return f"{int(m)} mois"
        elif int(s) > 0:
            return f"{int(s)} semaines"
        else:
            return f"{days} jours"

def ferie_ou_weekend(date_cible):
    feries=holidays.HolidayBase()
    feries.append({
    date(2026, 1, 1): "Jour de l'an",
    date(2026, 1, 8): "Fête du Vodoun",
    date(2026, 1, 9): "Fête du Vodoun",
    date(2026, 1, 10): "Fête du Vodoun",
    date(2026, 4, 6): "Lundi de Pâques",
    date(2026, 5, 1): "Fête du Travail",
    date(2026, 5, 14): "Ascension",
    date(2026, 5, 25): "Lundi de Pentecôte",
    date(2026, 5, 27): "Tabaski (Aïd el-Adha)",
    date(2026, 8, 1): "Fête Nationale",
    date(2026, 8, 15): "Assomption",
    date(2026, 11, 1): "Toussaint",
    date(2026, 12, 25): "Noël",
    })
    if date_cible in feries:
        return True
    if date_cible.weekday() >= 5:
        return True
    return False

def date_rendez_vous(date_normale):
    if ferie_ou_weekend(date_normale):
        date_rendez_vous=date_normale+timedelta(days=1)
        while ferie_ou_weekend(date_rendez_vous):
          date_rendez_vous=date_rendez_vous+timedelta(days=1)
    return date_rendez_vous


def dossier_enfant(parent_id, enfant_id):
    parent = Parent.objects.get(id=parent_id)
    enfant = Enfant.objects.get(id=enfant_id)

    aujourd_hui = timezone.now().date()

    # ── 1. Historique des vaccinations effectuées ──────────────────
    vaccinations_effectuees = Vaccination.objects.filter(
        enfant=enfant
    ).select_related('vaccin', 'agent')

    historique_data  = []
    id_vaccins_faits = set()
    date_vaccination = {}  # vaccin.id → date réelle d'administration

    for v in vaccinations_effectuees:
        if not v.vaccin:
            continue
        id_vaccins_faits.add(v.vaccin.id)
        date_vaccination[v.vaccin.id] = v.date_administration

        nom_agent    = "Agent PEV"
        centre_agent = "Centre de Santé"
        if v.agent:
            nom_agent = f"{v.agent.firstname} {v.agent.lastname}"
            if getattr(v.agent, 'centre', None):
                centre_agent = v.agent.centre.nom

        historique_data.append({
            "id":     v.id,
            "nom":    f'{v.vaccin.nom} (dose {v.vaccin.dosage})' if v.vaccin.dosage else v.vaccin.nom,
            "date":   v.date_administration.strftime('%d/%m/%Y') if v.date_administration else "N/A",
            "agent":  nom_agent,
            "centre": centre_agent,
        })

    # ── 2. Rendez-vous planifiés (aujourd'hui et futurs) ───────────
    rdv_programmes = RendezVous.objects.filter(
        enfant=enfant,
        date_programmee__gte=aujourd_hui
    ).select_related('vaccin')

    dict_rdv_existants   = {rdv.vaccin.id: rdv.date_programmee for rdv in rdv_programmes if rdv.vaccin}
    id_vaccins_planifies = set(dict_rdv_existants.keys())

    # ── 3. Chargement et groupement des vaccins ───────────────────
    tous_les_vaccins = list(Vaccin.objects.all().order_by('nom', 'dosage'))

    vaccins_par_nom = {}
    for vaccin in tous_les_vaccins:
        vaccins_par_nom.setdefault(vaccin.nom, []).append(vaccin)

    vaccins_en_retard  = []
    prochains_rdv_data = []

    # ── 4. Traitement série par série ─────────────────────────────
    VACCINS_NON_RATTRAPABLES = {"BCG", "Polio"}
    DOSES_NON_RATTRAPABLES = {1, None}  # dose 1 ou dose unique
    def _est_non_rattrapable(dose):
        """BCG ou Polio dose 1 manqués → on les ignore définitivement."""
        return (
        dose.nom in VACCINS_NON_RATTRAPABLES
        and dose.dosage in DOSES_NON_RATTRAPABLES
    )
    for nom, doses in vaccins_par_nom.items():
        doses = sorted(doses, key=lambda d: d.dosage or 0)

        # date_dose_prec : date effective (réelle ou RDV) de la dose précédente
        # None si inconnue
        date_dose_prec = None

        for dose in doses:

            # ── Dose déjà reçue ────────────────────────────────────
            if dose.id in id_vaccins_faits:
                date_dose_prec = date_vaccination[dose.id]
                continue

            est_premiere_dose = dose.dosage is None or dose.dosage == 1

            # ══════════════════════════════════════════════════════
            # CAS 1 — Première dose (ou dose unique)
            # ══════════════════════════════════════════════════════
            if est_premiere_dose:
              date_limite = enfant.date_naissance + datetime.timedelta(days=dose.age_cible)

              if date_limite < aujourd_hui:
                    # ✅ NOUVEAU : BCG et Polio dose 1 manqués → on skip complètement
                    if _est_non_rattrapable(dose):
                        date_dose_prec = None
                        continue

                    rdv_date     = dict_rdv_existants.get(dose.id)
                    jours_retard = (aujourd_hui - date_limite).days
                    tag = "tag-critical" if jours_retard > 30 else "tag-warning"

                    # ✅ NOUVEAU : plus de vérification de chronologie, toujours True
                    vaccins_en_retard.append({
                        "id":                    dose.id,
                        "nom":                   _nom_dose(dose),
                        "echeance":              date_limite.strftime('%d/%m/%Y'),
                        "_date_obj":             date_limite,
                        "tag":                   tag,
                        "rendez_vous_programme": rdv_date.strftime('%d/%m/%Y') if rdv_date else None,
                        "peut_vacciner":         True,   # ✅ toujours True
                        "peut_etre_programme":   True,   # ✅ toujours True
                    })

                    if rdv_date:
                        prochains_rdv_data.append({
                            "id":            f"rdv-{dose.id}",
                            "vaccin_id":     dose.id,
                            "date":          rdv_date.strftime('%d/%m/%Y'),
                            "_date_obj":     rdv_date,
                            "titre":         _nom_dose(dose),
                            "desc":          dose.maladies_visees,
                            "is_rattrapage": True,
                        })
                        date_dose_prec = rdv_date
                    else:
                        date_dose_prec = None

              else:
                    # À venir — inchangé
                    prochains_rdv_data.append({
                        "id":            f"sug-{dose.id}",
                        "vaccin_id":     dose.id,
                        "date":          date_limite.strftime('%d/%m/%Y'),
                        "_date_obj":     date_limite,
                        "titre":         _nom_dose(dose),
                        "desc":          dose.maladies_visees,
                        "is_rattrapage": False,
                    })
                    date_dose_prec = dict_rdv_existants.get(dose.id, date_limite)


# ── CAS 2 — Dose N (N >= 2) ──────────────────────────────────────
            else:
                dose_prec_obj = next(
                    (d for d in doses if d.dosage == dose.dosage - 1), None
                )
                intervalle = (
                    (dose.age_cible - dose_prec_obj.age_cible)
                    if dose_prec_obj else dose.age_cible
                )

    # ── Sous-cas A : date dose précédente connue ──────────────────
                if date_dose_prec is not None:
                    date_limite  = date_dose_prec + datetime.timedelta(days=intervalle)

                    if date_limite < aujourd_hui:
                        rdv_date     = dict_rdv_existants.get(dose.id)
                        jours_retard = (aujourd_hui - date_limite).days
                        tag          = "tag-critical" if jours_retard > 30 else "tag-warning"

                        # ✅ NOUVEAU : _check_priorite supprimé, toujours True
                        vaccins_en_retard.append({
                            "id":                    dose.id,
                            "nom":                   _nom_dose(dose),
                            "echeance":              date_limite.strftime('%d/%m/%Y'),
                            "_date_obj":             date_limite,
                            "tag":                   tag,
                            "rendez_vous_programme": rdv_date.strftime('%d/%m/%Y') if rdv_date else None,
                            "peut_vacciner":         True,   # ✅ toujours True
                            "peut_etre_programme":   True,   # ✅ toujours True
                        })

                        if rdv_date:
                            prochains_rdv_data.append({
                                "id":            f"rdv-{dose.id}",
                                "vaccin_id":     dose.id,
                                "date":          rdv_date.strftime('%d/%m/%Y'),
                                "_date_obj":     rdv_date,
                                "titre":         _nom_dose(dose),
                                "desc":          dose.maladies_visees,
                                "is_rattrapage": True,
                            })
                            date_dose_prec = rdv_date
                        else:
                            date_dose_prec = None

                    else:
                        # À venir — inchangé
                        prochains_rdv_data.append({
                            "id":            f"sug-{dose.id}",
                            "vaccin_id":     dose.id,
                            "date":          date_limite.strftime('%d/%m/%Y'),
                            "_date_obj":     date_limite,
                            "titre":         _nom_dose(dose),
                            "desc":          dose.maladies_visees,
                            "is_rattrapage": False,
                        })
                        date_dose_prec = dict_rdv_existants.get(dose.id, date_limite)

                        # ── Sous-cas B : date dose précédente inconnue ────────────────
                else:
                    if dose.nom == "Polio" and dose.dosage == 2:
                       date_limite = enfant.date_naissance + datetime.timedelta(days=dose.age_cible)

                       if date_limite < aujourd_hui:
                            rdv_date     = dict_rdv_existants.get(dose.id)
                            jours_retard = (aujourd_hui - date_limite).days
                            tag          = "tag-critical" if jours_retard > 30 else "tag-warning"

                            vaccins_en_retard.append({
                                "id":                    dose.id,
                                "nom":                   _nom_dose(dose),
                                "echeance":              date_limite.strftime('%d/%m/%Y'),
                                "_date_obj":             date_limite,
                                "tag":                   tag,
                                "rendez_vous_programme": rdv_date.strftime('%d/%m/%Y') if rdv_date else None,
                                "peut_vacciner":         True,
                                "peut_etre_programme":   True,
                            })

                            if rdv_date:
                                prochains_rdv_data.append({
                                    "id":            f"rdv-{dose.id}",
                                    "vaccin_id":     dose.id,
                                    "date":          rdv_date.strftime('%d/%m/%Y'),
                                    "_date_obj":     rdv_date,
                                    "titre":         _nom_dose(dose),
                                    "desc":          dose.maladies_visees,
                                    "is_rattrapage": True,
                                })
                                date_dose_prec = rdv_date
                            else:
                                date_dose_prec = None

                       else:
                            prochains_rdv_data.append({
                                "id":            f"sug-{dose.id}",
                                "vaccin_id":     dose.id,
                                "date":          date_limite.strftime('%d/%m/%Y'),
                                "_date_obj":     date_limite,
                                "titre":         _nom_dose(dose),
                                "desc":          dose.maladies_visees,
                                "is_rattrapage": False,
                            })
                            date_dose_prec = dict_rdv_existants.get(dose.id, date_limite)

                    else:
                        # Tous les autres vaccins multi-doses — comportement inchangé
                        prochains_rdv_data.append({
                            "id":            f"sug-{dose.id}",
                            "vaccin_id":     dose.id,
                            "date":          None,
                            "_date_obj":     None,
                            "titre":         _nom_dose(dose),
                            "desc":          dose.maladies_visees,
                            "is_rattrapage": False,
                        })
                        date_dose_prec = None

    # ── 5. Tris chronologiques ─────────────────────────────────────
    # Les entrées sans date sont mises en fin de liste
    prochains_rdv_data.sort(key=lambda x: x['_date_obj'] or datetime.date.max)
    for rdv in prochains_rdv_data:
        rdv.pop('_date_obj', None)

    vaccins_en_retard.sort(key=lambda x: x['_date_obj'])
    for v in vaccins_en_retard:
        v.pop('_date_obj', None)


    return vaccins_en_retard, historique_data, prochains_rdv_data

def _nom_dose(dose):
    return f'{dose.nom} (dose {dose.dosage})' if dose.dosage else dose.nom