import bcrypt
import secrets
import string
import hashlib

def hasher_password(password_en_clair):
    password_bytes = password_en_clair.encode('utf-8')
    
    # hash_genere est un objet de type 'bytes'
    hash_genere = bcrypt.hashpw(password_bytes, bcrypt.gensalt())
    
    # 👈 AJOUT DE .decode('utf-8') : Transforme les bytes en une chaîne de texte pure pour Django
    return hash_genere.decode('utf-8')

def verifier_password(password_saisi, hash_stocke):
    password_saisi_bytes = password_saisi.encode('utf-8')
    
    # 👈 SÉCURITÉ : Si hash_stocke vient de la BD, c'est un 'str'. 
    # On s'assure qu'il soit bien converti en 'bytes' avant de le donner à checkpw
    if isinstance(hash_stocke, str):
        hash_stocke = hash_stocke.encode('utf-8')
        
    return bcrypt.checkpw(password_saisi_bytes, hash_stocke)



def generate_and_hash_otp(length=6):
    # 1. Génération de l'OTP en clair (à envoyer à l'utilisateur)
    digits = string.digits
    raw_otp = ''.join(secrets.choice(digits) for _ in range(length))
    
    # 2. Hachage de l'OTP (à stocker dans Redis ou en BDD)
    # On utilise SHA-256 pour le hachage rapide en cache
    otp_hash = hashlib.sha256(raw_otp.encode('utf-8')).hexdigest()
    
    return raw_otp, otp_hash

def verify_otp(otp_saisi, otp_hash_stocke):
    # Hacher l'OTP saisi pour le comparer avec le hash stocké
    otp_saisi_hash = hashlib.sha256(otp_saisi.encode('utf-8')).hexdigest()
    
    return otp_saisi_hash == otp_hash_stocke

import phonenumbers
from phonenumbers import NumberParseException

def valider_numero(numero, nom_champ="Numéro de téléphone"):
    """
    Valide un numéro de téléphone avec la bibliothèque phonenumbers.
    Retourne (True, numero_formate) si valide, (False, message_erreur) sinon.
    Le pays par défaut est le Bénin (BJ).
    """
    if not numero:
        return False, f"{nom_champ} est obligatoire."
    try:
        parsed = phonenumbers.parse(numero, "BJ")
        if not phonenumbers.is_valid_number(parsed):
            return False, f"{nom_champ} invalide pour le Bénin."
        # Retourne le numéro au format international : +22997000000
        numero_formate = phonenumbers.format_number(
            parsed, phonenumbers.PhoneNumberFormat.E164
        )
        return True, numero_formate
    except NumberParseException:
        return False, f"{nom_champ} : format non reconnu."
