# data

Base du navigateur, fichier du dossier Drive et copies de sécurité (lot 1), catalogue (lot 2), plan (lot 3).

| Fichier | Rôle |
| --- | --- |
| `index.ts` | Ce que les écrans utilisent : `dataStore`, `folderSync`, démarrage, choix du dossier, préférences, export, restauration |
| `schema.ts` | Liste des tables écrites dans `potager.json`, type `Snapshot` |
| `db.ts` | Base Dexie, schéma v3 (11 tables de données + `local`, propre au navigateur) |
| `store.ts` | `DataStore` : seul accès aux données ; chaque modification passe par `commit()` ; complète le catalogue de départ |
| `fileFormat.ts` | Format versionné de `potager.json` (version 3), contrôles à l'import |
| `migrations.ts` | Migrations du format, les mêmes pour le fichier et la base du navigateur |
| `catalogData.ts` | Modifications du catalogue (familles, espèces, variétés) |
| `planData.ts` | `PlanHistory` : modifications du plan, Annuler et Rétablir |
| `pictures.ts` | Fond de plan : fichier daté dans le dossier Potager et copie dans le navigateur |
| `folder.ts` | Dossier « Potager » via l'API File System Access (Chrome, Edge) |
| `sync.ts` | `FolderSync` : écriture 3 s après une modification, la version la plus récente gagne |
| `backups.ts` | Copie hebdomadaire et copies de sécurité dans `sauvegardes/` |
| `restore.ts` | Export et restauration (R14 : copie de l'état actuel d'abord) |
| `memoryFolder.ts`, `testData.ts` | Pour les tests seulement (données inventées) |
