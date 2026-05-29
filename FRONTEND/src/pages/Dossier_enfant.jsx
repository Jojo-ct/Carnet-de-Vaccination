import React, { useState, useContext,useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../AuthContext';
import { useNavigate } from 'react-router-dom';




function Dossier_enfant() {
  const [infos_enfant,setInfos_enfant]=useState({})
  const [onglet,setOnglet]=useState("Historique")

  const{AuthState}=useContext(AuthContext)
  const navigate=useNavigate()
  const { id } = useParams();
  
  useEffect(async()=>{
    const response=await axios.get('/espace_vaccinal_enfant/id',{
  headers: {
    'Authorization': `Bearer ${authState.accessToken}`
  }})
    setInfos_enfant(response.data)

  },[])
  const historique=()=> {
    setOnglet("Historique")
  }
  const calendrier=()=> {
    setOnglet("Calendrier")
  }
  const parent=()=> {
    setOnglet("parent")
  }
  const parent=()=> {
    setOnglet("rendez-vous")
  }


 


  return (
    <>
    </>
  )
}

export default Espace_agentv