from datetime import date,timedelta
import holidays


def age(date1,date2):
        diff=date2-date1
        days=diff.days
        a=days/365
        m=days/30
        s=days/7

        if int(a) > 0:
            return f"{int(a)} années"
        elif int(m) > 0:
            return f"{int(m)} mois"
        elif int(s) > 0:
            return f"{int(s)} semaines"
        else:
            return f"{days} jours"

def ferie_ou_weekend(date_cible):
    feries=holidays.HolidayBase()
    feries.append({
    date(2026, 1, 1): "Jour de l'an",
    date(2026, 1, 8): "Fête du Vodoun",
    date(2026, 1, 9): "Fête du Vodoun",
    date(2026, 1, 10): "Fête du Vodoun",
    date(2026, 4, 6): "Lundi de Pâques",
    date(2026, 5, 1): "Fête du Travail",
    date(2026, 5, 14): "Ascension",
    date(2026, 5, 25): "Lundi de Pentecôte",
    date(2026, 5, 27): "Tabaski (Aïd el-Adha)",
    date(2026, 8, 1): "Fête Nationale",
    date(2026, 8, 15): "Assomption",
    date(2026, 11, 1): "Toussaint",
    date(2026, 12, 25): "Noël",
    })
    if date_cible in feries:
        return True
    if date_cible.weekday() >= 5:
        return True
    return False

def date_rendez_vous(date_normale):
    if ferie_ou_weekend(date_normale):
        date_rendez_vous=date_normale+timedelta(days=1)
        while ferie_ou_weekend(date_rendez_vous):
          date_rendez_vous=date_rendez_vous+timedelta(days=1)
    return date_rendez_vous