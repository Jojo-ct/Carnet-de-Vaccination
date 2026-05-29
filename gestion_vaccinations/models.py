from django.db import models
# Create your models here.


class Vaccin(models.Model):
    nom = models.CharField(max_length=100)  # BCG, Polio, ROR, Penta...
    age_cible = models.IntegerField()  # en jours
    voie_administration = models.CharField(max_length=50)  # oral, intramusculaire...
    maladies_visees = models.TextField(blank=True,null=True)  # description
    def __str__(self):
        return self.nom

class Vaccination(models.Model):
    enfant = models.ForeignKey("users.Enfant", on_delete=models.CASCADE)
    vaccin = models.ForeignKey(Vaccin, on_delete=models.CASCADE)
    date_administration = models.DateField(auto_now_add=True)
    lot = models.CharField(max_length=50)
    agent = models.ForeignKey("users.Agents", on_delete=models.CASCADE)

class RendezVous(models.Model):
    enfant = models.ForeignKey("users.Enfant", on_delete=models.CASCADE)
    vaccin = models.ForeignKey(Vaccin, on_delete=models.CASCADE)
    date_programmee = models.DateField()
    notes = models.TextField(blank=True, null=True) 

    class Meta:
        unique_together = ('enfant', 'vaccin')  # Un seul rendez-vous par vaccin