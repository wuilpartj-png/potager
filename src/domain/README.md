# domain

Objets et règles métier (R1 à R17) et leurs tests. Aucune dépendance à React ni à Dexie.

- `model.ts` : modèle de données (Terrain, Décor, Potager, Planche, Famille, Espèce, Variété, Lot de semis, Mise en place, Récolte) et préférences. Format de fichier 2.
- `catalog.ts` : catalogue de départ (lot 2) : les 11 familles avec leur délai et leurs sources (R6), les espèces courantes, avec des identifiants fixes.

Les règles arrivent avec leurs lots (R6 au lot 2, R1 à R10 au lot 4…).
