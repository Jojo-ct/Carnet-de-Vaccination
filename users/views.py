from django.shortcuts import render
from django.http import JsonResponse
import json
from .models import Agents,Enfant,Parent,Centre,Stock,Rappel,JournalAudit
from gestion_vaccinations.models import Vaccin,Vaccination,RendezVous
from .functions import hasher_password,verifier_password,generate_and_hash_otp,verify_otp,valider_numero
from django.core import signing
from django.views.decorators.csrf import csrf_exempt
from ulid import ULID
import qrcode
from io import BytesIO
from django.core.files import File
from PIL import Image
from django.db.models import Q
import datetime
from django.conf import settings
import os
import redis
import json
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.core.files.base import ContentFile
from io import BytesIO
from django.db.models import F
from django.utils import timezone
import hashlib
import phonenumbers
from phonenumbers import NumberParseException
import unicodedata

'''
def register(request):
    try:
        data=json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
    matricule=data.get('matricule')
    try:
        agent=Annuaire.objects.get(matricule=matricule)
    except Annuaire.DoesNotExist:
        return JsonResponse({'error':'Agent introuvable'})
    temporary_password="jojo123!"
    hash=hasher_password(temporary_password)
    Agents.objects.create(matricule=agent.matricule,firstname=agent.firstname,lastname=agent.lastname,password=hash,phone_number=agent.phone_number,email=agent.email,centre=agent.centre,zonz=agent.zone,role=agent.role)
    #Envoi des identifiants par sms ou  email
    return JsonResponse({"success":"Inscription réussie","identifiants":{"matricule":agent.matricule,"password":temporary_password}})
'''
@csrf_exempt
def login(request):
      try:
        data=json.loads(request.body)
      except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
      role=data.get('role')
      if role == "parent":
         telephone=data.get('telephone',"").strip()
         valide, resultat = valider_numero(telephone, "Numéro")
         if not valide:
           return JsonResponse({"error": resultat}, status=400)
         is_mum=None
         resultat_hash=hashlib.sha256(resultat.encode()).hexdigest()
         try:
            parent=Parent.objects.get(phone_number_mum_hash=resultat_hash)
            is_mum=True
         except Parent.DoesNotExist:
             try:
               parent=Parent.objects.get(phone_number_dad_hash=resultat_hash)
               is_mum=False
             except Parent.DoesNotExist:
                return JsonResponse({"error":"Numéro de téléphone ou mot de passe invalide"})
        
         raw_otp, otp_hash = generate_and_hash_otp()
         r = redis.Redis(host='127.0.0.1', port=6379, db=0)
         data = {
            "otp_hash": otp_hash,
            "attempts_left": 3
                }
         json_data = json.dumps(data)
         r.setex(f"otp_parent_{parent.id}", 300, json_data) # Expire après 5 minutes
         # Envoi de l'OTP par SMS (fonction d'envoi à implémenter)
         RestrictedToken=signing.dumps({'parent_id':parent.id,'role':role})
         return JsonResponse({"tokens":{"restricted":RestrictedToken},"raw_otp": raw_otp})
       
      else:
         matricule=data.get('matricule')
         user=Agents.objects.filter(matricule=matricule,role=role)
         password_saisi=data.get('password')
         print(password_saisi)
         if user:
            hash=user.first().password
            if user.first().first_login:         
               if not verifier_password(password_saisi,hash.encode('utf-8')):
                  return JsonResponse({"error":"Matricule ou mot de passe invalide"})
               else:
                  RestrictedToken=signing.dumps({'matricule':user.first().matricule,'first_login':True,'role':role})
                  return JsonResponse({"first_login":True,"tokens":{"restricted":RestrictedToken}})
            else:
               if verifier_password(password_saisi,hash.encode('utf-8')):
                  AccessToken=signing.dumps({'matricule':user.first().matricule,'type':'access'})
                  RefreshToken=signing.dumps({'matricule':user.first().matricule,'type':'refresh'})
                  JournalAudit.objects.create(
                            agent=user.first(),
                            action='connexion',
                            description=f"Connexion de l'agent {user.first().firstname} {user.first().lastname} ({user.first().role})",
                            adresse_ip=request.META.get('REMOTE_ADDR'),
                        )
                  return JsonResponse({"success":"Connexion réussie", "tokens":{"access":AccessToken,"refresh":RefreshToken}})
               else:
                   print(user.first().first_login)
                   print("première connexion")
                   return JsonResponse({"error":"Matricule ou mot de passe invalide"})
         else:
             return JsonResponse({"error":"Matricule ou mot de passe invalide"})

               
                  
                  
         
         
      
              
@csrf_exempt
def change_password(request):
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
 
    if "first_login" in data_token:
            matricule=data_token.get('matricule')
            try:
               agent=Agents.objects.get(matricule=matricule)
            except Agents.DoesNotExist:
               return JsonResponse({"error":"Utilisateur introuvable"})
            try:
               data=json.loads(request.body)
            except json.JSONDecodeError:
               return JsonResponse({'error':'Invalid JSON'})
            password=data.get("new_password")
            hash=hasher_password(password)
            agent.password=hash
            agent.first_login=False
            agent.save()
            AccessToken=signing.dumps({'matricule':data_token.get('matricule'),'type':'access'})
            RefreshToken=signing.dumps({'matricule':data_token.get('matricule'),'type':'refresh'})
            JournalAudit.objects.create(
                            agent=agent,
                            action='connexion',
                            description=f"Connexion de l'agent {agent.firstname} {agent.lastname} (user.first().role)",
                            adresse_ip=request.META.get('REMOTE_ADDR'),
                        )
            return JsonResponse({"success":"Connexion réussie", "tokens":{"access":AccessToken,"refresh":RefreshToken}})
            
    else:
       return JsonResponse({"error":"Token invalide"})


def enregistrer_enfant(request):
   try:
      data=json.loads(request.body)
   except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
   firstname=data.get('firstname')
   sexe=data.get('sexe')
   date_naissance=data.get('date_naissance')
   phone_number_mum=data.get('phone_number_mum')
   phone_number_dad=data.get('phone_number_dad')
   fullname_mum=data.get('fullname_mum')
   fullname_dad=data.get('fullname_dad')
   adresse=data.get('adresse')

   enfant_id=str(ULID())
   website="http://localhost:5173/dossier_enfant/enfant_id"
   qr_image = qrcode.make(website)
   canvas = Image.new('RGB', (290, 290), 'white')
   canvas.paste(qr_image)
   fname = f'qr_code_{enfant_id}.png'
   buffer = BytesIO()
   canvas.save(buffer, 'PNG')
   canvas.close()

   parent=Parent.objects.create(phone_number_mum=phone_number_mum,phone_number_dad=phone_number_dad,
                                fullname_mum=fullname_mum,fullname_dad=fullname_dad,adresse=adresse)
   enfant=Enfant.objects.create(id=enfant_id,firstname=firstname,sexe=sexe,
                                date_naissance=date_naissance,parent=parent,qr_code=File(buffer,name=fname))
   return JsonResponse({"success":"Enregistrement réussie"})


def normaliser_texte(texte):
    if not texte:
        return ""
    # 1. En minuscules
    texte = texte.lower()
    
    # 2. On supprime les espaces ET les tirets (les pièges à doublons)
    texte = texte.replace(" ", "").replace("-", "")
    
    # 3. On retire les accents
    texte = ''.join(c for c in unicodedata.normalize('NFD', texte) if unicodedata.category(c) != 'Mn')
    return texte

def recherche_enfant_dashboard(request):
    # Extraction et nettoyage initial des paramètres d'URL
    firstname = request.GET.get('firstname', '').strip()
    phone = request.GET.get('phone', '').strip()
    
    phone_hash = None
    firstname_hash = None

    # 1. Traitement et normalisation du téléphone
    if phone:
        try:
            parsed = phonenumbers.parse(phone, 'BJ')
            if phonenumbers.is_valid_number(parsed):
                # Formatage strict au format international E.164 (+229...)
                phone_format_e164 = phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
                phone_hash = hashlib.sha256(phone_format_e164.encode()).hexdigest()
            else:
                phone = None  # Invalide, on annule la recherche sur ce champ
        except NumberParseException:
            phone = None

    # 2. Traitement et normalisation du prénom
    if firstname:
        firstname_propre = normaliser_texte(firstname)
        firstname_hash = hashlib.sha256(firstname_propre.encode()).hexdigest()

    # 3. Construction dynamique de la requête
    queryset = Enfant.objects.all()
    
    if firstname and firstname_hash:
        queryset = queryset.filter(firstname_hash=firstname_hash)
        
    if phone and phone_hash:
        queryset = queryset.filter(
            Q(parent__phone_number_mum_hash=phone_hash) | 
            Q(parent__phone_number_dad_hash=phone_hash)
        ) 

    # Si aucun paramètre n'est fourni, on peut décider de renvoyer une liste vide pour les perfs
    if not firstname and not phone:
        return JsonResponse({"success": True, "enfants": []})
        
    # Limiter le résultat pour préserver les perfs
    results = queryset.select_related('parent')[:15]
    
    # 4. Construction de la réponse (Django déchiffre automatiquement ici)
    data = []
    for e in results:
        # Sécurité au cas où un enfant n'aurait pas de parent lié en base (Null)
        mere_phone = e.parent.phone_number_mum if e.parent else None
        pere_phone = e.parent.phone_number_dad if e.parent else None
        
        data.append({
            "id": e.id,
            "firstname": e.firstname,
            "lastname": e.lastname,
            # Gestion sécurisée de la date si elle est nulle en base
            "date_naissance": e.date_naissance.strftime("%d/%m/%Y") if e.date_naissance else None,
            "mere_phone": mere_phone,
            "pere_phone": pere_phone
        })
    
    return JsonResponse({"success": True, "enfants": data})


@csrf_exempt
def enregistrer_enfant_vax(request):
    # 1. Vérification de l'authentification Token
    auth_header = request.headers.get('Authorization')
    if auth_header and auth_header.startswith('Bearer '):
        token = auth_header.split(' ')[1]
    else:
        return JsonResponse({"error": "Token introuvable"}, status=401)
        
    try:
        data_token = signing.loads(token, max_age=100000)  # ~27 heures (ajuste selon ton besoin si c'est 15 min -> 900)
    except signing.SignatureExpired:
        return JsonResponse({"error": "Token expiré"}, status=401)
    except signing.BadSignature:
        return JsonResponse({"error": "Token invalide"}, status=401)
        
    try:
        agent = Agents.objects.get(matricule=data_token.get('matricule'))
    except Agents.DoesNotExist:
        return JsonResponse({"error": "Agent introuvable"}, status=403)

    # 2. Parsing et validation des données reçues
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Json invalide"}, status=400)

    phone_mum = data.get('phone_maman', '').strip()
    phone_dad = data.get('phone_papa', '').strip()

    if not phone_mum and not phone_dad:
        return JsonResponse({"error": "L'un des deux champs de numéro de téléphone est obligatoire"}, status=400)

    # Initialisation des variables de hash à None
    resultat_mum_hash = None
    resultat_dad_hash = None
    resultat_mum = None
    resultat_dad = None

    if phone_mum:
        valide, resultat_mum = valider_numero(phone_mum, "Numéro de la mère")
        if not valide:
            return JsonResponse({"error": resultat_mum}, status=400)
        resultat_mum_hash = hashlib.sha256(resultat_mum.encode()).hexdigest()

    if phone_dad:
        valide, resultat_dad = valider_numero(phone_dad, "Numéro du père")
        if not valide:
            return JsonResponse({"error": resultat_dad}, status=400)
        resultat_dad_hash = hashlib.sha256(resultat_dad.encode()).hexdigest()

    # 3. Recherche du parent existant (via maman OU papa)
    parent_query = Q()
    if resultat_mum_hash:
        parent_query |= Q(phone_number_mum_hash=resultat_mum_hash)
    if resultat_dad_hash:
        parent_query |= Q(phone_number_dad_hash=resultat_dad_hash)

    parent = Parent.objects.filter(parent_query).first()

    # 4. Logique de vérification de l'enfant ou création
    try:
        if parent:
            # Le parent existe, on vérifie si l'enfant existe déjà chez ce parent
            firstname = data.get('firstname', '').strip()
            firstname = normaliser_texte(firstname) if firstname else ""
            firstname_hash = hashlib.sha256(firstname.encode()).hexdigest()
            
            lastname = data.get('lastname', '').strip().upper()
            lastname_hash = hashlib.sha256(lastname.encode()).hexdigest()
            
            date_naissance_raw = data.get("date_naissance", "").strip()
            date_naissance_hash = hashlib.sha256(date_naissance_raw.encode()).hexdigest()

            enfant_existe = Enfant.objects.filter(
                firstname_hash=firstname_hash,
                lastname_hash=lastname_hash,
                date_naissance_hash=date_naissance_hash,
                parent=parent
            ).exists()

            if enfant_existe:
                return JsonResponse({"error": "Un enfant avec les mêmes informations existe déjà pour ce parent"}, status=400)
        else:
            # Le parent n'existe pas, on le crée
            parent = Parent.objects.create(
                fullname_mum=data.get('nom_maman'),
                phone_number_mum=resultat_mum,
                fullname_dad=data.get('nom_papa'),
                phone_number_dad=resultat_dad,
                adresse=data.get('adresse')
            )

        # 5. Création de l'enfant
        enfant_id = str(ULID())
        date_naiss = timezone.datetime.strptime(data['date_naissance'], "%Y-%m-%d").date()
        
        enfant = Enfant.objects.create(
            id=enfant_id,
            firstname=data['firstname'],
            lastname=data['lastname'].upper(),
            date_naissance=date_naiss,
            sexe=data['sexe'],
            commune=data['commune'],
            parent=parent,
            agent=agent
        )

        # 6. Génération du QR Code
        qr_data = f"CARNETVAX_ENFANT_ID:{enfant.id}"
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(qr_data)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = BytesIO()
        img.save(buffer, format="PNG")
        
        filename = f"qrcode_enfant_{enfant.id}.png"
        enfant.qr_code.save(filename, ContentFile(buffer.getvalue()), save=True)

        # 7. Pipeline Redis & WebSockets Channels
        r = redis.Redis(host='127.0.0.1', port=6379, db=0)
        flux_key = f"flux_activites_dashboard_centre_{agent.centre.id}"
        
        notification_text = f"👶 Nouvel enfant enregistré : <b>{enfant.firstname} {enfant.lastname}</b> ({enfant.commune})"
        event_data = {
            "type": "inscription",
            "text": notification_text,
            "time": timezone.now().strftime("%d/%m/%Y %H:%M")
        }
        r.lpush(flux_key, json.dumps(event_data))
        r.ltrim(flux_key, 0, 9)  # Garder les 10 derniers événements
        
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"dashboard_centre_{agent.centre.id}",
            {"type": "update_dashboard_data"}
        )

        # 8. Journalisation de l'audit
        JournalAudit.objects.create(
            agent=agent,
            action='enregistrement',
            description=f"Enregistrement de {enfant.firstname} {enfant.lastname}",
            objet_id=str(enfant.id),
            adresse_ip=request.META.get('REMOTE_ADDR'),
        )

        return JsonResponse({
            "enfant_id": enfant.id,
            "qrcode_url": enfant.qr_code.url
        }, status=201)

    except Exception as e:
        return JsonResponse({"error": f"Erreur serveur interne : {str(e)}"}, status=500)
    

@csrf_exempt
def verify_otp_view(request):

    auth_header = request.headers.get('Authorization')
    
    if auth_header and auth_header.startswith('Bearer '):
        # On sépare "Bearer" du token lui-même
        token = auth_header.split(' ')[1]
    else:
         return JsonResponse({"error":"Token introuvable"})
    try:
      data_token = signing.loads(token, max_age=86400) # Expire après 15 min
    except signing.SignatureExpired:
        return JsonResponse({"error":"Token expiré"})
    except signing.BadSignature:
        return JsonResponse({"error":"Token invalide"})
    try:
        data=json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
    
    r = redis.Redis(host='127.0.0.1', port=6379, db=0)
    parent_id=data_token.get('parent_id')  
    is_mum=data_token.get('is_mum')
    lock_duration=r.get(f"otp_lock_parent_{parent_id}")
    if lock_duration:
        return JsonResponse({'error':f'Trop de tentatives infructueuses. Veuillez réessayer dans {r.ttl(f"otp_lock_parent_{parent_id}")} secondes.'})
    json_data = r.get(f"otp_parent_{parent_id}")
    if not json_data:
        return JsonResponse({'error':'OTP non trouvé ou expiré'})
    data_redis=json.loads(json_data)
    otp_hash=data_redis.get('otp_hash')
    otp_saisi=data.get('otp')
    parent=Parent.objects.get(id=parent_id)
    if verify_otp(otp_saisi, otp_hash):
           r.delete(f"otp_parent_{parent_id}")
           parent.save()
           AccessToken=signing.dumps({'parent_id':data_token.get('parent_id'),'type':'access',"is_mum":is_mum})
           RefreshToken=signing.dumps({'parent_id':data_token.get('parent_id'),'type':'refresh',"is_mum":is_mum})
           return JsonResponse({"tokens":{"access":AccessToken,"refresh":RefreshToken}})
    else:
        attempts_left=data_redis.get('attempts_left') - 1
        if attempts_left <= 0:
            block_count=r.get(f"otp_block_count_parent_{parent_id}")
            if block_count is None:
                lock_duration=900 # 15 minutes
                r.setex(f"otp_lock_parent_{parent_id}",lock_duration,900)
                r.setex(f"otp_block_count_parent_{parent_id}",86400, 1)
            elif block_count == 1 :
                    lock_duration=3600 # 1 heure
                    r.setex(f"otp_lock_parent_{parent_id}",lock_duration,3600)
                    r.setex(f"otp_block_count_parent_{parent_id}",86400, 2)
            elif block_count == 2:
                lock_duration=86400 # 24 heures
                r.setex(f"otp_lock_parent_{parent_id}",lock_duration,86400)
                r.setex(f"otp_block_count_parent_{parent_id}",86400, 3)
            return JsonResponse({'error':f'OTP incorrect. Vous avez atteint le nombre maximum de tentatives. Veuillez réessayer dans {lock_duration} secondes.'})
        else:
            data_redis['attempts_left'] = attempts_left
            current_ttl = r.ttl(f"otp_parent_{parent_id}")
            r.setex(f"otp_parent_{parent_id}", current_ttl, json.dumps(data_redis)) # Mettre à jour les tentatives restantes
            return JsonResponse({'error':f'OTP incorrect. Il vous reste {attempts_left} tentative(s).'})

    
@csrf_exempt
def generer_otp(request):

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

    r = redis.Redis(host='127.0.0.1', port=6379, db=0)
    parent_id=data_token.get('parent_id')
    raw_otp, otp_hash = generate_and_hash_otp()
    data = {
        "otp_hash": otp_hash,
        "attempts_left": 3
    }
    json_data = json.dumps(data)
    r.setex(f"otp_parent_{parent_id}", 300, json_data) # Expire après 5 minutes
    return JsonResponse({"success":"OTP généré avec succès", "otp": raw_otp})

@csrf_exempt
def parent_update(request):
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
    parent_id=data_token.get('parent_id')
    is_mum=data_token.get('is_mum')
    parent=Parent.objects.get(id=parent_id)
    try:
        data=json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
    telephone=data.get('telephone')
    parsed=phonenumbers.parse(telephone,'BJ')
    if not phonenumbers.is_valid_number(parsed):
        return JsonResponse({'error':'Numéro de téléphone invalide'})
    telephone=phonenumbers.format_number(parsed,phonenumbers.PhoneNumberFormat.E164)
    print(telephone)
    if is_mum:
        parent.phone_number_mum=telephone
    else:
        parent.phone_number_dad=telephone
    parent.adresse=data.get('adresse', parent.adresse)
    parent.save()
    
    return JsonResponse({"success":"Mise à jour réussie"})

def supervisor_dashboard_view(request):
    if request.method != 'GET':
        return JsonResponse({"error": "Méthode non autorisée"}, status=405)
        
    try:
        # 1. Extraction de la liste unique de toutes les communes/zones disponibles
        zones_centres = Centre.objects.exclude(zone__isnull=True).values_list('zone', flat=True).distinct()
        communes_enfants = Enfant.objects.exclude(commune__isnull=True).values_list('commune', flat=True).distinct()
        
        communes_set = set(list(zones_centres) + list(communes_enfants))
        communes_list = sorted([c for c in communes_set if c.strip() != ""])

        if not communes_list:
            return JsonResponse({
                "communes": [],
                "stats_globales": {"totalEnfants": 0, "totalAgents": 0, "alertesRetard": 0},
                "stocks": [],
                "agents": []
            })

        # 2. Statistiques globales (Total pour le tableau de bord)
        total_enfants = Enfant.objects.count()
        total_agents = Agents.objects.count()
        
        # Volume de vaccins en alerte critique (quantité inférieure à 20 unités)
        alertes_critiques = Stock.objects.filter(qté_stock__lt=20).count()

        # 3. Récupération des stocks avec jointures (optimisé avec values et F)
        stocks_queryset = Stock.objects.select_related('centre', 'vaccin').values(
            'centre__nom',
            'centre__zone',
            vaccin__nom=F('vaccin__nom'),
            qte_stock=F('qté_stock')
        ).order_by('centre__nom')

        # 4. Récupération des agents et de leur centre de rattachement
        agents_queryset = Agents.objects.select_related('centre').values(
            'firstname',
            'lastname',
            'phone_number',
            'role',
            'centre__nom',
            centre__zone=F('centre__zone')
        ).order_by('lastname')

        # 5. Structuration de la réponse au format dictionnaire
        dashboard_payload = {
            "communes": communes_list,
            "stats_globales": {
                "totalEnfants": total_enfants,
                "totalAgents": total_agents,
                "alertesRetard": alertes_critiques
            },
            "stocks": list(stocks_queryset),
            "agents": list(agents_queryset)
        }

        return JsonResponse(dashboard_payload, safe=False)

    except Exception as e:
        return JsonResponse({"error": f"Erreur serveur : {str(e)}"}, status=500)
    

def get_superviseur(request, matricule):
    return Agents.objects.filter(matricule=matricule, role='superviseur').first()


def dashboard_superviseur(request):
    auth_header = request.headers.get('Authorization')
    if auth_header and auth_header.startswith('Bearer '):
        token = auth_header.split(' ')[1]
    else:
        return JsonResponse({"error": "Token introuvable"})
    try:
        data_token = signing.loads(token, max_age=100000)
    except signing.SignatureExpired:
        return JsonResponse({"error": "Token expiré"})
    except signing.BadSignature:
        return JsonResponse({"error": "Token invalide"})

    matricule  = data_token.get('matricule')
    superviseur = get_superviseur(request, matricule)
    if not superviseur:
        return JsonResponse({'error': 'Accès réservé aux superviseurs.'})

    commune = superviseur.commune
    today   = timezone.now().date()

    # ── Centres de la commune ─────────────────────────────────────
    centres    = Centre.objects.filter(commune=commune)
    centre_ids = centres.values_list('id', flat=True)

    # ── Enfants de la commune (par commune de résidence de l'enfant) ──
    enfants_qs   = Enfant.objects.filter(commune=commune)
    total_enfants = enfants_qs.count()

    # ── Enfants vaccinés (au moins 1 vaccination) ─────────────────
    enfants_vaccines_ids = Vaccination.objects.filter(
        enfant__in=enfants_qs
    ).values_list('enfant_id', flat=True).distinct()
    total_vaccines = len(set(enfants_vaccines_ids))


    # ── Enfants en retard ─────────────────────────────────────────
    enfants_en_retard = set()
    for enfant in enfants_qs:
        age_jours   = (today - enfant.date_naissance).days
        vaccins_dus = Vaccin.objects.filter(age_cible__lt=age_jours).exclude(nom="BCG").exclude(nom="Polio",dosage=1)
        vaccins_recus_ids = Vaccination.objects.filter(
            enfant=enfant
        ).values_list('vaccin_id', flat=True)
        if vaccins_dus.exclude(id__in=vaccins_recus_ids).exists():
            enfants_en_retard.add(enfant.id)

    total_en_retard = len(enfants_en_retard)
    total_a_jour    = total_enfants - total_en_retard  # corrigé
    taux_couverture=0
    # ── Couverture par vaccin ─────────────────────────────────────
    couverture_par_vaccin = []
    tous_vaccins = Vaccin.objects.all().order_by('age_cible')
    for vaccin in tous_vaccins:
        print(vaccin.nom)
        # Enfants de la commune dont l'âge dépasse l'age_cible du vaccin
        enfants_concernes = [
            e for e in enfants_qs
            if (today - e.date_naissance).days <= 330
        ]
        nb_concernes = len(enfants_concernes)
        if nb_concernes == 0:
            continue
        nb_vaccines = Vaccination.objects.filter(
            enfant__in=enfants_concernes,
            vaccin=vaccin
        ).count()
        taux = round((nb_vaccines / nb_concernes * 100), 1)
        if vaccin.nom=="Penta (DTC - HepB - Hib)" and vaccin.dosage==3:
           taux_couverture=taux
        couverture_par_vaccin.append({
            'vaccin':       vaccin.nom,
            'nb_concernes': nb_concernes,
            'nb_vaccines':  nb_vaccines,
            'taux':         taux,
        })

    # ── Activité des agents ───────────────────────────────────────
    activite_agents = []
    vaccinateurs = Agents.objects.filter(centre__id__in=centre_ids, role='agent_vaccinateur')
    for agent in vaccinateurs:
        activite_agents.append({
            'matricule':         agent.matricule,
            'nom':               f"{agent.firstname or ''} {agent.lastname or ''}".strip(),
            'centre':            agent.centre.nom if agent.centre else '—',
            'nb_vaccinations':   Vaccination.objects.filter(agent=agent).count(),
            'nb_enregistrements': Enfant.objects.filter(agent=agent).count(),
        })

    # ── Stocks par centre ─────────────────────────────────────────
    stocks_data = []
    for centre in centres:
        stocks = Stock.objects.filter(centre=centre).select_related('vaccin')
        if not stocks.exists():
            continue
        stocks_data.append({
            'centre': centre.nom,
            'stocks': [
                {
                    'vaccin':   s.vaccin.nom,
                    'quantite': s.qté_stock,
                    'alerte':   s.qté_stock < 10,
                }
                for s in stocks
            ]
        })

    # ── Rendez-vous à venir (7 prochains jours) ───────────────────
    dans_7_jours = today + timezone.timedelta(days=7)
    rdv_a_venir  = RendezVous.objects.filter(
        enfant__in=enfants_qs,
        date_programmee__gte=today,
        date_programmee__lte=dans_7_jours
    ).select_related('enfant', 'vaccin').order_by('date_programmee')

    rdv_data = [
        {
            'enfant': rdv.enfant.firstname+' '+rdv.enfant.lastname,
            'vaccin': f"{rdv.vaccin.nom} (dose {rdv.vaccin.dosage})" if rdv.vaccin.dosage else rdv.vaccin.nom,
            'date':   rdv.date_programmee.strftime('%d/%m/%Y'),
        }
        for rdv in rdv_a_venir
    ]

    # ── Vaccinations récentes (7 derniers jours) ──────────────────
    depuis_7_jours       = today - timezone.timedelta(days=7)
    vaccinations_recentes = Vaccination.objects.filter(
        enfant__in=enfants_qs,
        date_administration__gte=depuis_7_jours
    ).count()

    return JsonResponse({
        'commune':     commune,
        'superviseur': f"{superviseur.firstname or ''} {superviseur.lastname or ''}".strip(),
        'stats': {
            'total_enfants':    total_enfants,
            'total_vaccines':   total_vaccines,
            'total_a_jour':     total_a_jour,
            'taux_couverture':  taux_couverture,
            'total_en_retard':  total_en_retard,
            'vaccinations_7j':  vaccinations_recentes,
            'rdv_semaine':      len(rdv_data),
        },
        'couverture_par_vaccin': couverture_par_vaccin,
        'activite_agents':       activite_agents,
        'stocks':                stocks_data,
        'rdv_a_venir':           rdv_data,
    })

def notifications_enfant(request, id_enfant):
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
    parent= Parent.objects.filter(id=data_token.get('parent_id'))

    if not parent:
        return JsonResponse({'error': 'Accès réservé aux parents.'})
    notifications=Rappel.objects.filter(enfant__id=id_enfant).order_by('-created_at')
    data=[{
        'id': notification.id,
        'type': notification.type,
        'content': notification.content,
        'is_read': notification.is_read,
        'created_at': notification.created_at,
    } for notification in notifications]
    return JsonResponse({"notifications":data})
