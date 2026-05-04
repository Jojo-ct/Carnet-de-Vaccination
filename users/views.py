from django.shortcuts import render
from django.http import JsonResponse
import json
from .models import Agents,Annuaire,Enfant,Parent
from .functions import hasher_password,verifier_password
from django.core import signing
from django.views.decorators.csrf import csrf_exempt
from ulid import ULID
import qrcode
from io import BytesIO
from django.core.files import File
from PIL import Image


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

def login(request):
      try:
        data=json.loads(request.body)
      except json.JSONDecodeError:
        return JsonResponse({'error':'Invalid JSON'})
      matricule=data.get('matricule')
      try:
        agent=Agents.objects.get(matricule=matricule)
      except Agents.DoesNotExist:
          return JsonResponse({"error":"Matricule ou mot de passe invalide"})
      password=data.get('password')
      hash=agent.password
      if verifier_password(password,hash):
          if agent.must_change_password==True:
              RestrictedToken=signing.dumps({'matricule':agent.matricule,'must_change_password':True})
              return JsonResponse({"success":"Connexion réussie mais le mot de passe doit être changé","RestrictedToken":RestrictedToken})
          else:
              AccessToken=signing.dumps({'matricule':agent.matricule,'type':'access'})
              RefreshToken=signing.dumps({'matricule':agent.matricule,'type':'refresh'})
              return JsonResponse({"success":"Connexion réussie","AccessToken":AccessToken,"RefreshToken":RefreshToken})
              

def change_password(request):
    auth_header = request.headers.get('Authorization')
    
    if auth_header and auth_header.startswith('Bearer '):
        # On sépare "Bearer" du token lui-même
        token = auth_header.split(' ')[1]
    else:
         return JsonResponse({"error":"Token introuvable"})
    try:
      data = signing.loads(token, max_age=900) # Expire après 15 min
    except signing.SignatureExpired:
        return JsonResponse({"error":"Token expiré"})
    except signing.BadSignature:
        return JsonResponse({"error":"Token invalide"})
    if "must_change_password" in data:
        matricule=data.get('matricule')
        try:
          agent=Agents.objects.get(matricule=matricule)
        except Agents.DoesNotExist:
          return JsonResponse({"error":"Utilisateur introuvable"})
        try:
          data=json.loads(request.body)
        except json.JSONDecodeError:
          return JsonResponse({'error':'Invalid JSON'})
        password=data.get("password")
        confirm_password=data.get("password")
        if password == "jojo123!":
           return JsonResponse({"error":"Ce mot de passe correspond à l'ancien"})
        if password != confirm_password:
           return JsonResponse({"error":"Les mots de passe ne correspondent pas"})
        else:
           hash=hasher_password(password)
           agent.password=hash
           agent.must_change_password=False
           agent.save()
           return JsonResponse({"success":"Mot de passe modifié"})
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

   enfant_id=str(ULID())
   website=""
   qr_image = qrcode.make(website)
   canvas = Image.new('RGB', (290, 290), 'white')
   canvas.paste(qr_image)
   fname = f'qr_code_{enfant_id}.png'
   buffer = BytesIO()
   canvas.save(buffer, 'PNG')
   canvas.close()