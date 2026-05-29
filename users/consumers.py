import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from datetime import date
from django.apps import apps
import redis
from django.core import signing

# Connexion globale à l'instance Redis locale
r = redis.Redis(host='127.0.0.1', port=6379, db=0, decode_responses=True)

import json
from datetime import date
from django.apps import apps
from django.core import signing
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
import redis

# Assurez-vous que votre connexion Redis est bien initialisée ici
r = redis.Redis(host='127.0.0.1', port=6379, decode_responses=True)

class DashboardConsumer(AsyncWebsocketConsumer):

    def _get_agent(self, matricule):
        Agents = apps.get_model('users', 'Agents')
        try:
            return Agents.objects.select_related('centre').get(matricule=matricule)
        except Agents.DoesNotExist:
            return None

    async def connect(self):
        query_string = self.scope.get("query_string", b"").decode("utf-8")
        query_params = dict(qc.split("=") for qc in query_string.split("&") if "=" in qc)
        token_key = query_params.get("token", None)
        
        if token_key:
            try:
                # 1. Décodage du token
                data = signing.loads(token_key)
                matricule = data.get("matricule")
                
                # 2. Récupération asynchrone de l'agent
                get_agent_async = database_sync_to_async(self._get_agent)
                self.user = await get_agent_async(matricule)
                
                if self.user:
                    self.agent = self.user 
                    
                    #  CORRECTION ICI : On utilise centre_id (l'ID brut) au lieu de centre.id
                    # Cela évite à Django de faire une requête synchrone cachée !
                    centre_id = getattr(self.agent, 'centre_id', None)
                    suffixe = centre_id
                    
                    self.room_group_name = f"dashboard_centre_{suffixe}"
                    self.redis_flux_key = f"flux_activites_{self.room_group_name}"
                    
                    # 3. Rejoindre le groupe Channels
                    await self.channel_layer.group_add(
                        self.room_group_name,
                        self.channel_name
                    )
                    
                    # 4. Accepter la connexion
                    await self.accept()
                    print(f" Accès autorisé pour le groupe : {self.room_group_name}")
                    
                    # 5. Envoyer les données de départ
                    await self.send_current_data()
                else:
                    await self.close()
                    
            except (signing.BadSignature, signing.SignatureExpired):
                await self.close()
            except Exception as e:
                # Au cas où un autre piège subsiste, on garde l'affichage
                print(f"💥 CRASH INATTENDU dans connect : {str(e)}")
                await self.close()
        else:
            await self.close()
        async def disconnect(self, close_code):
            # Sécurité : On vérifie que l'agent et le groupe existent avant de les retirer
            if hasattr(self, 'user') and self.user and hasattr(self, 'room_group_name'):
                await self.channel_layer.group_discard(
                    self.room_group_name,
                    self.channel_name
                )

    async def update_dashboard_data(self, event):
        # Appelée via self.channel_layer.group_send depuis vos signaux/vues Django
        await self.send_current_data()

    async def send_current_data(self):
        metrics = await self.get_dashboard_metrics()
        await self.send(text_data=json.dumps(metrics))

    @database_sync_to_async
    def get_dashboard_metrics(self):
        Enfant = apps.get_model('users', 'Enfant')
        Vaccination = apps.get_model('gestion_vaccinations', 'Vaccination')
        Stock = apps.get_model('users', 'Stock')
        
        today = date.today()
        
        # Enregistrements de l'agent connecté aujourd'hui
        enfants_count = Enfant.objects.filter(
            created_at__date=today, 
            agent=self.agent
        ).count()

        # Actes de vaccination de l'agent connecté aujourd'hui
        actes_count = Vaccination.objects.filter(
            date_administration=today, 
            agent=self.agent
        ).count()

        # État des stocks du centre lié à l'agent
        stocks_data = []
        if hasattr(self.agent, 'centre') and self.agent.centre:
            stocks_query = Stock.objects.filter(centre=self.agent.centre).select_related('vaccin')
            stocks_data = [
                {
                    "vaccin": s.vaccin.nom,
                    "qte": s.qté_stock,
                    "critique": s.qté_stock < 20
                } for s in stocks_query
            ]

        # Récupération du flux d'activités depuis Redis
        flux_data = []
        if hasattr(self, 'redis_flux_key'):
            raw_flux = r.lrange(self.redis_flux_key, 0, 9)
            flux_data = [json.loads(item) for item in raw_flux]

        return {
            "enfants_enregistres": enfants_count if enfants_count > 0 else 0,
            "actes_du_jour": actes_count if actes_count > 0 else 0,
            "stocks": stocks_data,
            "flux": flux_data,
            "centre":self.agent.centre.nom

        }