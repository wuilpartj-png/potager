# Cahier des charges – Appli de gestion du potager (V1)

> Copie Markdown du [cahier des charges en ligne](https://claude.ai/artifact/BKzti3hmBr99wknPgzpf2q), faite le 30 novembre 2026 (lot 0). En cas d'écart, le document en ligne fait foi. Les deux schémas ont été redessinés en Mermaid pour s'afficher sur GitHub.

27 novembre 2026 · Julien

## Objet et contexte

L'appli permet à un ami de Julien de suivre son potager sur plusieurs années : semis, repiquages, plan du terrain, rotations et récoltes. Elle tourne sur son PC, sans serveur, et range ses données dans son Google Drive.

Le besoin de départ tient en quatre points :

1. noter les dates de semis des plants ;
2. noter les dates de repiquage ;
3. avoir un plan du potager avec un historique, pour gérer les rotations ;
4. tenir un tableau des récoltes.

Le projet est parti d'un brainstorm avec ChatGPT. Le périmètre a été resserré sur ces quatre besoins, puis validé étape par étape le 27 novembre 2026. Une maquette cliquable accompagne ce document : [Maquette – Appli potager](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4).

## Décisions de cadrage

L'appli sert une seule personne, sur un PC, avec des données privées dans son Google Drive.

| Sujet | Décision |
| --- | --- |
| Utilisateur | L'ami seul, sans compte ni mot de passe |
| Appareil | Son PC, surtout le soir, avec Chrome ou Edge |
| Données | Un dossier « Potager » dans son Google Drive, synchronisé par Google Drive pour ordinateur (à installer), une copie dans le navigateur et une copie datée chaque semaine |
| Historique | Départ à zéro, sans import d'années passées |
| Organisation du potager | Quatre potagers fixes, découpés en planches qui ne bougent pas |
| Plan | Terrain, maison, arbres, décor et potagers dessinés à l'échelle sur une capture satellite, rendu « paysagiste » vu du dessus |
| Base de code | Le moteur de plan de l'appli « Plan du verger » est repris et extrait en brique indépendante |
| Hébergement | GitHub Pages : le code est public, les données restent privées |
| Développement | Dans Claude, avec le code envoyé sur GitHub à la fin de chaque lot |
| Téléphone | Plus tard (V2), par une connexion directe à Google Drive |
| Style | C · Potager illustré |

## Périmètre de la V1

La V1 couvre huit écrans, l'aménagement du terrain et un assistant de démarrage. Tout le reste attend la V2.

| Module | Ce qu'il fait |
| --- | --- |
| Accueil | Plants à repiquer, plants prêts à planter, cultures en place, dernières récoltes, état de la sauvegarde |
| Plan, mode Aménager | Fond satellite calé à l'échelle, contour, décor, potagers découpés en planches, impression PDF |
| Plan, mode Cultiver | Placer une culture sur une planche avec l'alerte de rotation, consulter l'historique d'une planche |
| Semis | Lots semés en godets, en plaque ou en serre, repiquage, pertes, mise en place |
| Récoltes | Saisie rapide, tableau filtrable, bilan de la saison, export Excel |
| Rotations | Tableau des planches par saison, familles à éviter l'an prochain |
| Frise | Chaque culture sur une ligne de temps : pépinière, en place, récoltes |
| Catalogue | Familles (avec délai et source), espèces, variétés, fiche de chaque plante |
| Réglages | Dossier Drive, copies de sécurité, restauration, ouverture d'une saison, préférences |
| Assistant de démarrage | Premier lancement guidé en six étapes, du dossier Drive jusqu'aux planches |

Reporté à la V2 ou plus tard :

- suggestions de cultures pour chaque planche ;
- associations de plantes, seulement sourcées et avec leur niveau de preuve ;
- périodes de semis, rappels et tâches automatiques ;
- stock de graines ;
- journal photo ;
- rendement au m² et comparaison entre années ;
- météo et alertes ;
- assistant IA ;
- version téléphone, avec connexion directe à Google Drive ;
- vue du jardin en perspective ou en 3D.

## Modèle de données

Tout part de la mise en place : une variété installée dans une planche, pour une ou plusieurs saisons. Les semis la nourrissent, les récoltes s'y rattachent, les rotations s'en déduisent.

```mermaid
flowchart LR
  famille["Famille<br/>délai de retour"] --> espece["Espèce<br/>type, exigence, vivace"]
  espece --> variete["Variété<br/>Cœur de bœuf, Nantaise"]
  variete --> lot["Lot de semis<br/>repiquage et pertes"]
  potager["Potager<br/>zone de forme libre"] --> planche["Planche<br/>unité de rotation"]
  planche --> mep["<b>Mise en place</b><br/>planche × saison"]
  variete --> mep
  lot --> mep
  mep --> recolte["Récolte<br/>quantité et unité"]
```

Les flèches vont du général au précis : une famille regroupe des espèces, une planche accueille des mises en place, une mise en place donne des récoltes.

| Objet | Rôle | Champs principaux |
| --- | --- | --- |
| Terrain | Le fond du plan, unique | contour, fond de plan, échelle, orientation du nord |
| Décor | Maison, arbres, haies, abri, serre, cuve, compost, allées, textes | type, forme, position, rotation, nom |
| Potager | Zone de forme libre qui regroupe des planches | nom, contour |
| Planche | Rectangle fixe, unité de rotation | code (A1, A2…), longueur, largeur, rotation, archivée, planches qu'elle remplace |
| Famille | Groupe botanique qui porte la règle de rotation | nom usuel, nom botanique actuel, délai de retour en années, source du délai |
| Espèce | Tomate, carotte… | nom, nom latin, famille, type (feuille, racine, fruit, fleur, légumineuse), exigence (faible, moyenne, forte), vivace, icône |
| Variété | Cœur de bœuf, Nantaise… | nom, espèce, notes |
| Lot de semis | Semis en godets, en plaque ou en serre | variété, date, lieu, graines semées, date de repiquage, plants repiqués, pertes, notes |
| Mise en place | Une variété sur une planche | variété, planche, origine (lot, semis direct, plants achetés), date de début, date de fin, part de planche (entière, 1/2, 1/3, 1/4), nombre de plants |
| Récolte | Une cueillette | mise en place, date, quantité, unité (kg, g, pièces, bottes), note |

Chaque objet porte un identifiant unique et une date de modification. Ces deux champs préparent la synchronisation entre PC et téléphone de la V2.

## Règles métier

La rotation se juge par famille botanique et par planche ; l'appli prévient, elle n'interdit jamais.

Règles de rotation :

1. **R1** : les familles présentes sur une planche pour une saison sont celles de toutes ses mises en place de la saison.
2. **R2** : quand on place une culture, l'appli regarde les saisons passées de la planche. Si la même famille y est revenue avant la fin de son délai, elle affiche une alerte détaillée (famille, année, délai, année de retour possible).
3. **R3** : l'alerte prévient sans bloquer. Une plantation faite malgré l'alerte reste marquée (hachurée) dans l'historique.
4. **R4** : une culture vivace (fraisiers, rhubarbe, asperges, aromatiques vivaces) occupe sa planche plusieurs saisons et reste hors rotation.
5. **R5** : une planche ne bouge pas. Si on la redessine vraiment, l'ancienne est archivée avec son historique, et la nouvelle reprend l'historique des planches qu'elle recouvre.
6. **R6** : le délai de retour est fixé par famille, rempli au départ à partir de sources citées, et modifiable. Les engrais verts sont des cultures ordinaires (la moutarde compte comme une Brassicacée).
7. **R7** : une saison est une année civile. Une culture à cheval sur deux saisons (ail planté en octobre, poireaux d'hiver, mâche) compte dans les deux.

Règles ajoutées pendant la maquette :

1. **R8** : une planche peut porter plusieurs cultures dans la même saison, à la suite ou côte à côte. La part occupée se note simplement : entière, 1/2, 1/3 ou 1/4.
2. **R9** : le nombre de plants est suivi d'un bout à l'autre : graines semées, plants repiqués, pertes, plants placés. Placer plus de plants qu'il n'en reste dans un lot donne un avertissement, sans bloquer (décision du 2 décembre 2026, voir le journal ; la première version disait « on ne peut pas »).
3. **R10** : les semis directs et les plants achetés se créent depuis le plan, sur la planche. Ils ne passent pas par l'écran Semis.
4. **R11** : la saisie d'une récolte ne propose que les cultures en place à la date choisie.
5. **R12** : l'unité de récolte se souvient de la dernière utilisée pour chaque espèce. Les kilos et les pièces sont totalisés à part, sans conversion.
6. **R13** : redécouper un potager archive ses planches avec leur historique (cas particulier de R5).
7. **R14** : restaurer une copie de sécurité commence toujours par une copie de l'état actuel.
8. **R15** : ouvrir une nouvelle saison reconduit les vivaces et les cultures encore en place. La saison précédente reste consultable.
9. **R16** : le repère de fin des gelées (mi-mai par défaut) est réglable et affiché comme indicatif.
10. **R17** : sans Google Drive, l'appli fonctionne quand même, mais avertit que les données ne sont que dans le navigateur.

## Délais de rotation par famille

Le délai par défaut est une valeur médiane des sources, pour éviter que les alertes sonnent sans arrêt dans un petit potager. Il reste modifiable dans le catalogue.

| Famille (nom usuel) | Nom botanique actuel | Exemples | Ce que disent les sources | Délai par défaut |
| --- | --- | --- | --- | --- |
| Solanacées | Solanacées | tomate, pomme de terre, poivron, aubergine | 3 à 4 ans, 4 pour la tomate | 4 ans |
| Brassicacées | Brassicacées | choux, radis, navet | 2 à 4 ans selon le légume ; 6 ans selon Bruxelles Environnement (hernie du chou) | 4 ans, 6 si hernie constatée |
| Fabacées | Fabacées | pois, haricot, fève | 2 à 4 ans ; 6 ans selon Bruxelles Environnement | 4 ans |
| Alliacées | Amaryllidacées | ail, oignon, poireau, échalote | 3 à 6 ans | 4 ans |
| Apiacées | Apiacées | carotte, céleri, panais, fenouil | 3 à 4 ans, plus long en cas de nématodes | 4 ans |
| Cucurbitacées | Cucurbitacées | courgette, courge, concombre | 2 à 4 ans | 3 ans |
| Chénopodiacées | Amaranthacées | betterave, blette, épinard | 3 à 4 ans | 3 ans |
| Astéracées | Astéracées | laitue, chicorée | 2 à 3 ans | 2 ans |
| Valérianacées | Caprifoliacées | mâche | 2 à 3 ans | 2 ans |
| Poacées | Poacées | maïs | 4 ans | 4 ans |
| Rosacées | Rosacées | fraisier | vivace, à garder hors rotation | hors rotation |

Sources : [Bruxelles Environnement](https://document.environnement.brussels/opac_css/elecfile/IF%20Potager%2002%20Rotation%20cultures%20FR) (4 ans en règle générale, 6 ans pour les Brassicacées et les légumineuses), [écoconso](https://www.ecoconso.be/fr/node/4247/printable/pdf) (3 à 6 ans, 4 ans suffisent en général, vivaces hors rotation), [Le potager permacole](https://lepotagerpermacole.fr/revue/2224) (délai par légume).

## Écrans et parcours

La maquette fait référence pour la disposition et les textes de chaque écran. Les données qu'on y voit sont des exemples inventés.

| Écran | Ce qu'on y voit | Maquette |
| --- | --- | --- |
| Accueil | Compteurs, « À faire bientôt » avec actions, aperçu du potager, dernières récoltes, état de la sauvegarde | [Accueil](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Accueil) |
| Plan, Cultiver | Planches colorées selon la rotation pendant un placement, fiche et historique de la planche | [Plan](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-StyleC) |
| Aménager : terrain | Fond satellite, ligne de référence, contour coté, longueurs mesurées, surface | [Terrain](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Terrain) |
| Aménager : potagers et décor | Bibliothèque d'objets à glisser, potager sélectionné, découpage automatique en planches | [Potagers et décor](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Amenager) |
| Semis | Lots avec leur progression et leur état, fiche du lot, mise en place | [Semis](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Semis) |
| Récoltes | Saisie rapide, tableau filtrable, bilan en barres, export Excel | [Récoltes](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Recoltes) |
| Rotations | Planches par saison en couleurs de famille, familles à éviter l'an prochain | [Rotations](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Rotations) |
| Frise | Pépinière, période en place et récoltes sur l'année, repère des gelées | [Frise](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Frise) |
| Catalogue | Espèces filtrables par famille, type et exigence | [Catalogue](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Catalogue) |
| Fiche plante | Délai et sources, variétés, historique dans le jardin, ce qui viendra en V2 | [Fiche tomate](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-FichePlante) |
| Réglages | Dossier Drive, copies et restauration, ouverture de saison, préférences | [Réglages](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Reglages) |
| Assistant de démarrage | Six étapes guidées, ici le choix du dossier Drive | [Assistant](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4#artboard-Assistant) |

Les parcours principaux :

1. **Premier lancement (une fois)** : choisir le dossier « Potager » sur Drive, importer la capture, caler l'échelle avec une mesure connue, dessiner le contour et le décor, puis les potagers et leurs planches.
2. **Plants semés en godets** : créer le semis, le repiquer, puis « Mettre en place » ouvre le plan en mode placement ; on clique une ou plusieurs planches et on répartit les plants.
3. **Semis direct ou plants achetés** : sur le plan, cliquer la planche, ajouter une culture et choisir son origine.
4. **Récolte** : depuis l'écran Récoltes (saisie rapide, Entrée pour la ligne suivante) ou depuis la planche.
5. **Nouvelle saison** : « Ouvrir la saison » dans les réglages reconduit les vivaces et les cultures d'hiver.

## Architecture technique

Une appli web statique et installable, qui tourne entièrement dans Chrome ou Edge sur le PC, sans serveur. Ses données vivent dans un dossier Google Drive synchronisé, avec une copie dans le navigateur.

Chaque couche n'utilise que celles qui sont en dessous d'elle : les écrans ne touchent jamais directement la base, et le moteur de plan ne connaît rien du potager, ce qui permet de le réutiliser dans le verger.

```mermaid
flowchart TB
  ecrans["Écrans<br/>Accueil, plan, semis, récoltes, rotations, frise, catalogue, réglages"]
  ecrans --> domaine["Domaine<br/>règles R1 à R17, testées"]
  ecrans --> moteur["Moteur de plan<br/>repris du Plan du verger"]
  ecrans --> ui["Interface commune<br/>composants et DESIGN.md"]
  domaine --> donnees["Données<br/>Dexie, format versionné"]
  donnees --> navigateur["Navigateur du PC<br/>copie immédiate (IndexedDB)"]
  donnees --> dossier["<b>Dossier « Potager »</b><br/>fichier de référence + copies"]
  dossier --> drive["Google Drive (cloud)<br/>synchronisé depuis le PC"]
```

Une modification passe d'abord dans le navigateur, puis dans le fichier du dossier « Potager », que Google Drive pour ordinateur synchronise.

### Outils

Tous sont gratuits et sous licence libre.

| Rôle | Outil | Licence |
| --- | --- | --- |
| Langage | TypeScript | Apache 2.0 |
| Interface | React | MIT |
| Construction | Vite | MIT |
| Base locale | Dexie (sur IndexedDB) | Apache 2.0 |
| Appli installable et hors ligne | vite-plugin-pwa | MIT |
| Export PDF du plan | jsPDF et svg2pdf.js, intégrés au projet | MIT |
| Import d'un PDF en fond de plan | pdf.js | Apache 2.0 |
| Export Excel | ExcelJS | MIT |
| Tests des règles | Vitest | MIT |
| Style | CSS avec variables issues du DESIGN.md | sans dépendance |

### Stockage et sauvegarde

1. Au premier lancement, l'utilisateur choisit le dossier « Potager » de son Google Drive (API File System Access de Chrome et Edge). Le navigateur peut retenir l'autorisation.
2. Le dossier contient `potager.json` (toutes les données), `fond-de-plan.jpg` (la capture) et un sous-dossier `sauvegardes` (une copie datée par semaine).
3. Chaque modification est écrite tout de suite dans le navigateur (Dexie), puis dans le fichier quelques secondes plus tard. Google Drive pour ordinateur synchronise le dossier.
4. Au démarrage, la version la plus récente gagne : le fichier s'il est plus récent que la copie du navigateur, sinon le fichier est mis à jour.
5. Le format du fichier est versionné, avec des migrations, pour que la V2 lise les données de la V1. La V2 ajoutera une connexion directe à Drive pour le téléphone, sur le même fichier.

### Arborescence du projet

```
potager/
├─ docs/          cahier des charges, DESIGN.md, journal des décisions
├─ src/
│  ├─ app/        démarrage, navigation, mise en page
│  ├─ domain/     objets et règles métier + tests
│  ├─ data/       base Dexie, schéma, migrations, fichier Drive, copies
│  ├─ plan-engine/ moteur repris du verger : géométrie, vue, calage, export PDF
│  ├─ features/   home, plan, sowing, harvests, rotations, timeline, crops, settings, onboarding
│  ├─ ui/         composants communs et variables CSS
│  └─ assets/     symboles vus du dessus, icônes des légumes
├─ public/        icônes et manifeste de l'appli installable
└─ package.json
```

Le code et les noms de dossiers sont en anglais ; l'interface et les documents sont en français.

### Hébergement et livraison

- L'appli est publiée sur GitHub Pages depuis un dépôt public. L'ami l'installe une fois depuis son navigateur ; les mises à jour arrivent toutes seules.
- Le dépôt ne contient aucune donnée personnelle : ni adresse, ni plan, ni capture, y compris dans les données d'exemple.
- Le développement se fait dans Claude ; le code est envoyé sur GitHub à la fin de chaque lot.

### Sécurité

- Pas de serveur ni de compte : la surface d'attaque se limite au navigateur et au fichier.
- Tout fichier importé (sauvegarde, fond de plan) est vérifié avant d'être ouvert : format, version, taille.
- Aucun texte saisi n'est affiché comme du code HTML (React l'échappe par défaut).
- Aucune bibliothèque n'est chargée depuis Internet au moment de l'exécution : tout est intégré au projet.

## Identité visuelle

Le style retenu est « C · Potager illustré » : un plan vu du dessus avec pelouse, arbres, toits et planches en terre, des textes familiers au tutoiement. Le DESIGN.md du projet sera tiré de la maquette et remplacera cette section pour le développement.

| Rôle | Couleur |
| --- | --- |
| Menu, titres | Vert sapin #2F5D3A |
| Fond de page | Crème #FFFDF7 |
| Surfaces secondaires | Vert pâle #EEF3E6 |
| Action principale, alerte de rotation | Orange potiron #E8742A |
| Rotation respectée | Vert feuille #2E9C46 |
| Planches (terre) | Brun #8A6446 |
| Zones de potager | Beige #E7D9C4 |
| Pelouse | Vert tendre #CFE3A8 |
| Élément actif du menu | Paille #F4E7B8 |
| Repère des gelées | Bleu glace #CFE3F4 |

Principes :

- Police Nunito, en trois graisses (400, 600, 800).
- Une couleur par famille botanique, reprise partout : catalogue, rotations, frise.
- Un état ne repose jamais sur la couleur seule : la rotation non respectée est aussi hachurée, pour rester lisible si l'on distingue mal le rouge du vert.
- Boutons et zones cliquables d'au moins 44 px de haut.
- Symboles et icônes dessinés, jamais d'emoji.
- Une seule action principale (orange) par écran.

## Découpage en lots

Le développement avance en huit lots, dans l'ordre. Chaque lot se termine par une version de test publiée et le code envoyé sur GitHub ; le suivant ne commence qu'après ta validation.

| Lot | Contenu | Critère de fin |
| --- | --- | --- |
| 0 · Socle | Projet Vite, React et TypeScript, variables de style, navigation, dépôt GitHub, publication GitHub Pages | L'appli vide s'installe depuis son adresse et s'ouvre hors ligne |
| 1 · Données et sauvegarde | Base Dexie, schéma v1, dossier Drive, copie hebdomadaire, export et restauration | Sur un vrai PC, une modification arrive dans le fichier du dossier Drive, et une restauration rend l'état d'avant |
| 2 · Catalogue | Familles et délais sourcés, espèces courantes, variétés, fiche plante | Toutes les familles du tableau des délais et les espèces du potager de l'ami sont présentes |
| 3 · Plan, Aménager | Moteur du verger extrait, fond et échelle, contour, décor, potagers, découpage en planches, export PDF | Le terrain de l'ami est dessiné à l'échelle sur sa capture, avec ses quatre potagers |
| 4 · Cultiver et rotations | Lots de semis, mises en place, règles R1 à R10, écran Rotations | Placer une tomate sur une planche qui a porté une Solanacée il y a moins de 4 ans déclenche l'alerte |
| 5 · Récoltes | Saisie rapide, tableau, bilan, export Excel | Une saison de test s'exporte en fichier Excel lisible |
| 6 · Accueil, frise, réglages, assistant | Tableau de bord, frise, réglages, ouverture de saison, assistant de démarrage | Un premier lancement sur un PC neuf mène jusqu'au plan sans aide |
| 7 · Recette et livraison | Tests automatiques des règles, essai sur le PC de l'ami, guide d'une page | L'ami encode une semaine réelle sans blocage |

## Points à vérifier et risques

Deux points se vérifient dès les lots 0 et 1, car tout le reste en dépend.

| Point | Risque | Réponse prévue |
| --- | --- | --- |
| Écriture dans le dossier Drive depuis Chrome ou Edge | Le lecteur créé par Google Drive pour ordinateur pourrait mal accepter l'écriture directe | Test réel au lot 1 ; repli sur le mode « miroir » de Drive, ou sur l'export manuel |
| Accès de Claude à GitHub | Aucun dépôt n'est visible pour l'instant | Créer le dépôt « potager » au lot 0 et autoriser l'accès |
| Versions de test dans Claude | L'enregistrement direct dans un fichier ne marche pas dans une page intégrée | Tester cette fonction sur l'adresse GitHub Pages |
| Espace de travail de Claude | Il ne dure que le temps d'une conversation | Code envoyé sur GitHub à la fin de chaque lot |
| Code public | Une donnée personnelle pourrait finir dans le dépôt | Aucune adresse, aucun plan, aucune capture dans le code ni dans les exemples |
| Échelle du plan | La capture Google Maps n'a pas de barre d'échelle | Une mesure connue prise sur le terrain suffit pour caler le plan |
| Délais de rotation | Les sources divergent (de 2 à 6 ans pour les Brassicacées) | Valeurs médianes par défaut, sources affichées, délais modifiables |
| Associations de plantes | La plupart des tableaux courants n'ont pas de base scientifique | Reportées en V2, et seulement avec sources et niveau de preuve |

## Sources

Pages lues :

- [Bruxelles Environnement, fiche « Rotation des cultures »](https://document.environnement.brussels/opac_css/elecfile/IF%20Potager%2002%20Rotation%20cultures%20FR)
- [écoconso, « Comment pratiquer la rotation des cultures au potager ? »](https://www.ecoconso.be/fr/node/4247/printable/pdf)
- [Le potager permacole, livret « Les repères de culture par légume »](https://lepotagerpermacole.fr/revue/2224)
- [University of Minnesota Extension, « Companion planting in home gardens »](https://extension.umn.edu/planting-and-growing-guides/companion-planting-home-gardens)
- [Qrop, logiciel libre de planification maraîchère (GitHub)](https://github.com/andreh11/qrop)

Autres références, vues en résultat de recherche :

- [Washington State University Extension, « Gardening with Companion Plants »](https://pubs.extension.wsu.edu/?p=11537)
- [GrowVeg, Garden Planner et alertes de rotation](https://www.growveg.co.uk/guides/its-here-our-new-and-improved-garden-planner/)
- [OpenJardin, logiciel libre de gestion de jardin](https://sourceforge.net/projects/openjardin)
- [GitHub Docs, disponibilité de GitHub Pages selon l'offre](https://docs.github.com/en/organizations/managing-organization-settings/managing-the-publication-of-github-pages-sites-for-your-organization)
- [GitHub Docs, publication privée réservée à GitHub Enterprise Cloud](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)
- [Chrome for Developers, API File System Access](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)
- [web.dev, « How to save a file »](https://web.dev/articles/files/save-a-file)
- [goodfood.brussels, gelées possibles jusqu'à la mi-mai](https://goodfood.brussels/sites/default/files/inline-files/Article%20GP%20Qui%20a%20peur%20du%20grand%20m%C3%A9chant%20gel%20.pdf)
