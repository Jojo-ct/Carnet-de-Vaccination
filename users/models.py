from django.db import models






class Agents(models.Model):
    matricule=models.CharField(max_length=20,null=True)
    firstname=models.CharField(max_length=50,null=True)
    lastname=models.CharField(max_length=50,null=True)
    phone_number=models.CharField(max_length=50,null=True)
    email=models.EmailField(max_length=50,null=True)
    centre=models.ForeignKey('Centre', on_delete=models.CASCADE, null=True)
    role=models.CharField(max_length=50,null=True)
    password = models.CharField(max_length=128,null=True)  # hashé
    first_login = models.BooleanField(default=True)
        

    
class Parent(models.Model):
    phone_number_mum=models.CharField()
    phone_number_dad=models.CharField()
    password=models.CharField(default="password")
    fullname_mum=models.CharField()
    fullname_dad=models.CharField()
    adresse=models.CharField()


class Enfant(models.Model):
    id=models.CharField(primary_key=True)
    firstname=models.CharField()
    lastname=models.CharField(null=True)
    sexe=models.CharField()
    date_naissance=models.DateField()
    parent=models.ForeignKey('Parent',on_delete=models.CASCADE)
    commune=models.CharField(null=True)
    qr_code=models.ImageField(upload_to='qr_codes',null=True,blank=True)
    agent=models.ForeignKey('Agents',on_delete=models.SET_NULL,null=True)
    created_at=models.DateTimeField(auto_now_add=True)
    def __str__(self):
      return f"{self.firstname or ''} {self.lastname or ''} - {self.id}".strip()

class Centre(models.Model):
     nom=models.CharField()
     zone=models.CharField()

class Rappel(models.Model):
    parent=models.ForeignKey('Parent',on_delete=models.CASCADE)
    vaccins=models.ManyToManyField("gestion_vaccinations.Vaccin")
    content=models.CharField()
    is_read=models.BooleanField()
    created_at=models.DateField(auto_now_add=True)

class Stock(models.Model):
    centre=models.ForeignKey('Centre',on_delete=models.CASCADE)
    vaccin=models.ForeignKey("gestion_vaccinations.Vaccin",on_delete=models.CASCADE)
    qté_stock=models.IntegerField()