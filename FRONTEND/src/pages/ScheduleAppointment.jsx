import React, { useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

export default function ScheduleAppointment({childData}) {
  const { idChild } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // 1. On récupère TOUTES les données passées par la page précédente
  const idVaccinActuel = location.state?.idVaccin; 
  const vaccinActuelAgeCible = location.state?.ageCible; 

  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sécurité : Si l'agent force l'URL à la main sans passer par le profil
  if (!idVaccinActuel || !childData) {
    return (
      <div style={{ padding: '20px', color: 'red' }}>
        <h3>Erreur d'accès</h3>
        <p>Veuillez sélectionner un vaccin depuis le profil de l'enfant pour planifier un rendez-vous.</p>
        <button onClick={() => navigate(`/${idChild}`)}>Retour au profil</button>
      </div>
    );
  }

  const handleSaveRDV = async () => {
    setError('');
    
    if (!date) {
      setError("Veuillez sélectionner une date.");
      return;
    }

    // Création de la date sélectionnée à minuit pour comparer uniquement les jours
    const dateSelectionnee = new Date(date);
    dateSelectionnee.setHours(0, 0, 0, 0);

    const aujourdHui = new Date();
    aujourdHui.setHours(0, 0, 0, 0);

    if (dateSelectionnee < aujourdHui) {
      setError("La date du rendez-vous ne peut pas être dans le passé.");
      return;
    }

    // --- LOGIQUE DE VALIDATION CHRONOLOGIQUE ---
    let dernierRDVDate = null;
    let dernierRDVAgeCible = null;

    if (childData?.prochainsRDV) {
      // On filtre pour ne garder que les VRAIS rendez-vous pris par l'agent
      const vraisRDV = childData.prochainsRDV.filter(r => !r.id.toString().startsWith('sug-'));
      
      if (vraisRDV.length > 0) {
        const rdvDates = vraisRDV.map(r => {
          const [j, m, a] = r.date.split('/');
          return { 
            dateObj: new Date(`${a}-${m}-${j}`), 
            ageCible: r.age_cible // Le back doit inclure cette valeur numérique (ex: 60)
          };
        });
        
        // Tri du plus récent au plus ancien
        rdvDates.sort((a, b) => b.dateObj - a.dateObj);
        dernierRDVDate = rdvDates[0].dateObj;
        dernierRDVAgeCible = rdvDates[0].ageCible;
      }
    }

    // Borne Minimale : Comparaison avec le dernier rendez-vous pris
    if (dernierRDVDate) {
      dernierRDVDate.setHours(0,0,0,0);
      if (vaccinActuelAgeCible === dernierRDVAgeCible) {
        if (dateSelectionnee < dernierRDVDate) {
          setError(`Pour deux vaccins de même âge cible, la date doit être supérieure ou égale au dernier RDV (${dernierRDVDate.toLocaleDateString('fr-FR')}).`);
          return;
        }
      } else if (dateSelectionnee <= dernierRDVDate) {
        setError(`La date doit être strictement supérieure au dernier rendez-vous programmé (${dernierRDVDate.toLocaleDateString('fr-FR')}).`);
        return;
      }
    }

    // Borne Maximale : Empêcher de planifier après le prochain vaccin théorique normal
    if (childData?.prochainsRDV) {
      // On cible la première suggestion théorique à venir
      const suggestionsFutures = childData.prochainsRDV.filter(r => r.id.toString().startsWith('sug-'));
      
      if (suggestionsFutures.length > 0) {
        const premierFutur = suggestionsFutures[0];
        const [j, m, a] = premierFutur.date.split('/');
        const datePremierFutur = new Date(`${a}-${m}-${j}`);
        datePremierFutur.setHours(0,0,0,0);

        if (dateSelectionnee >= datePremierFutur) {
          setError(`Pour éviter un effet de cascade dans les retards, la date doit être strictement inférieure au prochain vaccin prévu (${premierFutur.titre} le ${premierFutur.date}).`);
          return;
        }
      }
    }

    // --- ENVOI DES DONNÉES À L'API ---
    setIsSubmitting(true);
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/rendezvous/programmer/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          enfant_id: idChild,
          vaccin_id: idVaccinActuel,
          date_programmee: date 
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Une erreur est survenue lors de l'enregistrement.");
      }

      alert(`Rendez-vous enregistré avec succès ! Le SMS de relance automatique est planifié pour les deux parents (${childData.parents.mere.tel} & ${childData.parents.pere.tel}).`);
      navigate(`/${idChild}`);

    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="schedule-container" style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
      <h2>Programmer un rattrapage</h2>
      <p>Enfant : <strong>{childData.nom}</strong></p>
      
      {error && (
        <div style={{ color: 'white', backgroundColor: '#d93025', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '0.9rem' }}>
          ⚠️ {error}
        </div>
      )}

      <div className="form-group" style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px' }}>Choisir la date du rendez-vous :</label>
        <input 
          type="date" 
          value={date} 
          onChange={(e) => setDate(e.target.value)}
          style={{ width: '100%', padding: '10px', fontSize: '1rem', borderRadius: '4px', border: '1px solid #ccc' }}
          disabled={isSubmitting}
        />
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <button 
          onClick={() => navigate(`/${idChild}`)} 
          style={{ padding: '10px 15px', border: '1px solid #ccc', background: '#fff', borderRadius: '4px', cursor: 'pointer' }}
          disabled={isSubmitting}
        >
          Annuler
        </button>
        
        <button 
          onClick={handleSaveRDV} 
          style={{ padding: '10px 15px', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: isSubmitting ? 'not-allowed' : 'pointer', flex: 1 }}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Enregistrement..." : "Confirmer le rendez-vous"}
        </button>
      </div>
    </div>
  );
}