# domain

Objets et règles métier (R1 à R17) et leurs tests. Aucune dépendance à React ni à Dexie.

- `model.ts` : modèle de données (Terrain, Décor, Potager, Planche, Famille, Espèce, Variété, Lot de semis, Mise en place, Récolte) et préférences. Format de fichier 3.
- `catalog.ts` : catalogue de départ (lot 2) : les 11 familles avec leur délai et leurs sources (R6), les espèces courantes, avec des identifiants fixes.
- `catalogView.ts` : mots, recherche et filtres de l'écran Catalogue.
- `decor.ts` : bibliothèque du décor du plan (lot 3), textes et cotes.
- `beds.ts` : potagers et planches : lettres, découpage, redécoupage qui archive (R5, R13).
- `rotation.ts` : rotations (lot 4) : familles d'une planche par saison (R1), alerte détaillée (R2), vivaces hors rotation (R4), historique repris des planches remplacées (R5, R13), cultures à cheval sur deux saisons (R7).

Les règles arrivent avec leurs lots (R6 au lot 2, R1 à R10 au lot 4…).
