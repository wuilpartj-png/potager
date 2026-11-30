# Mon potager

Appli de gestion de potager : semis, repiquages, plan du terrain avec historique pour les rotations, récoltes.

Appli web statique et installable (PWA), sans serveur, pour Chrome et Edge sur PC. Les données restent chez l'utilisateur : rien n'est stocké dans ce dépôt.

## Développement

Il faut Node.js 22.12 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement
npm run check      # contrôle TypeScript + tests
npm run build      # version publiable dans dist/
npm run preview    # sert dist/ en local
```

## Organisation

| Dossier | Contenu |
| --- | --- |
| `docs/` | cahier des charges, DESIGN.md, journal des décisions |
| `src/app/` | démarrage, navigation, mise en page |
| `src/domain/` | objets et règles métier |
| `src/data/` | base locale, fichier du dossier Drive, copies |
| `src/plan-engine/` | moteur de plan (indépendant du potager) |
| `src/features/` | un dossier par écran |
| `src/ui/` | composants communs et variables CSS |
| `src/assets/` | symboles et icônes |
| `public/` | icônes de l'appli installable |

Le code et les noms de dossiers sont en anglais ; l'interface et les documents sont en français.

## Règle du dépôt

Le dépôt est public. Il ne contient aucune donnée personnelle : ni adresse, ni plan de terrain, ni capture de carte, ni nom, y compris dans les exemples.
