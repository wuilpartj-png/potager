# data

Base du navigateur, fichier du dossier Drive et copies de sécurité (lot 1).

| Fichier | Rôle |
| --- | --- |
| `index.ts` | Ce que les écrans utilisent : `dataStore`, `folderSync`, démarrage, choix du dossier, préférences, export, restauration |
| `schema.ts` | Liste des tables écrites dans `potager.json`, type `Snapshot` |
| `db.ts` | Base Dexie, schéma v2 (11 tables de données + `local`, propre au navigateur) |
| `store.ts` | `DataStore` : seul accès aux données ; chaque modification passe par `commit()` ; ajoute le catalogue de départ s'il n'y a aucune famille |
| `fileFormat.ts` | Format versionné de `potager.json`, contrôles à l'import, migrations |
| `folder.ts` | Dossier « Potager » via l'API File System Access (Chrome, Edge) |
| `sync.ts` | `FolderSync` : écriture 3 s après une modification, la version la plus récente gagne |
| `backups.ts` | Copie hebdomadaire et copies de sécurité dans `sauvegardes/` |
| `restore.ts` | Export et restauration (R14 : copie de l'état actuel d'abord) |
| `memoryFolder.ts`, `testData.ts` | Pour les tests seulement (données inventées) |
