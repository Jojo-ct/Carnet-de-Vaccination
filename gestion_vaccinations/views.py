from django.shortcuts import render
from django.shortcuts import render
from django.http import JsonResponse
import json
from .models import Vaccin,Vaccination,RendezVous
from users.models import Enfant,Agents
from django.core import signing
from django.views.decorators.csrf import csrf_exempt
from ulid import ULID
import qrcode
from io import BytesIO
from django.core.files import File
from PIL import Image
from .functions import age,date_rendez_vous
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
    # 1. Récupérer l'enfant ou renvoyer un 404
    enfant = get_object_or_404(Enfant, id=id_child)
    parent = enfant.parent
    
    # 2. Calculer l'âge en mois
    aujourd_hui = timezone.now().date()
    difference_jours = (aujourd_hui - enfant.date_naissance).days
    age_en_mois = round(difference_jours / 30.4375)
    
    # 3. Récupérer l'historique des vaccinations effectuées
    # (choices are: enfant, vaccin, agent) -> au singulier !
    vaccinations_effectuees = Vaccination.objects.filter(enfant=enfant).select_related('vaccin', 'agent')
    
    historique_data = []
    id_vaccins_faits = set()
    
    if vaccinations_effectuees.exists():
        for v in vaccinations_effectuees:
            if v.vaccin: # Sécurité
                id_vaccins_faits.add(v.vaccin.id)
                
                nom_agent = "Agent PEV"
                centre_agent = "Centre de Santé"
                if v.agent:
                    nom_agent = f"{v.agent.firstname} {v.agent.lastname}"
                    if getattr(v.agent, 'centre', None): # Sécurité si l'agent n'a pas de centre
                        centre_agent = v.agent.centre.nom

                historique_data.append({
                    "id": v.id,
                    "nom": v.vaccin.nom,
                    "date": v.date_administration.strftime('%d/%m/%Y') if v.date_administration else "N/A",
                    "agent": nom_agent,
                    "centre": centre_agent
                })

    # 4. Récupérer les rendez-vous existants
    rdv_programmes = RendezVous.objects.filter(enfant=enfant,date_programmee__gte=date.today()).select_related('vaccin')
    dict_rdv_existants = {rdv.vaccin.id: rdv.date_programmee for rdv in rdv_programmes if rdv.vaccin}
    id_vaccins_planifies = set(dict_rdv_existants.keys())

    prochains_rdv_data = []
    for rdv in rdv_programmes:
        if rdv.vaccin and rdv.vaccin.id not in id_vaccins_faits:
            prochains_rdv_data.append({
                "id": rdv.id,
                "vaccin_id": rdv.vaccin.id,
                "date": rdv.date_programmee.strftime('%d/%m/%Y') if rdv.date_programmee else "N/A",
                "_date_obj": rdv.date_programmee,
                "titre": rdv.vaccin.nom,
                "desc": f"Planifié. Voie d'administration : {rdv.vaccin.voie_administration}."
            })

    # 5. Déterminer les vaccins en retard et valider l'ordre chronologique
    tous_les_vaccins = list(Vaccin.objects.all())
    vaccins_en_retard = []
    
    for vaccin in tous_les_vaccins:
        if vaccin.id not in id_vaccins_faits:
            date_limite_theorique = enfant.date_naissance + datetime.timedelta(days=vaccin.age_cible)
            
            if date_limite_theorique < aujourd_hui:
                # L'enfant est en retard
                jours_retard = (aujourd_hui - date_limite_theorique).days
                tag_design = "tag-critical" if jours_retard > 30 else "tag-warning"
                
                rdv_date = dict_rdv_existants.get(vaccin.id)
                rendez_vous_programme = rdv_date.strftime('%d/%m/%Y') if rdv_date else None
                
                # --- LOGIQUE CHRONOLOGIQUE STRICTE ---
                peut_etre_programme = True
                peut_vacciner = True
                
                # On vérifie tous les vaccins qui auraient dû être faits AVANT celui-ci
                for autre_vaccin in tous_les_vaccins:
                    if autre_vaccin.age_cible < vaccin.age_cible:
                        if autre_vaccin.id not in id_vaccins_planifies and autre_vaccin.id not in id_vaccins_faits:
                            peut_etre_programme = False
                            break
                            
                for autre_vaccin in tous_les_vaccins:
                    if autre_vaccin.age_cible < vaccin.age_cible:
                        if autre_vaccin.id not in id_vaccins_faits:
                            peut_vacciner = False
                            break
                            
                # CORRECTION : Utilisation de la variable 'aujourd_hui' globale pour éviter les conflits d'import date
                if rdv_date:
                    if rdv_date < aujourd_hui:
                        rendez_vous_programme = None # Correction faute de frappe sur le nom de variable
                # --------------------------------------

                vaccins_en_retard.append({
                    "id": vaccin.id,
                    "nom": vaccin.nom,
                    "echeance": date_limite_theorique.strftime('%d/%m/%Y'),
                    "_date_obj": date_limite_theorique,
                    "dose": f"Cible : {vaccin.age_cible}j",
                    "tag": tag_design,
                    "rendez_vous_programme": rendez_vous_programme,
                    "peut_vacciner": peut_vacciner,
                    "peut_etre_programme": peut_etre_programme
                })
            else:
                # Échéance future
                if vaccin.id not in id_vaccins_planifies:
                    prochains_rdv_data.append({
                        "id": f"sug-{vaccin.id}",
                        "vaccin_id": vaccin.id,
                        "date": date_limite_theorique.strftime('%d/%m/%Y'),
                        "_date_obj": date_limite_theorique,
                        "titre": vaccin.nom,
                        "desc": f"Âge cible : {vaccin.age_cible} jours"
                    })

    # Tri chronologique des prochains rendez-vous
    prochains_rdv_data.sort(key=lambda x: x['_date_obj'])
    for rdv in prochains_rdv_data:
        rdv.pop('_date_obj', None)
        
    vaccins_en_retard.sort(key=lambda x: x['_date_obj'])
    for v in vaccins_en_retard:
        v.pop('_date_obj', None) # CORRECTION : Remplacement de 'rdv' par 'v' pour cibler la bonne variable de boucle

    # 6. Construction de la réponse finale avec protections 'NoneType' pour les parents
    json_output = {
        "id": enfant.id,
        "nom": f"{enfant.firstname} {enfant.lastname}".upper(),
        "dateNaissance": enfant.date_naissance.strftime('%d/%m/%Y'),
        "age": f"{age_en_mois} mois",
        "sexe": "Garçon (M)" if enfant.sexe.upper() in ['M', 'MASCULIN'] else "Fille (F)",
        "parents": {
            "mere": { 
                "nom": parent.fullname_mum if parent else "Non renseigné", 
                "tel": parent.phone_number_mum if parent else "Non renseigné" 
            },
            "pere": { 
                "nom": parent.fullname_dad if parent else "Non renseigné", 
                "tel": parent.phone_number_dad if parent else "Non renseigné" 
            },
            "adresse": parent.adresse if parent else "Non renseignée"
        },
        "vaccinsEnRetard": vaccins_en_retard,
        "prochainsRDV": prochains_rdv_data,
        "historique": historique_data
    }

    return JsonResponse(json_output, safe=False, status=200)


@csrf_exempt
@require_POST
def programmer_rendez_vous_view(request):
    try:
        # 1. Charger et extraire les données du JSON envoyé par React
        data = json.loads(request.body)
        id_enfant = data.get('enfant_id')
        id_vaccin = data.get('vaccin_id')
        date_str = data.get('date_programmee')

        if not all([id_enfant, id_vaccin, date_str]):
            return JsonResponse({"error": "Données incomplètes (enfant_id, vaccin_id et date_programmee requis)."}, status=400)

        # 2. Vérifier l'existence des objets en BDD
        enfant = get_object_or_404(Enfant, id=id_enfant)
        vaccin = get_object_or_404(Vaccin, id=id_vaccin)
        date_choisie = parse_date(date_str)

        if not date_choisie:
            return JsonResponse({"error": "Format de date invalide. Utilisez YYYY-MM-DD."}, status=400)

        # 3. Sécurité contre les doublons
        deja_planifie = RendezVous.objects.filter(enfant=enfant, vaccin=vaccin).exists()
        if deja_planifie:
            return JsonResponse({"error": f"Un rendez-vous existe déjà pour le vaccin {vaccin.nom}."}, status=400)

        # 4. Création du rendez-vous de rattrapage
        rendez_vous = RendezVous.objects.create(
            enfant=enfant,
            vaccin=vaccin,
            date_programmee=date_choisie,
        )

        # C'est ici que votre système de tâche de fond (ex: Celery ou autre) 
        # déclenchera la programmation du SMS en utilisant enfant.parent.phone_number_mum...

        return JsonResponse({
            "message": "Rendez-vous enregistré avec succès",
            "rdv_id": rendez_vous.id
        }, status=201)

    except json.JSONDecodeError:
        return JsonResponse({"error": "Le corps de la requête doit être un JSON valide."}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Erreur interne du serveur : {str(e)}"}, status=500)

@csrf_exempt
def vacciner(request,id_child):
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
    numero_lot=data.get("numero_lot")
    if numero_lot.strip() == "":
         return JsonResponse({"error":"Le numéro de lot doit être renseigné"})
    vaccin=Vaccin.objects.get(id=vaccin_id)
    enfant=Enfant.objects.get(id=id_child)
    Vaccination.objects.create(enfant=enfant,vaccin=vaccin,agent=agent,lot=numero_lot)
    return JsonResponse({"success":"Vaccin administré"})

    