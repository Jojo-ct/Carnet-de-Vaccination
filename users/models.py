from django.db import models



class Agents(models.Model):
    matricule=models.CharField(max_length=20)
    firstname=models.CharField(max_length=50)
    lastname=models.CharField(max_length=50)
    password=models.CharField(max_length=50)
    phone_number=models.CharField(max_length=50)
    email=models.EmailField(max_length=50)
    centre=models.CharField(max_length=50)
    zone=models.CharField(max_length=50)
    role=models.CharField(max_length=50)
    must_change_password=models.BooleanField(default=False)
    def __str__(self):
        return self.firstname+' '+self.lastname
        


class Annuaire(models.Model):
    matricule=models.CharField(max_length=20)
    firstname=models.CharField(max_length=50)
    lastname=models.CharField(max_length=50)
    phone_number=models.CharField(max_length=50)
    email=models.EmailField(max_length=50)
    centre=models.CharField(max_length=50)
    zone=models.CharField(max_length=50)
    role=models.CharField(max_length=50)
    def __str__(self):
        return self.firstname+' '+self.lastname
    

class Parent(models.Model):
    phone_number_mum=models.CharField()
    phone_number_dad=models.CharField()
    password=models.CharField(default="password")
    fullname_mum=models.CharField()
    fullname_dad=models.CharField()
    adresse=models.CharField()

class Enfant(models.Model):
    id=models.CharField(primary_key=True,editable=False)
    firstname=models.CharField()
    sexe=models.CharField()
    date_naissance=models.DateField()
    parent=models.ForeignKey('Parent',on_delete=models.CASCADE)
    qr_code=models.ImageField(upload_to='qr_codes')
    created_at=models.DateTimeField(auto_now_add=True)