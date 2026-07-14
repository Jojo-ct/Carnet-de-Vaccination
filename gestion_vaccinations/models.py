from django.db import models
from encrypted_model_fields.fields import EncryptedCharField, EncryptedIntegerField, EncryptedDateField
from datetime import date
# Create your models here.


class Vaccin(models.Model):
    nom = models.CharField(max_length=100)  # BCG, Polio, ROR, Penta...
    age_cible = models.IntegerField()  # en jours
    voie_administration = models.CharField(max_length=50)  # oral, intramusculaire...
    type = models.CharField(max_length=50,null=True)  # unique, multi
    dosage=models.IntegerField(null=True, blank=True) 
    maladies_visees = models.TextField(blank=True,null=True)  # description
    def __str__(self):
        return self.nom

class Vaccination(models.Model):
    enfant = models.ForeignKey("users.Enfant", on_delete=models.CASCADE)
    vaccin = models.ForeignKey(Vaccin, on_delete=models.CASCADE)
    date_administration = models.DateField(null=True,blank=True)
    lot = models.CharField(max_length=50)
    agent = models.ForeignKey("users.Agents", on_delete=models.CASCADE)
    def save(self, *args, **kwargs):
        if not self.date_administration:
            self.date_administration=date.today()
        super().save(*args, **kwargs)

class RendezVous(models.Model):
    enfant = models.ForeignKey("users.Enfant", on_delete=models.CASCADE)
    vaccin = models.ForeignKey(Vaccin, on_delete=models.CASCADE)
    date_programmee = models.DateField()