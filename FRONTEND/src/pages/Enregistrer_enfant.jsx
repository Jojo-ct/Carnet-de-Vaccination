import { useState,useContext} from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'
import axios from 'axios';
import { AuthContext } from '../AuthContext';
import { useNavigate } from 'react-router-dom';




const FormulaireEnfant = () => {
  // 1. État initial pour les champs du formulaire
  const [formData, setFormData] = useState({
    lastname: "",
    firstname: "",
    sxe: "",
    date_naissance: "",
    phone_number_mum: "",
    phone_number_dad: "",
    fullname_mum: "",
    fullname_dad: "",
    adresse: "",
  });
  const {authState}=useContext(AuthContext)

  // 2. État pour stocker les erreurs du backend
  const [errors, setErrors] = useState({});
  
  // État pour afficher un message de succès global si nécessaire
  const [successMessage, setSuccessMessage] = useState("");

  // 3. Gestionnaire de modification des champs
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });

    // Optionnel : Effacer l'erreur du champ dès que l'utilisateur recommence à saisir
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: null,
      });
    }
  };

  // 4. Gestionnaire de soumission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({}); // Réinitialiser les erreurs à chaque tentative
    setSuccessMessage("");

    try {
      // Remplacer l'URL par celle de ton backend (ex: http://localhost:8000/api/...)
      const response=await axios.post('http://localhost:8000/api/...',formData,{
  headers: {
    'Authorization': `Bearer ${token}`,
  }});

      if (data.succes) {
        setSuccessMessage("Formulaire soumis avec succès !");
        // Réinitialiser le formulaire si nécessaire
        setFormData({
          lastname: "",
          firstname: "",
          sxe: "",
          date_naissance: "",
          phone_number_mum: "",
          phone_number_dad: "",
          fullname_mum: "",
          fullname_dad: "",
          adresse: "",
        });
      } else if (data.error) {
        // data.error contient l'objet { lastname: "...", firstname: "..." }
        setErrors(data.error);
      }
    } catch (err) {
      console.error("Erreur lors de la communication avec le serveur:", err);
    }
  };

  return (
    <div style={{ maxWidth: "500px", margin: "0 auto", padding: "20px" }}>
      <h2>Inscription</h2>
      
      {successMessage && <div style={{ color: "green", marginBottom: "15px" }}>{successMessage}</div>}

      <form onSubmit={handleSubmit}>
        
        {/* Champ Nom */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Nom :</label>
          {errors.lastname && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.lastname}</span>}
          <input
            type="text"
            name="lastname"
            value={formData.lastname}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Prénom */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Prénom :</label>
          {errors.firstname && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.firstname}</span>}
          <input
            type="text"
            name="firstname"
            value={formData.firstname}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Sexe */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Sexe :</label>
          {errors.sxe && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.sxe}</span>}
          <select
            name="sxe"
            value={formData.sxe}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          >
            <option value="">Sélectionnez</option>
            <option value="M">Masculin</option>
            <option value="F">Féminin</option>
          </select>
        </div>

        {/* Champ Date de naissance */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Date de naissance :</label>
          {errors.date_naissance && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.date_naissance}</span>}
          <input
            type="date"
            name="date_naissance"
            value={formData.date_naissance}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Nom complet de la mère */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Nom complet de la mère :</label>
          {errors.fullname_mum && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.fullname_mum}</span>}
          <input
            type="text"
            name="fullname_mum"
            value={formData.fullname_mum}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Téléphone de la mère */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Téléphone de la mère :</label>
          {errors.phone_number_mum && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.phone_number_mum}</span>}
          <input
            type="tel"
            name="phone_number_mum"
            value={formData.phone_number_mum}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Nom complet du père */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Nom complet du père :</label>
          {errors.fullname_dad && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.fullname_dad}</span>}
          <input
            type="text"
            name="fullname_dad"
            value={formData.fullname_dad}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Téléphone du père */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Téléphone du père :</label>
          {errors.phone_number_dad && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.phone_number_dad}</span>}
          <input
            type="tel"
            name="phone_number_dad"
            value={formData.phone_number_dad}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        {/* Champ Adresse */}
        <div style={{ marginBottom: "15px" }}>
          <label style={{ display: "block", fontWeight: "bold" }}>Adresse :</label>
          {errors.adresse && <span style={{ color: "red", fontSize: "14px", display: "block" }}>{errors.adresse}</span>}
          <textarea
            name="adresse"
            value={formData.adresse}
            onChange={handleChange}
            style={{ width: "100%", padding: "8px", marginTop: "5px" }}
          />
        </div>

        <button type="submit" style={{ padding: "10px 20px", cursor: "pointer" }}>
          Soumettre
        </button>
      </form>
    </div>
  );
};

export default FormulaireEnfant;