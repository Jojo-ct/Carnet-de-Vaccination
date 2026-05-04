import bcrypt
import jwt
import datetime

def hasher_password(password_en_clair):
    # Conversion de la chaîne en octets (bytes)
    password_bytes = password_en_clair.encode('utf-8')
    
    # Génération du sel et hachage
    # salt est généré automatiquement par gensalt()
    hash_genere = bcrypt.hashpw(password_bytes, bcrypt.gensalt())
    
    return hash_genere

def verifier_password(password_saisi, hash_stocke):
    # Conversion de la saisie en octets
    password_saisi_bytes = password_saisi.encode('utf-8')
    
    # Vérification (renvoie True ou False)
    return bcrypt.checkpw(password_saisi_bytes, hash_stocke)


