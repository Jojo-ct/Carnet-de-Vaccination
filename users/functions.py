import bcrypt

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

