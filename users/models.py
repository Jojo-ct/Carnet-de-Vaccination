from django.db import models
from encrypted_model_fields.fields import EncryptedCharField, EncryptedIntegerField, EncryptedDateField, EncryptedTextField
import hashlib
import unicodedata
from django.db.models import Max
import datetime
import phonenumbers



def generer_matricule():
    annee = datetime.date.today().year
    dernier = Agents.objects.filter(
        matricule__startswith=f"PEV-{annee}-"
    ).aggregate(Max('matricule'))['matricule__max']
    
    if dernier:
        dernier_num = int(dernier.split('-')[-1])
        nouveau_num = dernier_num + 1
    else:
        nouveau_num = 1
    
    return f"PEV-{annee}-{nouveau_num:05d}"

class Agents(models.Model):
    ACTION_CHOICES = [
        ('agent_vaccinateur',       'agent_vaccinateur'),
        ('superviseur',  'superviseur'),
    ]
    matricule=models.CharField(max_length=20,editable=False,blank=True,unique=True)
    firstname=EncryptedCharField(max_length=50)
    firstname_hash=models.CharField(max_length=64,editable=False)
    lastname=EncryptedCharField(max_length=50)
    lastname_hash=models.CharField(max_length=64,editable=False)
    phone_number=EncryptedCharField(max_length=50)
    phone_number_hash=models.CharField(max_length=64,editable=False)
    centre=models.ForeignKey('Centre', on_delete=models.CASCADE, null=True, blank=True)
    commune=models.CharField(max_length=50,null=True,blank=True)
    role=models.CharField(max_length=50,null=True,choices=ACTION_CHOICES)
    password = models.CharField(max_length=255,editable=False,default="$2b$12$4gR8xHIknJA4QprSYxiP6e/NJwa0sMnkwFiqd1mgRgK97/r1h6jlO")  # hashé
    first_login = models.BooleanField(default=True,editable=False)
    def save(self, *args, **kwargs):
        # Liste des correspondances (Champ en clair -> Champ de sa version Hashée)
        champs_a_hacher = {
            'phone_number': 'phone_number_hash',
            'firstname': 'firstname_hash',
            'lastname': 'lastname_hash',
            # Ajoutez les autres ici au fur et à mesure...
        }
        
        for champ_clair, champ_hash in champs_a_hacher.items():
            valeur = getattr(self, champ_clair)
            if valeur:
                # On calcule le hash automatiquement pour chaque champ de la liste
                if champ_clair == "phone_number":
                    parsed=phonenumbers.parse(valeur,'BJ')
                    valeur=phonenumbers.format_number(parsed,phonenumbers.PhoneNumberFormat.E164)
                hash_calcule = hashlib.sha256(valeur.encode()).hexdigest()
                setattr(self, champ_hash, hash_calcule)
            else:
                setattr(self, champ_hash, None)
        if not self.matricule:
            self.matricule=generer_matricule()
                
        super().save(*args, **kwargs)
    def __str__(self):
        return f"{self.firstname} {self.lastname} ({self.role})"



        

    
class Parent(models.Model):
    phone_number_mum=EncryptedCharField(max_length=50,null=True,unique=True)
    phone_number_mum_hash=models.CharField(max_length=64,null=True)
    phone_number_dad=EncryptedCharField(max_length=50,null=True,unique=True)
    phone_number_dad_hash=models.CharField(max_length=64,null=True)
    fullname_mum=EncryptedCharField(max_length=100,null=True)
    fullname_mum_hash=models.CharField(max_length=64,null=True)
    fullname_dad=EncryptedCharField(max_length=100,null=True)
    fullname_dad_hash=models.CharField(max_length=64,null=True)
    adresse=EncryptedCharField(max_length=200,null=True)
    adresse_hash=models.CharField(max_length=64,null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['phone_number_mum', 'phone_number_dad'], 
                name='unique_parent_phone_number_mum_phone_number_dad'
            )
        ]
      # Liste des correspondances (Champ en clair -> Champ de sa version Hashée)
    def save(self, *args, **kwargs):
        champs_a_hacher = {
            'phone_number_mum': 'phone_number_mum_hash',
            'phone_number_dad': 'phone_number_dad_hash',
            'fullname_mum': 'fullname_mum_hash',
            'fullname_dad': 'fullname_dad_hash',
            'adresse': 'adresse_hash',
            # Ajoutez les autres ici au fur et à mesure...
        }
        
        for champ_clair, champ_hash in champs_a_hacher.items():
            valeur = getattr(self, champ_clair)
            if valeur:
                # On calcule le hash automatiquement pour chaque champ de la liste
                hash_calcule = hashlib.sha256(valeur.encode()).hexdigest()
                setattr(self, champ_hash, hash_calcule)
            else:
                setattr(self, champ_hash, None)
                
        super().save(*args, **kwargs)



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


class Enfant(models.Model):
    id=models.CharField(primary_key=True)
    firstname=EncryptedCharField(max_length=50,null=True)
    firstname_hash=models.CharField(max_length=64,null=True)
    lastname=EncryptedCharField(max_length=50,null=True)
    lastname_hash=models.CharField(max_length=64,null=True)
    sexe=models.CharField(max_length=10,null=True)
    date_naissance=EncryptedDateField()
    date_naissance_hash=models.CharField(max_length=64,null=True)
    parent=models.ForeignKey('Parent',on_delete=models.CASCADE)
    commune=models.CharField(max_length=50,null=True)
    qr_code=models.ImageField(upload_to='qr_codes',null=True,blank=True)
    agent=models.ForeignKey('Agents',on_delete=models.SET_NULL,null=True)
    created_at=models.DateTimeField(auto_now_add=True)
    def __str__(self):
      return f"{self.firstname or ''} {self.lastname or ''} - {self.id}".strip()
    def save(self, *args, **kwargs):
        # Liste des correspondances (Champ en clair -> Champ de sa version Hashée)
        champs_a_hacher = {
            'date_naissance': 'date_naissance_hash',
            'firstname': 'firstname_hash',
            'lastname': 'lastname_hash',
            # Ajoutez les autres ici au fur et à mesure...
        }
        
        for champ_clair, champ_hash in champs_a_hacher.items():
            valeur = getattr(self, champ_clair)
            if valeur:
                if champ_clair == "date_naissance":
                    valeur=str(valeur)
                if champ_clair == "firstname" :
                    valeur=normaliser_texte(valeur)
                # On calcule le hash automatiquement pour chaque champ de la liste
                hash_calcule = hashlib.sha256(valeur.encode()).hexdigest()
                setattr(self, champ_hash, hash_calcule)
            else:
                setattr(self, champ_hash, None)
                
        super().save(*args, **kwargs)
    

class Centre(models.Model):
     nom=models.CharField(max_length=100,null=True)
     commune=models.CharField(max_length=100,null=True)
     def __str__(self):
        return f"{self.nom}"

class Rappel(models.Model):
    enfant=models.ForeignKey('Enfant',on_delete=models.CASCADE,null=True)
    vaccins=models.ManyToManyField("gestion_vaccinations.Vaccin")
    is_read=models.BooleanField()
    type=models.CharField(max_length=50,null=True)
    delai=models.IntegerField(null=True)  # en jours
    content=EncryptedTextField(null=True)
    created_at=models.DateField(auto_now_add=True)

class Stock(models.Model):
    centre=models.ForeignKey('Centre',on_delete=models.CASCADE)
    vaccin=models.ForeignKey("gestion_vaccinations.Vaccin",on_delete=models.CASCADE)
    qté_stock=models.IntegerField()

class JournalAudit(models.Model):
    ACTION_CHOICES = [
        ('connexion',       'Connexion'),
        ('enregistrement',  'Enregistrement enfant'),
        ('vaccination',     'Acte de vaccination'),
        ('rattrapage',      'Programmation rattrapage'),
        ('modification',    'Modification'),
        ('suppression',     'Suppression'),
    ]
    agent       = models.ForeignKey(Agents, on_delete=models.SET_NULL, null=True)
    action      = models.CharField(max_length=50, choices=ACTION_CHOICES)
    description = models.TextField()
    objet_id    = models.CharField(max_length=100, blank=True, null=True)  # ID de l'enfant ou vaccin concerné
    adresse_ip  = models.GenericIPAddressField(null=True)
    horodatage  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-horodatage']