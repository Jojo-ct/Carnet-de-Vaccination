from django.shortcuts import render
from django.http import JsonResponse
import json
from .models import Agents,Enfant,Parent
from .functions import hasher_password,verifier_password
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
      password_saisi=data.get('password')
      if role == "parent":
         telephone=data.get('telephone')
         try:
            parent=Parent.objects.get(phone_number_mum=telephone)
         except Parent.DoesNotExist:
             try:
               parent=Parent.objects.get(phone_number_dad=telephone)
             except Parent.DoesNotExist:
                return JsonResponse({"error":"Numéro de téléphone ou mot de passe invalide"})
          
         hash=parent.password
      else:
         matricule=data.get('matricule')
         user=Agents.objects.filter(matricule=matricule,role=role)
         if user:
            if user.first().first_login:
               if password_saisi != "password":
                  return JsonResponse({"error":"Matricule ou mot de passe invalide"})
               else:
                  RestrictedToken=signing.dumps({'matricule':user.first().matricule,'first_login':True,'role':role})
                  return JsonResponse({"first_login":True,"tokens":{"restricted":RestrictedToken}})
            else:
               hash=user.first().password
               if verifier_password(password_saisi,hash.encode('utf-8')):
                  AccessToken=signing.dumps({'matricule':user.first().matricule,'type':'access'})
                  RefreshToken=signing.dumps({'matricule':user.first().matricule,'type':'refresh'})
                  return JsonResponse({"success":"Connexion réussie", "tokens":{"access":AccessToken,"refresh":RefreshToken}})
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
         role=data_token.get('role')
         if role != 'parent':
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


def recherche_enfant_dashboard(request):
    
    # Extraction des paramètres d'URL
    firstname = request.GET.get('firstname', '').strip()
    phone = request.GET.get('phone', '').strip()
    
    queryset = Enfant.objects.all()
    # Application combinée des filtres (Prénom ET Numéro)
    if firstname:
        queryset = queryset.filter(firstname__icontains=firstname)
    if phone:
       queryset = queryset.filter(
       Q(parent__phone_number_mum__icontains=phone) | 
       Q(parent__phone_number_dad__icontains=phone)
) 

        
    # Limiter le résultat aux 15 premières correspondances pour préserver les perfs
    results = queryset.select_related('parent')[:15]
    
    data = [
        {
            "id": e.id,
            "firstname": e.firstname,
            "lastname": e.lastname,
            "date_naissance": e.date_naissance.strftime("%d/%m/%Y"),
            "mere_phone": e.parent.phone_number_mum,
            "pere_phone": e.parent.phone_number_dad
        } for e in results
    ]
    
    return JsonResponse({"success":True,"enfants":data})



@csrf_exempt
def enregistrer_enfant_vax(request):
    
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
    
    try:
        # 1. Création ou récupération des entités parents
        parent= Parent.objects.create(
            fullname_mum=data['nom_maman'],
            phone_number_mum=data['phone_maman'],
            fullname_dad=data['nom_papa'],
            phone_number_dad=data['phone_papa'],
            adresse=data['adresse']
        )
        
        # 2. Enregistrement de l'enfant en bdd
        id=str(ULID())
        enfant = Enfant.objects.create(
            id=id,
            firstname=data['firstname'],
            lastname=data['lastname'],
            date_naissance=datetime.datetime.strptime(data['date_naissance'], "%Y-%m-%d").date(),
            sexe=data['sexe'],
            commune=data['commune'],
            parent=parent,
            agent=agent
        )
        
        # 3. GÉNÉRATION DU QR CODE UNIQUE
        # Le QR code contient l'URL absolue ou l'identifiant pour le scanner
        qr_data = f"CARNETVAX_ENFANT_ID:{enfant.id}"
        qr = qrcode.QRCode(version=1, box_size=10, border=4)
        qr.add_data(qr_data)
        qr.make(fit=True)
        
        # Sauvegarde de l'image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Configuration des dossiers médias
        filename = f"qrcode_enfant_{enfant.id}.png"
        buffer = BytesIO()
        img.save(buffer, format="PNG")
        file_buffer = ContentFile(buffer.getvalue())
        enfant.qr_code.save(filename, file_buffer, save=True)
        
        # 4. Pipeline d'automatisation Redis : Notification de flux en temps réel
   
        r = redis.Redis(host='127.0.0.1', port=6379, db=0)
        flux_key = f"flux_activites_dashboard_centre_{agent.centre.id}"
        
        notification_text = f"👶 Nouvel enfant enregistré : <b>{enfant.firstname} {enfant.lastname}</b> ({enfant.commune})"
        event_data = {
            "type": "inscription",
            "text": notification_text,
            "time": datetime.datetime.now().strftime("%H:%M")
        }
        r.lpush(flux_key, json.dumps(event_data))
        r.ltrim(flux_key, 0, 9) # On garde les 10 derniers événements
        channel_layer=get_channel_layer()
        async_to_sync(channel_layer.group_send)(
           f"dashboard_centre_{agent.centre.id}",
           {"type":"update_dashboard_data"}
        )
        
        return JsonResponse({
            "enfant_id": enfant.id,
            "qrcode_url": enfant.qr_code.url
        }, status=201)
        
    except Exception as e:
        return JsonResponse({"error": f"Erreur serveur interne : {str(e)}"}, status=400)
