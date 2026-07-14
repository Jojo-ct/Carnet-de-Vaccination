from urllib import request
import redis
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.shortcuts import render
from django.shortcuts import render
from django.http import JsonResponse
import json
from .models import Vaccin,Vaccination,RendezVous
from users.models import Enfant,Agents,Parent,Stock,Rappel,Centre,JournalAudit
from django.core import signing
from django.views.decorators.csrf import csrf_exempt
from ulid import ULID
import qrcode
from io import BytesIO
from django.core.files import File
from PIL import Image
from .functions import age,date_rendez_vous,dossier_enfant
from datetime import date,timedelta
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.http import require_GET,require_POST
from django.utils.dateparse import parse_date
import datetime

# Create your views here.
'''
def espace_vaccinal_enfant(request,id):
    #Informations_enfant
    enfant=Enfant.objects.select_related('parent').get(id=id)
    age_enfant=age(enfant.date_naissance,date.today())
    Informations_enfant={"id":enfant.id,"firstname":enfant.firstname,"sexe":enfant.sexe,"date_naissance":enfant.date_naissance,"age":age,}

    # Récapitulatif statut vaccinal
    vaccins=Vaccin.objects.all()
    statut_vaccinal=[]
    vaccin={}
    for vaccin in vaccins:
        vaccin["nom"]=vaccin.nom
        vaccin["age_cible"]=vaccin.age_cible
        vaccin["voie_administration"]=vaccin.voie_administration
        vaccin["maladies_visees"]=vaccin.maladies_visees
        date_administration_prevu=enfant.date_naissance+timedelta(days=vaccin.age_cible)
        date_administration_prevu=date_rendez_vous(date_administration_prevu)
        vaccination=Vaccination.objects.filter(enfant=enfant,vaccin=vaccin)
        if vaccination:
            if date_administration_prevu != vaccination[0].date_administration:
                vaccin["date_administration_prevu"]=date_administration_prevu
                vaccin["date_administration_reelle"]=vaccination[0].date_administration
                vaccin["retard"]=age(date_administration_prevu,vaccination[0].date_administration)
                vaccin["statut"]="Fait"
            else:
                vaccin["date_administration_prevu"]=date_administration_prevu
                vaccin["date_administration_reelle"]=vaccination[0].date_administration
                vaccin["statut"]="Fait"

        else:
            if date_administration_prevu < date.today():
                vaccin["date_administration_prevu"]=date_administration_prevu
                vaccin["retard"]=age(date_administration_prevu,date.today())
                vaccin["statut"]="Retard"
            elif date_administration_prevu == date.today():
                vaccin["date_administration_prevu"]=date_administration_prevu
                vaccin["statut"]="Aujourd'hui"
            else:
                vaccin["date_administration_prevu"]=date_administration_prevu
                vaccin["statut"]="A venir"
        statut_vaccinal.append(vaccin)
            
        # Historique
        Historique=Vaccination.objects.filter(enfant=enfant).values('enfant__age_cible','enfant__date_naissance','vaccin__nom','date_administration',
                                                                      'lot','agent__agent__nom','agent__agent__centre')
        for vaccination in Historique:
            vaccination["date_administration_prevu"]=date_rendez_vous(vaccination["enfant__date_naissance"]+timedelta(days=vaccination["enfant__age_cible"]))

        #Calendrier

        Calendrier=[]
        vaccin={}
        vaccins=Vaccin.objects.all()
        for vaccin in vaccins:
            date_administration_prevu=enfant.date_naissance+timedelta(days=vaccin.age_cible)
            date_administration_prevu=date_rendez_vous(date_administration_prevu)
            if date_administration_prevu < date.today():
                vaccination=Vaccination.objects.filter(enfant=enfant,vaccin=vaccin).exists()
                if not vaccination:
                    vaccin["nom"]=vaccin.nom
                    vaccin["age_cibe"]=vaccin.age_cible
                    vaccin["date_administration_prevu"]=date_administration_prevu
                    vaccin["statut"]="Retard"
                    vaccin["retard"]=age(date_administration_prevu,date.today())
                    Calendrier.append(vaccin)
            elif date_administration_prevu == date.today():
                    vaccin["nom"]=vaccin.nom
                    vaccin["age_cibe"]=vaccin.age_cible
                    vaccin["date_administration_prevu"]=date_administration_prevu
                    vaccin["statut"]="Aujoiurd'hui"
                    Calendrier.append(vaccin)
            else:
                    vaccin["nom"]=vaccin.nom
                    vaccin["age_cibe"]=vaccin.age_cible
                    vaccin["date_administration_prevu"]=date_administration_prevu
                    vaccin["statut"]="A venir"
                    Calendrier.append(vaccin)  
        '''  

def ajouter_rendez_vous(request,id):
    nom="BCG"
    scheduled_date=date(2026,3,11)
    vaccin=Vaccin.objects.get(nom=nom)
    enfant=Enfant.objects.get(id=id)
    received_ids=Vaccination.objects.filter(enfant=enfant).values_list('vaccin_id',flat=True)
    if vaccin.id in received_ids:
        return JsonResponse({'error':'Ce vaccin a déjà été administré'})
    date_theorique=enfant.date_naissance+timedelta(days=vaccin.age_cible)
    date_theorique=date_rendez_vous(date_theorique)
    if date_theorique < date.today() : 
        earlier=Vaccin.objects.filter(age_cible__lt=vaccin.age_cible).exclude(id__in=received_ids)
    else:
         return JsonResponse({'error':'Pour ce vaccin exite déjà une date prévue'})
    if earlier.exists():
        for vaccin in earlier:
            rdvs=RendezVous.objects.filter(enfant=enfant,vaccin=vaccin)
            if not rdvs.exits():
                return JsonResponse({'error':f"Vaccin {vaccin.nom} non encore administré et aucun rendez-vous programmé"})
                break
    rdv=RendezVous.objects.filter(enfant=enfant).order_by('-date_programee').first()


    future=Vaccin.objects.filter(age_cible__gt=vaccin.age_cible)
    list_future=[]
    for vaccin in future:
        dt=enfant.date_naissance+timedelta(days=vaccin.age_cible)
        dt=date_rendez_vous(dt)
        if dt >= date.today():
            list_future.append(vaccin)
    if scheduled_date <= (enfant.date_naissance+timedelta(days=list_future[0].age_cible)):
        return JsonResponse({'error':f"La date de rendez-vous doit être inférieur à {enfant.date_naissance+timedelta(days=list_future[0].age_cible)}"})
    if scheduled_date < rdv.date_programmee :
        return JsonResponse({'error':f"La date de rendez-vous doit être supérieur à {rdv.date_programmee}"})
    if scheduled_date == rdv.date_programmee :
        if vaccin.age_cible != rdv.vaccin.age_cible:
             return JsonResponse({'error':f"La date de rendez-vous doit être supérieur à {rdv.date_programmee}"})
    RendezVous.objects.create(enfant=enfant,vaccin=vaccin,date_programee=scheduled_date)

       

@require_GET

def espace_vaccinal_enfant_view(request, id_child):
      
    enfant = get_object_or_404(Enfant, id=id_child)
    parent=enfant.parent
    vaccins_en_retard,historique_data,prochains_rdv_data=dossier_enfant(enfant.parent_id,id_child)

    aujourd_hui = timezone.now().date()
    difference_jours = (aujourd_hui - enfant.date_naissance).days
    age_en_mois = round(difference_jours / 30.4375)

    # ── 6. Réponse ────────────────────────────────────────────────
    json_output = {
        "id":            enfant.id,
        "nom":           f"{enfant.firstname} {enfant.lastname}".upper(),
        "dateNaissance": enfant.date_naissance.strftime('%d/%m/%Y'),
        "age":           f"{age_en_mois} mois",
        "sexe":          "Garçon (M)" if enfant.sexe.upper() in ['M', 'MASCULIN'] else "Fille (F)",
        "qrCodeUrl":     enfant.qr_code.url,
        "parents": {
            "mere": {
                "nom": parent.fullname_mum if parent else "Non renseigné",
                "tel": parent.phone_number_mum if parent else "Non renseigné",
            },
            "pere": {
                "nom": parent.fullname_dad if parent else "Non renseigné",
                "tel": parent.phone_number_dad if parent else "Non renseigné",
            },
            "adresse": parent.adresse if parent else "Non renseignée",
        },
        "vaccinsEnRetard": vaccins_en_retard,
        "prochainsRDV":    prochains_rdv_data,
        "historique":      historique_data,
    }

    return JsonResponse(json_output, safe=False, status=200)


# ── Fonctions utilitaires ──────────────────────────────────────────

def _nom_dose(dose):
    return f'{dose.nom} (dose {dose.dosage})' if dose.dosage else dose.nom


def _check_priorite(dose, tous_les_vaccins, id_vaccins_faits, id_vaccins_planifies):
    """
    Retourne (peut_etre_programme, peut_vacciner) selon la logique chronologique.
    """
    peut_etre_programme = True
    peut_vacciner       = True

    for autre in tous_les_vaccins:
        if autre.age_cible < dose.age_cible:
            if autre.id not in id_vaccins_faits and autre.id not in id_vaccins_planifies:
                peut_etre_programme = False
                break

    for autre in tous_les_vaccins:
        if autre.age_cible < dose.age_cible:
            if autre.id not in id_vaccins_faits and autre.id not in id_vaccins_planifies:
                peut_vacciner = False
                break

    return peut_etre_programme, peut_vacciner

@csrf_exempt
@require_POST
def programmer_rendez_vous_view(request, id_child):
        auth_header = request.headers.get('Authorization')
    
        if auth_header and auth_header.startswith('Bearer '):
            # On sépare "Bearer" du token lui-même
            token = auth_header.split(' ')[1]
        else:
            return JsonResponse({"error":"Token introuvable"})
        try:
          data_token = signing.loads(token, max_age=100000) # Expire après 15 min
        except signing.SignatureExpired:
            return JsonResponse({"error":"Token expiré"})
        except signing.BadSignature:
            return JsonResponse({"error":"Token invalide"})
        try:
           data = json.loads(request.body)
        except json.JSONDecodeError:
          return JsonResponse({"error": "Le corps de la requête doit être un JSON valide."}, status=400)
        id_vaccin    = data.get('vaccin_id')
        date_str     = data.get('date_programmee')
        agent=get_object_or_404(Agents,matricule=data_token.get('matricule'))

        if not all([id_child, id_vaccin, date_str]):
            return JsonResponse({"error": "Données incomplètes (enfant_id, vaccin_id et date_programmee requis)."}, status=400)

        enfant       = get_object_or_404(Enfant, id=id_child)
        vaccin       = get_object_or_404(Vaccin, id=id_vaccin)
        date_choisie = parse_date(date_str)

        if not date_choisie:
            return JsonResponse({"error": "Format de date invalide. Utilisez YYYY-MM-DD."}, status=400)

        # 1. La date doit être strictement dans le futur
        if date_choisie <= date.today():
            return JsonResponse({"error": "La date du rendez-vous doit être postérieure à aujourd'hui."}, status=400)

        # 2. Pas de doublon
        if RendezVous.objects.filter(enfant=enfant, vaccin=vaccin, date_programmee__gte=date.today()).exists():
            return JsonResponse({"error": f"Un rendez-vous existe déjà pour le vaccin {vaccin.nom}."}, status=400)


        # 5. Création du rendez-vous
        rendez_vous = RendezVous.objects.create(
            enfant=enfant,
            vaccin=vaccin,
            date_programmee=date_choisie,
        )
        Rappel.objects.create(enfant=enfant,type="rattrapage",is_read=False,content=f"Pour votre enfant {enfant.firstname} {enfant.lastname}, un rendez-vous de rattrapage a été programmé pour le vaccin {vaccin.nom} le {date_choisie.strftime('%d/%m/%Y')}.")
        JournalAudit.objects.create(
                            agent=agent,
                            action='rattrapage',
                            description=f"Rattrapage programmé pour {enfant.firstname} {enfant.lastname} — Vaccin : {vaccin.nom}",
                            objet_id=str(enfant.id),
                            adresse_ip=request.META.get('REMOTE_ADDR'),
                        )

        return JsonResponse({
            "message": "Rendez-vous enregistré avec succès",
            "rdv_id": rendez_vous.id
        }, status=201)

@csrf_exempt
def vacciner(request,id_child):
    auth_header = request.headers.get('Authorization')
    
    if auth_header and auth_header.startswith('Bearer '):
        # On sépare "Bearer" du token lui-même
        token = auth_header.split(' ')[1]
    else:
         return JsonResponse({"error":"Token introuvable"})
    try:
      data_token = signing.loads(token, max_age=100000) # Expire après 15 min
    except signing.SignatureExpired:
        return JsonResponse({"error":"Token expiré"})
    except signing.BadSignature:
        return JsonResponse({"error":"Token invalide"})
    agent=Agents.objects.get(matricule=data_token.get('matricule'))
    try:
        data=json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error":"Json invalide"})
    
    if "vaccin_id" not in data:
        return JsonResponse({"error":"Vaccin non connu"})
    if "numero_lot" not in data:
        return JsonResponse({"error":"Le numéro de lot doit être renseigné"})
    vaccin_id=data.get("vaccin_id")
    numero_lot=data.get("numero_lot","").strip()
    if numero_lot == "":
         return JsonResponse({"error":"Le numéro de lot doit être renseigné"})
    if len(numero_lot) < 4:
       return JsonResponse({"error": "Le numéro de lot semble invalide (trop court)."})
    vaccin=Vaccin.objects.get(id=vaccin_id)
    enfant=Enfant.objects.get(id=id_child)
    received=Vaccination.objects.filter(enfant=enfant,vaccin=vaccin).exists()
    if received:
        return JsonResponse({"error":"Ce vaccin a déjà été administré à cet enfant"})
    stock = Stock.objects.filter(centre=agent.centre, vaccin=vaccin).first()
    if not stock or stock.qté_stock == 0:
      return JsonResponse({"error": "Le stock de vaccin est vide"})
    Vaccination.objects.create(enfant=enfant,vaccin=vaccin,agent=agent,lot=numero_lot)
    stock.qté_stock-=1
    stock.save()
    Rappel.objects.create(enfant=enfant,type="vaccination",is_read=False,content=f"Votre enfant {enfant.firstname} {enfant.lastname} a reçu le vaccin {vaccin.nom} {vaccin.dosage if vaccin.dosage else ""}) aujourd'hui.")
    stock=Stock.objects.filter(centre=agent.centre,vaccin=vaccin).first()
    r = redis.Redis(host='127.0.0.1', port=6379, db=0)
    flux_key = f"flux_activites_dashboard_centre_{agent.centre.id}"
    notification_text = f"👶 Nouvel enfant vacciné : <b>{enfant.firstname} {enfant.lastname}</b> ({enfant.commune})"
    event_data = {
            "type": "vaccination",
            "text": notification_text,
            "time": datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
        }
    r.lpush(flux_key, json.dumps(event_data))
    r.ltrim(flux_key, 0, 9) # On garde les 10 derniers événements
    channel_layer=get_channel_layer()
    async_to_sync(channel_layer.group_send)(
           f"dashboard_centre_{agent.centre.id}",
           {"type":"update_dashboard_data"}
        )
    JournalAudit.objects.create(
                            agent=agent,
                            action='vaccination',
                            description=f"Vaccination de {enfant.firstname} {enfant.lastname} — Vaccin : {vaccin.nom} — Lot : {numero_lot}",
                            objet_id=str(enfant.id),
                            adresse_ip=request.META.get('REMOTE_ADDR'),
                        )
    return JsonResponse({"success":"Vaccin administré"})

@require_GET

def espace_parent(request):
    auth_header = request.headers.get('Authorization')
    
    if auth_header and auth_header.startswith('Bearer '):
        # On sépare "Bearer" du token lui-même
        token = auth_header.split(' ')[1]
    else:
         return JsonResponse({"error":"Token introuvable"})
    try:
      data_token = signing.loads(token, max_age=900) # Expire après 15 min
    except signing.SignatureExpired:
        return JsonResponse({"error":"Token expiré"})
    except signing.BadSignature:
        return JsonResponse({"error":"Token invalide"})
    
    parent_id=data_token.get("parent_id")
    is_mum=data_token.get("is_mum")
    parent=Parent.objects.get(id=parent_id)
    enfants=parent.enfant_set.all()
    liste_enfants=[]
    for enfant in enfants:
        retards,historique,prochains_rdv_data=dossier_enfant(parent_id,enfant.id)
        calendrier = {}
        for rdv in prochains_rdv_data:
            rdv.pop('_date_obj', None)
            date_rdv = rdv["date"]
            titre    = rdv["titre"]
            if date_rdv is None:
                continue  # on n'ajoute pas au calendrier les doses sans date
            if date_rdv not in calendrier:
                calendrier[date_rdv] = [titre]
            elif titre not in calendrier[date_rdv]:
                calendrier[date_rdv].append(titre)
        premiere_cle, premiere_valeur = next(iter(calendrier.items()))
        titre=".".join(premiere_valeur)
        prochain_rdv = {"date":premiere_cle,"titre":titre}
        liste_enfants.append({"id":enfant.id,"firstname":enfant.firstname,"lastname":enfant.lastname,"sexe":enfant.sexe,
                                      "date_naissance":enfant.date_naissance,"prochain_rdv":prochain_rdv,"qrcode_url":enfant.qr_code.url,"retards":retards,
                                      "historique":historique,"calendrier":calendrier})
    infos={"nom_parent":parent.fullname_mum if is_mum else parent.fullname_dad,"tel_parent":parent.phone_number_mum if is_mum else parent.phone_number_dad,
           "adresse":parent.adresse,"enfants":liste_enfants}
    return JsonResponse(infos)