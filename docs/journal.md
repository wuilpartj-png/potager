# Journal des décisions

Une entrée par décision, avec sa raison. Le cahier des charges et le DESIGN.md restent les références ; ce journal note ce qui a été tranché en cours de route.

## Lot 0 · Socle (30 novembre 2026)

### Outils et versions

1. **Versions figées** (sans `^`) : React 19.3.1, React Router 8.5.3, Vite 8.4.0, TypeScript 7.0.2, vite-plugin-pwa 2.0.0, Vitest 5.1.2, @fontsource/nunito 5.3.0. Raison : un build identique d'un lot à l'autre ; les mises à jour se font volontairement, notées ici.
2. **TypeScript 7** (nouveau compilateur natif) sert au contrôle des types (`npm run typecheck`). Vite transforme le code sans passer par lui.
3. **Node 22** minimum (exigé par Vite 8), aussi utilisé par la publication automatique.

### Navigation et écrans

4. **React Router en mode « hash »** : les adresses sont du type `…/potager/#/semis`. Raison : GitHub Pages ne sait pas renvoyer `index.html` pour une adresse inconnue ; avec le `#`, le rechargement d'une page et le hors ligne marchent sans réglage serveur.
5. **Adresses en français, sans accents** : `#/`, `#/plan`, `#/semis`, `#/recoltes`, `#/rotations`, `#/frise`, `#/catalogue`, `#/reglages`. Les dossiers de code restent en anglais (`features/sowing`, `features/harvests`…).
6. **Menu avec icônes au trait** : la maquette n'en a pas, le DESIGN.md en demande ; le DESIGN.md gagne. Icônes dessinées pour l'appli (grille 20 px, trait 1,8), sans bibliothèque.
7. **Nom de l'appli dans le menu** en 21 px graisse 800, comme la maquette (aucun token du DESIGN.md ne couvre ce cas).
8. **Bas du menu** : « Version x.y.z » en attendant l'état de la sauvegarde Drive (lot 1). Sert aussi à vérifier qu'une mise à jour est bien arrivée.
9. **Écrans vides** : titre de la maquette (Au potager, Mon jardin, Semis, Récoltes, Rotations, Frise de la saison, Catalogue des plantes, Réglages) et une phrase qui dit à quel lot l'écran arrive.
10. **Accessibilité** : lien « Aller au contenu », focus placé sur le titre après un changement d'écran, titre de l'onglet par écran, contour de focus visible.

### Style

11. **Tokens** : `src/ui/tokens.css` traduit le DESIGN.md en variables CSS (`--color-*`, `--font-*`, `--radius-*`, `--space-*`, `--motion-*`). On modifie d'abord le DESIGN.md, puis ce fichier. Typographie en raccourci : `font: var(--font-h1)`.
12. **Police Nunito intégrée** au build (paquet @fontsource, licence OFL), alphabet latin, graisses 400, 600 et 800. Aucun appel à Google Fonts.
13. **Contrastes vérifiés par un test** (`src/ui/contrast.test.ts`) : 27 couples texte/fond, tous au-dessus de 4,5:1. Tout nouveau couple texte/fond doit y être ajouté.

### Appli installable

14. **vite-plugin-pwa, mode generateSW** : le service worker met en cache le HTML, le JS, le CSS, la police et les icônes (13 fichiers, environ 410 Ko).
15. **`clientsClaim` et `skipWaiting` ajoutés explicitement** : la version 2 du plugin ne les active plus par défaut. Sans eux, la première visite n'était pas prise en charge par le service worker et l'appli ne s'ouvrait pas hors ligne. Vérifié dans Chrome sans interface : rechargement hors ligne réussi, police comprise.
16. **Mise à jour automatique** (`autoUpdate`) : une nouvelle version s'installe et la page se recharge seule. **À revoir au lot 1** : un rechargement pendant une saisie ferait perdre ce qui n'est pas encore enregistré. Piste : passer en mode « prompt » avec un bandeau « Nouvelle version prête » et un bouton, ou ne recharger que s'il n'y a pas de saisie en cours.
17. **Icône de l'appli** : une pousse sur fond vert sapin, dessin original. Les PNG ont été produits une fois, à refaire si l'icône change :
    ```bash
    rsvg-convert -w 192 -h 192 public/favicon.svg -o public/icons/icon-192.png
    rsvg-convert -w 512 -h 512 public/favicon.svg -o public/icons/icon-512.png
    rsvg-convert -w 512 -h 512 public/icons/icon-maskable.svg -o public/icons/icon-maskable-512.png
    ```

### Dépôt et publication

18. **Publication par GitHub Actions** (`.github/workflows/deploy.yml`) à chaque envoi sur `main` : installation, contrôle TypeScript, tests, build, puis mise en ligne. Réglage GitHub requis : Settings › Pages › Source = GitHub Actions. Le dépôt avait été créé en privé ; il est passé en public le 30 novembre 2026, car GitHub Pages gratuit exige un dépôt public (et c'était la décision du cahier des charges).
19. **Auteur des commits** : `wuilpartj-png` avec l'adresse « noreply » de GitHub, pour qu'aucune adresse e-mail personnelle n'apparaisse dans l'historique public.
20. **Garde-fou données** : le `.gitignore` bloque `potager.json`, `fond-de-plan.*` et `sauvegardes/`.
21. **docs/cahier-des-charges.md** : copie convertie du document en ligne ; les deux schémas sont redessinés en Mermaid. Le prénom du développeur y reste (ce n'est pas le nom de l'ami).
22. **Suite du développement dans Claude Code** (décidé le 1er décembre 2026), et non plus dans le chat. `CLAUDE.md` à la racine donne les règles de travail ; un pack de reprise (maquette, captures, rapport, feuille de route) a été remis à Julien.

## Lot 1 · Données et sauvegarde (décembre 2026)

### Mise à jour de l'appli (étape 1.1)

23. **Mode « prompt »** (remplace la décision 16) : une nouvelle version s'installe en arrière-plan, puis attend. Un bandeau bleu « Une nouvelle version de l'appli est prête » propose « Mettre à jour » ; sans clic, elle démarre au prochain lancement. Raison : aucun rechargement au milieu d'une saisie.
24. **`clientsClaim` gardé, `skipWaiting` retiré** : `clientsClaim` suffit pour que la première visite soit prise en charge par le service worker (hors ligne dès la première ouverture). `skipWaiting` aurait activé chaque nouvelle version sans attendre le clic. Vérifié dans le navigateur intégré de Claude Code (build local) : première visite contrôlée, bandeau affiché quand une version arrive, rechargement après le clic, réouverture hors ligne réussie.
25. **Recherche d'une nouvelle version toutes les heures** quand l'appli reste ouverte, en plus de chaque ouverture.
26. **Composants communs** dans `src/ui/components.css` : boutons (`button`, `button--primary`, `button--accent`), bandeaux (`banner--info`, `--warn`, `--ok`, `--alert`), cartes. Uniquement des tokens.

### Base et format du fichier (étape 1.2)

27. **Dexie 4.4.7** (Apache 2.0) pour la base du navigateur (IndexedDB). **fake-indexeddb 6.2.8** (Apache 2.0), seulement pour les tests : il simule IndexedDB dans Node.
28. **Schéma v1, 11 tables** : les 10 objets du cahier des charges, plus `settings` pour les préférences. Chaque objet a un `id` (UUID) et un `updatedAt` (millisecondes). Noms en anglais : `gardens` = potagers, `beds` = planches, `sowingBatches` = lots de semis, `plantings` = mises en place. Une table `local` garde ce qui ne concerne que ce navigateur (dossier choisi, dates d'enregistrement) ; elle n'est jamais écrite dans le fichier.
29. **Champs ajoutés au modèle** : `colorKey` sur la famille (même couleur partout), `placedDespiteAlert` sur la mise en place (R3 : elle reste hachurée), formes du décor en rectangle, cercle, polygone ou ligne épaisse. Les formes pourront changer au lot 3 avec le moteur du verger, par une migration du format.
30. **Format du fichier** : `{ app, formatVersion, changedAt, appVersion, data }` (voir 32), en JSON indenté pour rester lisible. Version 1. Un fichier plus ancien est migré étape par étape ; un fichier plus récent est refusé avec « Mets l'appli à jour ». Contrôles à l'import : taille (20 Mo au plus), format, version, et un `id` unique et une date pour chaque objet.
31. **Un seul accès aux données** : `DataStore` (`src/data/store.ts`). Chaque modification passe par `commit()` : une transaction, puis la date du dernier changement est notée et l'enregistrement dans le dossier est prévenu.

### Dossier Drive et écriture du fichier (étape 1.3)

32. **`changedAt` plutôt que `savedAt`** dans le fichier : c'est la date de la dernière modification contenue dans le fichier, pas celle de l'écriture. C'est elle qu'on compare au démarrage : réécrire le fichier sans rien modifier ne le rend pas « plus récent ».
33. **Écriture 3 secondes après la dernière modification**, une seule fois pour plusieurs modifications rapprochées. Écriture immédiate quand on quitte ou cache l'appli, ou avec « Enregistrer maintenant ». En cas d'échec : le message du DESIGN.md et un nouvel essai toutes les 30 secondes.
34. **La version la plus récente gagne** à chaque connexion au dossier (démarrage, choix du dossier, accès rendu), et rien n'est perdu. Avant de remplacer le fichier, l'appli le copie dans `sauvegardes/` (`…-avant-remplacement.json`). Avant de remplacer des modifications du navigateur pas encore enregistrées, elle les copie aussi (`…-navigateur.json`). Un `potager.json` illisible est mis de côté (`…-illisible.json`). L'appli n'écrit jamais dans le dossier avant d'avoir relu son fichier.
35. **Le dossier choisi est retenu** par le navigateur (sa référence est gardée dans IndexedDB). Si le navigateur redemande l'autorisation, le bouton « Autoriser l'accès » la rend en un clic. L'appli demande aussi au navigateur de ne pas effacer ses données (`navigator.storage.persist`).
36. **Test sans Drive** : dans le navigateur intégré de Claude Code, un dossier privé du navigateur (OPFS) remplace le dossier Drive ; le vrai code d'écriture y crée bien `potager.json`. Le test dans Google Drive pour ordinateur reste à faire sur PC.

### Copies, export et restauration (étape 1.4)

37. **Copie hebdomadaire** au premier enregistrement de chaque semaine (du lundi au dimanche) : `sauvegardes/potager-AAAA-MM-JJ.json`. L'appli garde les 8 dernières par défaut (4, 8, 12 ou 26 au choix). Une semaine sans modification ne crée pas de copie. Les copies de sécurité (`…-avant-restauration`, `…-avant-remplacement`, `…-navigateur`, `…-illisible`) ne sont jamais effacées par l'appli.
38. **Restauration (R14)** : la copie est d'abord contrôlée (format, version, taille), puis l'état actuel est copié dans `sauvegardes/…-avant-restauration.json`. Sans dossier, cette copie est téléchargée. Si elle échoue, rien n'est remplacé. Une fenêtre demande confirmation. Les données restaurées comptent comme une modification : elles partent tout de suite dans `potager.json`.
39. **Export** : « Exporter une copie » télécharge `potager-AAAA-MM-JJ.json`, au même format que `potager.json`.
40. **Réglages des copies** (copie hebdomadaire, nombre gardé) : ce sont des préférences, enregistrées avec les données.
41. **Vérifié dans le navigateur intégré** (dossier OPFS à la place de Drive) : une modification arrive dans `potager.json` 3 s plus tard, la copie hebdomadaire est créée, et la restaurer rend l'état d'avant, avec une copie « avant une restauration ».

### État dans le menu et préférences (étape 1.5)

42. **Bas du menu** : l'état de la sauvegarde remplace la version (décision 8). Il affiche « Sauvé sur Drive à 14:02 » ou « Enregistrement en cours… ». En cas de problème, c'est un lien encadré vers les réglages, avec une icône d'alerte : « Données dans ce navigateur seulement » (R17), « Accès au dossier à autoriser » ou « Enregistrement en échec ». La version passe dans la carte « Préférences ». Sous 820 px, cet état reste affiché (le bas du menu y était masqué).
43. **Carte « Préférences » avancée du lot 6** (option 3.a validée par Julien le 1er décembre 2026) : unité proposée par défaut, et repère de fin des gelées (R16 : 15 mai par défaut, gardé sous la forme mois-jour, le même chaque année). Un lien mène au catalogue pour les délais. « Relancer l'assistant » attend le lot 6.

### Fin du lot 1 (étape 1.6)

44. **Précision de la décision 34** : la copie `…-avant-remplacement.json` n'est faite que si le fichier du dossier n'a pas été écrit par ce navigateur. Un fichier écrit ici, auquel il manque seulement les dernières modifications (appli fermée avant l'écriture), est simplement mis à jour.
45. **Version 0.2.0.** 80 tests, dont 30 sur les données (base, format, dossier, copies, restauration). Critère de fin vérifié dans le navigateur intégré avec un dossier privé du navigateur ; il reste à le vérifier sur PC avec Google Drive pour ordinateur.
46. **Critère de fin vérifié sur le PC de Julien avec Google Drive pour ordinateur** (1er décembre 2026, version 0.2.0 servie en local) : le dossier choisi dans « Mon Drive » reçoit `potager.json` et la copie de la semaine. Un changement d'unité arrive dans le fichier, puis Drive l'envoie en ligne : l'historique des versions de Drive montre les écritures successives. La restauration remet l'état d'avant et garde `…-avant-restauration.json`, qui contient bien l'unité modifiée. Les replis (mode « miroir », export manuel) ne sont pas nécessaires. **Lot 1 terminé.**

## Lot 2 · Catalogue

Plan validé par Julien le 1er décembre 2026, avec les options recommandées : notes sur l'espèce (2.a), couleur des Poacées (3.a), aucune variété de départ (4.a).

### Catalogue de départ et format 2 (étape 2.1)

47. **Catalogue de départ** (`src/domain/catalog.ts`) : les 11 familles du tableau des délais, avec le délai par défaut, le nom botanique actuel et ce que disent les sources. S'y ajoutent 35 espèces courantes. Le type et l'exigence de chaque espèce sont des repères courants, modifiables. Il n'y a aucune variété : ce sont celles du jardinier.
48. **Identifiants fixes** (`family-solanaceae`, `species-tomato`…) : chaque navigateur ajoute le même catalogue. Il peut donc être ajouté de nouveau sans doublon.
49. **Le catalogue de départ ne compte pas comme une modification.** Il est ajouté quand il n'y a aucune famille : au démarrage, et après le chargement d'un fichier ou d'une copie qui n'en a pas (lot 1). La date de dernière modification ne change pas. Un navigateur neuf ne paraît donc jamais plus récent que le `potager.json` du dossier, et ne peut pas l'écraser. Le catalogue arrive dans le fichier avec la modification suivante.
50. **Format de fichier 2** : l'espèce reçoit des notes (« Mes notes » de la fiche plante, option 2.a). Un fichier en version 1 est migré : les espèces reçoivent des notes vides. La base du navigateur passe aussi en version 2, avec la même migration. L'appli 0.2.0 refuse un fichier en version 2 et demande la mise à jour (décision 30).
51. **Couleur des Poacées** (maïs), qui manquait : teinte sable, `surface` #EFE8DC, `text` #5E4B32, `bar` #C8B08A. Elle est ajoutée au DESIGN.md puis à `tokens.css`. Le test de contraste lit désormais la liste des familles dans le catalogue de départ : une famille sans couleur fait échouer le test.

### Écran Catalogue (étape 2.2)

52. **Dossier `src/features/crops/`** : c'est le nom prévu par l'architecture de CLAUDE.md pour le catalogue. Le plan du lot disait `catalog/` par erreur. Route inchangée : `#/catalogue`. L'onglet affiché est noté dans l'adresse (`#/catalogue?vue=familles`) : le retour depuis une fiche y ramène.
53. **Couleurs de famille réutilisables** (`src/ui/families.css`) : la classe `family family--<clé>` donne `--family-surface`, `--family-text` et `--family-bar`. Les mêmes serviront au plan, aux rotations et à la frise. La pastille de famille s'écrit `family-tag`.
54. **Pictogrammes des légumes** (`src/assets/vegetables.tsx`) : ceux de la maquette, plus un dessin simple pour chaque autre espèce du catalogue, et une feuille pour une clé inconnue. Ce sont des illustrations, avec leurs propres couleurs, comme une image. Le rond derrière et toutes les couleurs de l'interface viennent des tokens.
55. **Filtres par famille en pastilles de 44 px** (la maquette en montrait de 34 px) : la règle des zones cliquables d'au moins 44 px gagne. La pastille choisie a une bordure et un texte en gras, pas seulement une couleur. Ne s'affichent que les familles qui ont des espèces.
56. **Recherche sans accents ni majuscules** (« mache » trouve « Mâche ») sur le nom, le nom latin et les variétés (« Nantaise » trouve la carotte). Tri des espèces par nom, à la française.
57. **Délai de retour modifiable dans l'onglet Familles** (R6) : liste de 1 à 8 ans, plus « Hors rotation ». Le texte des sources reste affiché à côté, et les trois sources sont en lien sous le tableau.

### Fiche plante (étape 2.3)

58. **Fiche plante à `#/catalogue/<identifiant>`** : en-tête aux couleurs de la famille, rotation (délai, familles concernées, sources, lien « Modifier le délai » vers l'onglet Familles), variétés, notes, et la carte « Prévu pour la V2 ». La carte « Dans ton jardin » et la colonne « Dernier semis » de la maquette arriveront avec les semis et les récoltes (lots 4 et 5).
59. **Variétés** : ajout et modification dans une fenêtre (`src/ui/FormDialog.tsx`, Entrée enregistre). Un nom vide ou déjà pris pour la même plante est refusé, avec un message. La suppression est confirmée. Une variété qui a des semis ou des cultures n'est jamais supprimée : elle garde son historique.
60. **« Mes notes » enregistrées sans bouton** : 0,8 s après la dernière frappe, en quittant le champ et en quittant la fiche.
61. **Modifications du catalogue dans `src/data/catalogData.ts`** : chacune passe par `commit()`, avec des tests.

### Ajouter ou modifier une espèce (étape 2.4)

62. **Une seule fenêtre pour « Ajouter une espèce » et « Modifier la fiche »** (`SpeciesDialog.tsx`) : nom, nom latin (facultatif), famille, type, exigence, vivace, pictogramme. Après un ajout, la fiche de la nouvelle plante s'ouvre. Un nom vide ou déjà pris est refusé, avec un message.
63. **« Ajouter une espèce » est l'action orange de l'écran Catalogue** (une seule par écran). « Modifier la fiche » est un bouton ordinaire, dans l'en-tête de la fiche.
64. **Choix du pictogramme** : une grille de boutons radio, chacun nommé par sa plante pour les lecteurs d'écran. Le choix est marqué par une bordure plus épaisse. Il n'y a pas de suppression d'espèce au lot 2 : rien ne la demande, et une espèce plantée doit garder son historique.

### Fin du lot 2 (étape 2.5)

65. **Version 0.3.0.** 112 tests, dont 20 sur le catalogue (catalogue de départ, recherche et filtres, modifications, migration du format) et 12 nouveaux contrôles de contraste pour les couleurs de famille. Vérifié dans le navigateur intégré : filtres, recherche, délai modifié et enregistré, fiche plante, ajout, modification et suppression de variétés, notes, ajout et modification d'espèce. Critère de fin : les 11 familles sont présentes. Il reste à vérifier les espèces du potager de l'ami : Julien doit donner leur liste.

### Espèces ajoutées d'après le calendrier de saison (version 0.3.1)

66. **Base fournie par Julien** : un calendrier des légumes de saison en Wallonie, et non la liste exacte du potager de l'ami. Les légumes de potager qui y figurent sont ajoutés au catalogue de départ. Cela fait 16 espèces : chou frisé, chou rouge, chou de Milan (« chou vert »), chou-rave, chou chinois, radis noir, cresson, mizuna, moutarde, ciboule, céleri-rave, cerfeuil, potiron, potimarron, chicon, topinambour. Le catalogue passe à 51 espèces. « Céleri » devient « Céleri branche », et « Chicorée » devient « Chicorée (frisée, scarole) ».
67. **Correspondances, sans nouvelle espèce** : salade de blé = mâche, bette = blette, chou blanc = chou pommé, scarole = chicorée, céleri vert ou blanc = céleri branche, oignon botte = oignon, petit pois = pois, carotte primeur = carotte, salade = laitue.
68. **Écartés** : champignon de Paris, pleurote et germe de soja, qui ne se cultivent pas au potager. **En attente de Julien** : asperge, pourpier d'hiver, pourpier d'été et patate douce. Leurs familles (Asparagacées, Montiacées, Portulacacées, Convolvulacées) manquent au tableau des délais : il faudrait pour chacune une couleur et un délai, et les sources citées n'en donnent pas.
69. **Le catalogue de départ se complète** : `ensureDefaults()` ajoute toute famille ou espèce de départ absente, d'après son identifiant fixe. Il ne modifie jamais ce qui existe (délai changé, fiche modifiée). Un navigateur qui avait la version 0.3.0 reçoit donc les nouvelles espèces. Le jour où une espèce pourra être supprimée, il faudra retenir les espèces de départ supprimées, sinon elles reviendraient.
70. **Un pictogramme pour chaque espèce de départ** : un test le vérifie.
71. **Réponses de Julien** (1er décembre 2026) : l'asperge, les pourpiers et la patate douce sont laissés de côté (option 1.a). Ils restent possibles avec « Ajouter une espèce ». L'ami confirme que toutes ses espèces sont dans les 51 du catalogue : le critère de fin est rempli. **Lot 2 terminé** (version 0.3.1, publiée et vérifiée).

## Lot 3 · Plan, mode Aménager

Plan validé par Julien le 1er décembre 2026, avec les options recommandées. 1.a : un potager est un rectangle qu'on peut tourner. 2.a : Julien fait lui-même le test final, avec la capture du terrain de l'ami, qui reste dans son dossier Drive.

### Moteur et écran Plan (étape 3.1)

72. **Reprise de « Plan du verger »** (une page HTML de Julien, gardée hors du dépôt) : les algorithmes sont réécrits en TypeScript et en composants React dans `src/plan-engine/`. On reprend la géométrie, la vue, les cotes et le calage du fond ; viendront ensuite l'export PDF avec cartouche et la lecture d'un PDF. Aucune donnée de ce fichier n'est copiée : adresse, nom, contour, arbres. Les lignes guides et les alertes de distance des arbres ne sont pas reprises : le cahier des charges ne les prévoit pas.
73. **Format de fichier 3** (`src/data/migrations.ts`, mêmes migrations pour le fichier et la base du navigateur) :
    - le fond de plan devient une image placée : fichier, taille, position, rotation, pixels par mètre, visibilité, ligne de référence ;
    - le décor reçoit les types de la maquette (arbre feuillu, fruitier, conifère, arbuste, terrasse, cuve) ;
    - un potager devient un rectangle : centre, largeur, longueur, rotation, lettre de ses planches, dernier découpage ;
    - une planche peut être seule, hors de tout potager.
74. **Moteur de plan** : géométrie (surface, périmètre, rectangles tournés, cotes), vue en mètres, et canevas SVG. Le canevas zoome à la molette, au pincement, avec les boutons et avec les touches + et −. Il se déplace en glissant ou avec les flèches, et affiche une grille, une échelle graphique et le nord. Le moteur ne connaît rien du potager. Règle « les coins suivent » : donner sa mesure à un côté déplace les coins suivants, et le côté de fermeture absorbe l'écart.
75. **Annuler et Rétablir** (`PlanHistory`) : avant chaque modification du plan, l'appli garde l'état des tables du plan, en mémoire et jusqu'à 50 pas. Annuler est une modification comme une autre : elle est enregistrée dans le fichier. L'historique est vidé quand les données sont remplacées (fichier plus récent, restauration).
76. **Écran Plan** : le mode (Aménager, Cultiver) et l'étape (1 Terrain, 2 Potagers, arbres et décor) sont notés dans l'adresse. « Cultiver » arrive au lot 4.

### Fond de plan et calage de l'échelle (étape 3.2)

77. **pdfjs-dist 6.5.438** (Apache 2.0, version figée) pour lire une capture en PDF. Il n'est chargé qu'à l'ouverture d'un PDF, et son fichier de travail est mis en cache pour le hors ligne. pdf.js demande Node 22.13 au minimum (au lieu de 22.12).
78. **Toute capture devient un JPEG** d'au plus 4 000 pixels de côté : image (JPG, PNG…) ou page d'un PDF. Si le PDF a plusieurs pages, l'appli demande laquelle utiliser.
79. **Stockage du fond** : fichier `fond-de-plan-AAAA-MM-JJ-HHMM.jpg` dans le dossier Potager, à côté de `potager.json` (qui n'en garde que le nom), plus une copie dans le navigateur. Chaque import porte un nouveau nom, pour qu'un navigateur ne montre jamais une ancienne image sous le même nom. Les anciennes images restent dans le dossier, pour qu'« Annuler » puisse les rappeler. Sans dossier (R17), l'image reste dans le navigateur et part dans le dossier dès qu'il est connecté. Le `.gitignore` bloque `fond-de-plan.*`.
80. **Calage** :
    - **ligne de référence** : deux clics, puis la vraie longueur ;
    - **poignées** : les déplacer recale l'échelle ;
    - **réglages** : « Changer la longueur », référence horizontale ou verticale (le fond tourne), rotation, visibilité ;
    - **déplacer le fond** : seulement si la case est cochée, pour ne pas le bouger par erreur.
81. **Défaut corrigé pendant le test** : quand le texte d'aide passait de deux lignes à une, le plan glissait sous la souris entre les deux clics de la référence. Le texte d'aide garde désormais toujours deux lignes de haut. Le plan a une hauteur fixe : le panneau peut grandir sans l'étirer.

### Contour du terrain (étape 3.3)

82. **Tracé du contour** : on clique les coins dans l'ordre. On ferme sur le premier point, avec Entrée, avec « Terminer » ou par un double-clic. Retour arrière enlève le dernier point, Échap arrête. Les coins sont placés au **10 cm** près, et non au 50 cm du verger : sur une capture, il faut suivre les limites au plus près. Redessiner remplace le contour seulement quand le nouveau est fermé, et « Annuler » reste possible.
83. **Côtés mesurés** : les coins sont nommés A, B, C… On clique une longueur bleue sur le plan, ou on la tape dans le panneau : les coins suivants suivent (décision 74). Le panneau affiche la surface et le périmètre. Un coin choisi sur le plan peut être déplacé, supprimé, ou suivi d'un nouveau coin.
84. **Direction du nord** réglable en degrés (0° : nord en haut).
85. **Défauts corrigés pendant le test** : le texte d'aide grandissait quand le bouton « Terminer » apparaissait (même effet qu'en 81 : hauteur prévue pour le bouton). Le liseré blanc des textes du plan était réglé en pixels CSS : le plan comptant en mètres, il faisait plusieurs mètres de large. Il dépend désormais du zoom.

### Décor et cotes (étape 3.4)

86. **Bibliothèque du décor** (`src/domain/decor.ts`) : les 12 objets de la maquette, en trois groupes, avec une recherche sans accents (« pommier » trouve l'arbre fruitier). On glisse un objet sur le plan, ou on le clique puis on clique sur le plan : le clic marche sans glisser. Chaque objet a une taille par défaut, modifiable.
87. **Dessin du décor selon le DESIGN.md** : ordre des calques (sol, bâtiments, arbres, eau et compost, puis textes et cotes), toit en deux pans, arbres en deux cercles. Les couleurs viennent des tokens `plan-*`. Le nom d'un objet s'affiche s'il en a un.
88. **Réglages de l'objet choisi** : nom, diamètre ou largeur et longueur, rotation, taille des lettres d'un texte, écart d'une cote. Il se déplace au 10 cm en le glissant. Suppr ou « Supprimer cet objet » l'enlève, et « Annuler » le rend.
89. **Cotes et textes** : ce sont des objets du décor, de types « dimension » et « text ». Une cote s'accroche aux coins du terrain, des objets et des potagers. On la glisse pour l'écarter, et elle peut afficher un texte à la place de sa longueur. Le format 3 s'enrichit donc de la forme « segment » et du type « dimension ». Il ne sera figé qu'à la fin du lot 3 : les versions publiées entre deux étapes sont des versions de test.
90. **Défauts corrigés pendant le test** :
    - deux modifications très rapprochées lisaient le même état « avant », et un seul « Annuler » les défaisait toutes les deux. `PlanHistory` traite désormais une opération à la fois, avec un test qui reproduit le cas ;
    - les champs Largeur et Longueur débordaient du panneau ;
    - les objets ne se sélectionnaient pas à l'étape 2.

### Potagers et découpage en planches (étape 3.5)

91. **Zone de potager** : un rectangle qu'on peut tourner (option 1.a), nommé « Potager A », « Potager B »… Il reçoit la lettre libre suivante, jamais P. La bibliothèque propose aussi la « Planche seule », hors de tout potager : ses codes sont P1, P2…
92. **Découpage** (`src/domain/beds.ts`) : sens vertical ou horizontal, nombre de planches, largeur des planches, passe-pied et bordure. Les planches et les passe-pieds sont centrés dans le potager. Le panneau annonce le résultat, par exemple « 4 planches de 1,20 × 5,00 m, codes A1 à A4 ». Si les planches ne rentrent pas, il le dit avec les mesures et ne découpe pas.
93. **R13 et R5** : redécouper archive les planches du potager. Chaque nouvelle planche reprend l'historique des anciennes qu'elle recouvre (`replacesBedIds`, avec un test de recouvrement de rectangles tournés). Retirer une planche ou supprimer un potager archive aussi les planches : rien n'est jamais effacé, et « Annuler » reste possible.
94. **Déplacer ou tourner un potager** emmène ses planches : c'est une correction du dessin, pas un vrai déplacement. Changer sa taille ne touche pas aux planches, il faut redécouper.
95. **On prend un potager par son nom**, car son intérieur est souvent couvert de planches (constaté pendant le test). Un clic sur une planche choisit la planche : son code, unique et modifiable, sa taille et sa rotation.
96. `src/domain/beds.ts` utilise la géométrie pure du moteur de plan, sans React.

### Export PDF (étape 3.6)

97. **jsPDF 4.2.1 et svg2pdf.js 2.9.0** (licence MIT, versions figées) : ils ne sont chargés qu'à l'export. Leurs parties facultatives (html2canvas, DOMPurify, canvg) ne servent pas ici : elles restent hors du cache hors ligne, soit environ 380 Ko de moins.
98. **Export** : format A4 ou A3, paysage ou portrait.
    - **Échelle** : « Ajuster à la page » (la plus grande échelle usuelle qui tient), ou une échelle de 1/50 à 1/500, avec un message si le plan déborde.
    - **Contenu** : un titre, et la capture en fond si on le souhaite.
    - **Cartouche** : titre, « Mon potager », date, légende (les potagers et leurs planches), nord, échelle, barre d'échelle et « Imprimer à 100 % ».
    - **Plan** : il est imprimé avec ses côtés mesurés.
99. **Rendu** : le plan est redessiné hors de l'écran à l'échelle du papier (1 pixel = 0,25 mm). Comme svg2pdf.js ne lit pas le CSS, les styles de l'écran sont recopiés en attributs, et les traits de taille fixe sont convertis en mètres. Les textes passent en Helvetica, normal ou gras : Nunito n'est pas dans le PDF. Au test, une graisse 800 faisait retomber svg2pdf.js sur Times : elle devient « gras ».

### Fin du lot 3 (étape 3.7)

100. **Version 0.4.0, format de fichier 3 figé.** 154 tests, dont 41 nouveaux sur le plan :
     - moteur : géométrie, vue, fond, mise en page PDF ;
     - domaine : décor, potagers et planches ;
     - données : historique, fond de plan, migration du format 2 au format 3.

     Tout a été essayé dans le navigateur intégré, avec une capture et un PDF inventés. On y a importé, calé à l'échelle, tracé le contour avec les côtés mesurés, placé le décor, les cotes et les textes, découpé et redécoupé un potager, annulé, rétabli, et exporté en PDF avec et sans fond. Le critère de fin reste à vérifier par Julien sur son PC, avec la capture du terrain de l'ami (option 2.a).
101. **Critère de fin vérifié le 2 décembre 2026** par Julien sur son PC : le terrain de l'ami est dessiné à l'échelle sur sa capture, avec ses quatre potagers. La capture reste dans le dossier Potager de son Drive, hors du dépôt. Le lot 3 est terminé (version 0.4.0).

## Lot 4 · Cultiver et rotations

102. **Plan du lot validé le 2 décembre 2026**, avec deux choix de Julien :
     - **1.a** : le lot de semis suit la maquette (lieu, contenant, « à repiquer » ou non). Cela demande le format de fichier 4, avec sa migration ;
     - **2.b** : la carte « Dans ton jardin » de la fiche plante attend le lot 5, avec les récoltes.

### Règles de rotation (étape 4.1)

103. **Calcul du retour** : une famille de délai D, présente sur une planche en année Y, peut revenir en Y + D. L'alerte (R2) donne la famille, la dernière année, le délai et l'année de retour. Seules les saisons passées comptent : deux cultures de la même famille dans la même saison ne déclenchent rien.
104. **Une culture sans date de fin est en place** : elle compte jusqu'à la saison en cours (R7). Une culture qui commence plus tard compte seulement dans sa saison de départ.
105. **Hors rotation (R4)** : une espèce vivace, ou une famille sans délai (Rosacées), n'est jamais comptée ni signalée.
106. **Historique d'une planche (R5, R13)** : celui de toutes les planches qu'elle remplace, à n'importe quelle profondeur.
107. **Couleur d'une planche pendant un placement** : « trop tôt » passe avant « déjà cultivée » (une culture y est en place ce jour-là). Une planche déjà cultivée reste cliquable : l'appli prévient, elle n'interdit pas (R3).

### Nouvelle organisation (2 décembre 2026)

108. **Échéance** : l'appli est remise à l'ami le **25 décembre 2026**. Le code est gelé le **21 décembre** : rien n'est publié du 21 au 25. À partir du 25, chaque envoi sur `main` arrive chez l'ami : on teste avant chaque envoi, et tout changement du format de fichier passe par une migration testée.
109. **Nouvel ordre des lots avant Noël** : 4 → 6a Accueil → 5a saisie des récoltes → 6b ouverture de saison → C version cadeau (1.0.0, au plus tard le 21 décembre). Si le lot 6b finit avant le 14 décembre, les lots 5b, 6c et 6d passent avant C, tant que C peut commencer au plus tard le 16. Après Noël : les retours de l'ami d'abord. Le détail est dans la feuille de route du pack de reprise (`FEUILLE-DE-ROUTE.md`, hors du dépôt).
110. **Les cinq décisions du 2 décembre** (Julien suit les recommandations) :
     1. **R9 prévient sans bloquer** : placer plus de plants qu'il n'en reste dans un lot affiche un avertissement, comme les rotations (R3). Le cahier des charges disait « on ne peut pas ».
     2. **Saison 2026 saisie de mémoire** : une mise en place accepte des dates passées, pour que les alertes servent dès 2027. L'ouverture de saison (R15) passe avant Noël.
     3. **Écrans pas finis masqués dans le menu** pour la remise.
     4. **Julien installe l'appli avec l'ami** le jour de la remise ; le guide d'une page reste, pour la suite.
     5. **Assistant de démarrage abandonné** : pour un seul utilisateur, le guide et la procédure de transfert suffisent.
111. **Méthode d'enchaînement**, demandée par Julien : « je préfère que tu enchaines pour ce projet. Mon objectif est d'avoir une application fonctionnelle. »
     - une session par lot, qui réalise le lot sans attendre d'accord ;
     - pour chaque choix, l'option recommandée est prise et notée dans ce journal ;
     - arrêt et question seulement en cas de risque de donnée personnelle dans le dépôt, d'action irréversible hors du dépôt, ou de critère de fin impossible à tenir ;
     - ce qui demande le PC de Julien (Drive réel, terrain de l'ami) est noté dans « À vérifier par Julien » et ne bloque pas le lot ;
     - à chaque étape : `npm run check` au vert, relecture avant le commit, un commit envoyé sur GitHub. En fin de lot : vérification indépendante, bilan ici, version publiée.

### Plan des étapes 4.2 à 4.7

112. **Plan refait le 2 décembre 2026** d'après le cahier des charges, la maquette (Semis, Plan en mode Cultiver, Rotations) et les choix 1.a et 2.b (entrée 102) :
     - **4.2 Format 4 et lots de semis** : un lot a un lieu (intérieur, serre, dehors), un contenant (plaque, godets, mottes) et « à repiquer » ou non. Règles des lots (R9) et fonctions de données des lots et des mises en place ;
     - **4.3 Écran Semis** : lots de la saison filtrés par état, fiche du lot (semé, repiqué, mise en place), repiquage, pertes, notes, « Nouveau semis » ;
     - **4.4 Plan en mode Cultiver** : « Ajouter une culture » depuis un lot, en semis direct ou en plants achetés (R10), à une date passée si besoin ; planches vertes ou orange hachurées pendant le placement (R2, R3), part de planche (R8), avertissement R9 ;
     - **4.5 Fiche d'une planche** : cultures en place, « Terminer la culture » (date de fin), « Ce qui a poussé ici » ;
     - **4.6 Écran Rotations** : planches par saison en couleurs de famille, cases hachurées, flèches « suite », familles à éviter l'an prochain ;
     - **4.7 Fin du lot** : version 0.5.0, documents, vérification indépendante, critère de fin prouvé par un test et dans le navigateur.

### Format 4 et lots de semis (étape 4.2)

113. **Format de fichier 4** (`src/data/migrations.ts`, même migration pour le fichier et la base du navigateur, version 4) : le lot de semis reçoit `place` (intérieur, serre, dehors), `container` (plaque, godets, mottes) et `toTransplant`. L'ancien champ `place` mélangeait les deux : godets et plaque deviennent « intérieur », la serre garde une plaque. Un ancien lot est « à repiquer ».
114. **États d'un lot** (`src/domain/sowing.ts`), d'après la maquette :
     - « À repiquer » : à repiquer, pas encore repiqué ;
     - « Prêt à planter » : repiqué, il reste des plants ;
     - « En pépinière » : sans repiquage, il reste des plants ;
     - « Mis en place » : plus aucun plant à placer ;
     - « Plus de plants » : tous perdus avant d'être placés.
115. **Compte des plants (R9)** : plants à placer = plants repiqués (ou graines semées, sans repiquage) − pertes − plants placés. Le repiquage recompte les plants : les pertes notées avant sont comprises dans ce nombre, elles repartent donc de 0. Placer plus de plants qu'il n'en reste avertit sans bloquer (entrée 110, décision 1).
116. **Variété laissée vide** : la culture prend une variété « Non précisée » de l'espèce, créée au besoin, et s'affiche sous le nom de l'espèce seule (« Ail »). Une variété tapée qui existe déjà (sans tenir compte des majuscules) est reprise, sinon elle est créée. Raison : le modèle garde une variété pour chaque lot et chaque culture, sans changer les règles de rotation.
117. **Contrôles dans la couche données** : les écrans vérifient ce qui est tapé, et `src/data/cropData.ts` refuse sans rien écrire un nombre qui n'est pas entier, une date impossible ou une fin avant le début. Décocher « à repiquer » garde la date et le nombre du repiquage, qui reviennent si on recoche.
118. **Mises en place hors de l'historique du plan** : « Annuler » du plan ne défait pas un semis ou une culture. Un lot dont des plants ont été placés, et une culture qui a des récoltes, ne se suppriment pas.

### Écran Semis (étape 4.3)

119. **Écran Semis** (`src/features/sowing/`), d'après la maquette : la saison et le lot affiché sont dans l'adresse (`#/semis?saison=2026&lot=…`). Filtres par état avec leur nombre, une ligne par lot (semé, repiqué ou « sans repiquage », planté et sur quelles planches), et la fiche du lot à droite.
120. **Fiche du lot** : les trois étapes cochées au fur et à mesure, puis « Mettre en place sur le plan » (ouvre le plan en mode Cultiver avec ce lot), « Repiquer », « Noter une perte de plants », les notes (enregistrées en quittant le champ), « Modifier le lot » et « Supprimer le lot » (seulement si aucun plant n'est placé). Le repiquage se corrige tant qu'aucun plant n'est placé.
121. **« Nouveau semis »** : espèce, variété tapée (avec les variétés connues proposées), date, graines semées, lieu, contenant, « à repiquer » coché par défaut, notes. Les pastilles d'état (`.pill`) et le code de planche (`.badge-plot`) du DESIGN.md sont désormais des classes communes (`src/ui/components.css`).

### Plan en mode Cultiver (étape 4.4)

122. **Mode Cultiver du plan** (`src/features/plan/CultivateView.tsx`), d'après la maquette (StyleC) : le plan sans outils de dessin, le panneau de la planche choisie à droite, et « Ajouter une culture » (action orange de l'écran) dans l'en-tête. Un clic sur une planche montre ce qui y est en place, avec « Ajouter une culture ici ».
123. **« Ajouter une culture »** : d'abord l'origine (lot de semis, semis direct ou plants achetés, R10) et la culture, puis le choix de la planche sur le plan. La date de mise en place, le nombre de plants et la part de planche (R8) sont dans le panneau, car la date change la couleur des planches. Une date passée est acceptée (entrée 110, décision 2) et le panneau le signale. Depuis l'écran Semis, « Mettre en place sur le plan » commence directement le placement du lot.
124. **États des planches pendant un placement** (R2, R3, DESIGN.md) : vert (contour et voile) si la rotation le permet, orange hachuré si la famille revient trop tôt, terre à points blancs si une culture y est déjà ce jour-là. Chaque état a son motif, son mot dans la légende et dans le panneau. L'alerte détaillée suit le DESIGN.md : « Pas de tomate ici cette année. Des Solanacées y ont poussé en 2025. Attends 2029 pour y revenir. » Le bouton devient « Planter quand même » et la culture garde la trace (`placedDespiteAlert`).
125. **Lot placé en plusieurs fois** : après « Planter ici », s'il reste des plants dans le lot, le placement continue avec ce qui reste ; sinon il s'arrête. Placer plus de plants qu'il n'en reste avertit sous le champ, sans bloquer (R9). Une variété tapée et encore inconnue est vérifiée par son espèce, puis créée à la mise en place.
126. **Sélecteur de saison du plan laissé de côté** : la maquette le montre, mais le mode Cultiver travaille à la date choisie dans le panneau, et l'écran Rotations (étape 4.6) montre les saisons passées. Raison : moins de commandes pour le même résultat ; à reprendre si l'ami le demande.

### Fiche d'une planche (étape 4.5)

127. **Fiche d'une planche en mode Cultiver** (`src/features/plan/CropBedPanel.tsx`) : les cultures en place aujourd'hui, avec « Terminer la culture » et « Supprimer », puis « Ce qui a poussé ici ». L'historique reprend les planches remplacées (R5), la plus récente en premier. La pastille de saison (« 24 ») prend la couleur de la famille. Une culture plantée malgré l'alerte a une pastille à bord pointillé orange et la mention « plantée malgré l'alerte » (R3).
128. **« Terminer la culture »** : une date de fin, aujourd'hui par défaut, passée si besoin (entrée 110, décision 3), jamais avant la mise en place ni après aujourd'hui. Une culture terminée quitte aussitôt la liste « En place ». La culture reste dans l'historique et compte pour les rotations jusqu'à sa saison de fin (R7). **« Supprimer »** sert aux erreurs de saisie : la culture disparaît aussi de l'historique. Une culture qui a des récoltes ne se supprime pas ; l'appli propose de la terminer.
129. **Liste « Planche » dans le panneau** : chaque planche peut se choisir au clavier, avec son état écrit pendant un placement. Raison : le plan seul ne se commande qu'à la souris.

### Écran Rotations (étape 4.6)

130. **Écran Rotations** (`src/features/rotations/RotationsPage.tsx`), d'après la maquette : une ligne par planche en service, triée par code. Les colonnes sont les quatre dernières saisons, celle en cours marquée « en cours » sur fond pâle. La dernière colonne donne les familles « À éviter » la saison suivante (R2). Filtre par potager (s'il y en a plusieurs) et bascule « Cultures / Familles » ; les deux choix sont dans l'adresse (`#/rotations?vue=familles&potager=…`).
131. **Cases** : une pastille par culture, aux couleurs de sa famille. Le nom de l'espèce s'affiche ; la variété est dans l'infobulle. En « Familles », une pastille par famille de la saison (R1), rayée ou fléchée si l'une de ses cultures l'est. Une culture à cheval sur deux saisons porte « Ail → », puis « → Ail » la saison d'après (R7) ; la maquette écrivait « → suite », mais le nom reste lisible sans la couleur. Une culture plantée malgré l'alerte est rayée, bordée d'orange, avec « ! » (R3). La saison en cours vide affiche « Libre ». Les deux encadrés d'explication n'apparaissent que si une case rayée ou une flèche est visible.
132. **Planche de vivaces** : si toutes ses cultures sont des espèces vivaces (fraisiers…) et qu'une au moins est en place, une seule bande traverse les saisons (« Fraisier · vivace, en place depuis 2023 ») et la dernière colonne dit « Hors rotation » (R4). Une annuelle d'une famille sans délai n'est pas une vivace : elle garde ses cases. La légende liste les familles qui ont un délai de retour, avec ce délai. Un filtre sur un potager supprimé montre toutes les planches.

### Fin du lot 4 (étape 4.7)

133. **Lot 4 terminé le 2 décembre 2026, version 0.5.0** (format de fichier 4). Critère de fin vérifié :
     - par un test (`src/domain/rotation.test.ts`, « end criterion of lot 4 ») : une tomate sur une planche qui a porté une Solanacée il y a moins de 4 ans donne l'alerte détaillée ;
     - dans le navigateur, avec des données inventées : une aubergine placée en 2024 sur A1, puis une tomate placée en 2026. A1 est orange hachurée, avec « Pas de tomate ici cette année. » et la saison où l'on peut revenir. « Planter quand même » garde la trace, visible dans l'historique de la planche et en case rayée dans Rotations.
134. **Laissé pour le lot 5** : la colonne « Dernier semis » des variétés et la carte « Dans ton jardin » de la fiche plante (entrées 58 et 102), qui vont avec les récoltes. Le sélecteur de saison du plan reste de côté (entrée 126).

### À vérifier par Julien (lot 4)

135. Sur son PC, avec le vrai dossier Drive, après la mise à jour vers 0.5.0 :
     - l'appli s'ouvre sans erreur et le fichier `potager.json` passe au format 4 (les anciens lots de semis, s'il y en avait, deviennent « intérieur, plaque, à repiquer ») ;
     - un semis, un repiquage, puis « Mettre en place sur le plan » sur une planche du vrai terrain, enregistrés dans le dossier Drive ;
     - une culture ancienne notée à une date passée, puis terminée : elle apparaît dans l'historique de la planche et dans Rotations ;
     - l'écran Rotations reste lisible avec les quatre potagers de l'ami (filtre « Potager »).

## Lot 6a · Accueil

136. **Plan du lot, fait le 2 décembre 2026** d'après la feuille de route, le cahier des charges (module Accueil) et la maquette (Accueil) :
     - **6a.1 Calculs de l'Accueil** (`src/domain/home.ts`) : lots à repiquer, lots prêts à planter, cultures en place à une date, avec leurs tests ;
     - **6a.2 Écran Accueil** : compteurs, « À faire bientôt » avec ses actions, cultures en place, état de la sauvegarde ;
     - **6a.3 Aperçu du potager** : le plan en petit, les planches occupées aux couleurs de leur famille ;
     - **6a.4 Fin du lot** : version 0.6.0, documents, vérification indépendante, critère de fin prouvé par un test et dans le navigateur.

### Calculs de l'Accueil (étape 6a.1)

137. **« À faire bientôt »** reprend deux états des lots (entrée 114) : « À repiquer » et « Prêt à planter ». Un lot « En pépinière » (sans repiquage) n'y est pas : rien ne dit quand ses plants sont assez grands, et l'écran Semis les montre déjà. Un lot semé après le jour affiché ne compte pas encore ; pour le reste, un lot est dans l'état noté (le jour affiché est aujourd'hui). Le travail le plus ancien vient en premier : semis le plus ancien pour le repiquage, repiquage le plus ancien pour la mise en place.
138. **Cultures en place** : celles qui ont commencé ce jour-là ou avant, et qui ne sont pas terminées (le jour de fin compte encore). Elles sont triées par code de planche dans l'ordre naturel (A2 avant A10), puis par date de mise en place. Une culture restée sur une planche retirée du plan apparaît sur les planches qui la remplacent (R5, R13). Si aucune ne la remplace, elle garde le code de son ancienne planche, mais ne paraît pas sur l'aperçu. Une planche en service garde ses propres cultures.

### Écran Accueil (étape 6a.2)

139. **Écran Accueil** (`src/features/home/`), d'après la maquette : le titre « Au potager » et la date du jour, les compteurs, puis deux colonnes. À gauche, « À faire bientôt » ; à droite, « En place » et l'état de la sauvegarde. Il montre toujours aujourd'hui.
     - **Laissés de côté** : le sélecteur de saison de la maquette (l'Accueil sert au jour même ; les saisons passées sont dans Semis et Rotations) et le bandeau des gelées, qui va avec le repère réglable (R16, lot 6c).
     - **« Dernières récoltes » attend le lot 5a**, sans carte vide : l'ami ne doit pas voir un écran à moitié fait. Sa place est prévue sous « À faire bientôt », et son compteur s'ajoutera aux trois autres. Les compteurs prennent chacun une colonne, quel que soit leur nombre : trois aujourd'hui, quatre avec les récoltes.
140. **Compteurs** : lots à repiquer (orange pâle), lots prêts à planter (vert pâle), cultures en place (crème). Chacun est un lien : les deux premiers vers Semis, le troisième vers le plan en mode Cultiver.
141. **« À faire bientôt »** : les lots prêts à planter d'abord, comme sur la maquette, puis les lots à repiquer, six au plus (au-delà : « Voir les N autres lots dans Semis »). Chaque ligne donne le pictogramme, la culture et l'étape, par exemple « Plaque semée en serre le 5 novembre, à repiquer ».
     - **« Mettre en place »** ouvre le plan en mode Cultiver avec le lot (comme depuis Semis). Le premier bouton est vert plein, les suivants à bord vert.
     - **« Repiquer »** (bord orange, pas l'action orange pleine) ouvre Semis sur le lot, avec la fenêtre de repiquage déjà ouverte (`#/semis?lot=…&repiquer=1`, paramètre retiré aussitôt).
142. **« En place »** : une ligne par culture, avec le code de sa planche, une pastille à la couleur de sa famille, son nom et « depuis le 20 octobre » (avec l'année si elle date d'une saison passée). Une vivace porte « vivace ». Le lien « Ouvrir le plan » mène au mode Cultiver.
143. **État de la sauvegarde** (R17) : « Données à l'abri. Enregistré sur Drive à 14:02. Copie de la semaine faite le 30 novembre. » quand le dossier est relié. Sinon, le même message que dans les réglages (données seulement dans ce navigateur, accès à autoriser, enregistrement en échec), avec « Ouvrir les réglages » ou « Autoriser l'accès ». La date de la copie de la semaine est relue dans `sauvegardes/` après chaque enregistrement.

### Aperçu du potager (étape 6a.3)

144. **Aperçu du potager** (`src/features/home/GardenPreview.tsx`), en haut de la carte « En place » : le plan en petit, sans la capture de fond (plus léger, et lisible seul). On y voit le terrain, le décor, les potagers et les planches, dessinés par le même code que l'écran Plan (`PlanDrawing`). Le cadrage est celui du bouton « Tout voir » du plan (`planBounds`, déplacé dans `src/features/plan/planBounds.ts`). Sa hauteur est limitée à 360 px, et l'aperçu ne réagit pas à la souris : « Ouvrir le plan » mène au vrai plan.
145. **Planche occupée** : couverte de la couleur de la famille de chaque culture en place, avec des plantes en points clairs. Son code est sur une étiquette blanche, comme pendant un placement. Plusieurs cultures se partagent la longueur selon leur part (R8) : une demi-planche laisse l'autre moitié en terre. Une planche libre reste en terre avec ses lignes. L'état ne repose donc pas sur la couleur seule. La liste en dessous donne le nom de chaque culture.

### Fin du lot 6a (étape 6a.4)

146. **Lot 6a terminé le 2 décembre 2026, version 0.6.0** (format de fichier 4 inchangé). Critère de fin vérifié :
     - par un test (`src/domain/home.test.ts`, « end criterion of lot 6a ») : avec des lots et des cultures inventés, l'Accueil compte les plants à repiquer et les lots prêts à planter, et liste les cultures en place ce jour-là, sans celles qui sont terminées ou pas encore plantées ;
     - dans le navigateur, avec des données inventées (deux potagers, quatre lots, cinq cultures) : l'Accueil montre « 2 lots à repiquer », « 1 lot prêt à planter » et « 5 cultures en place ». « À faire bientôt » donne la laitue à mettre en place, puis les poireaux et les choux à repiquer ; « Repiquer » ouvre la fenêtre de repiquage du bon lot. L'aperçu colore les planches occupées, la culture terminée laisse sa planche en terre, et la demi-planche de laitue n'en couvre que la moitié.
147. **Laissé pour plus tard** : « Dernières récoltes » et le compteur des récoltes (lot 5a, entrée 139), le bandeau des gelées (R16, lot 6c), le sélecteur de saison de l'Accueil (entrée 139).

### À vérifier par Julien (lot 6a)

148. Sur son PC, avec le vrai dossier Drive, après la mise à jour vers 0.6.0 :
     - l'Accueil s'ouvre sans erreur et l'état de la sauvegarde dit « Données à l'abri », avec l'heure du dernier enregistrement et la date de la copie de la semaine ;
     - l'aperçu reste lisible avec le vrai terrain et ses quatre potagers (taille des codes de planche, cadrage) ;
     - les cultures de 2026 notées de mémoire apparaissent dans « En place » si elles ne sont pas terminées.

## Lot 5a · Saisie des récoltes

149. **Plan du lot, fait le 2 décembre 2026** d'après la feuille de route, le cahier des charges (module Récoltes, R11, R12, parcours 4) et la maquette (Récoltes) :
     - **5a.1 Règles et données des récoltes** (`src/domain/harvest.ts`, `src/data/harvestData.ts`) avec leurs tests ;
     - **5a.2 Écran Récoltes** : saisie rapide au clavier et tableau filtrable ;
     - **5a.3 Récolte depuis la fiche d'une planche** (parcours 4) ;
     - **5a.4 Accueil et fiche plante** : « Dernières récoltes », compteur des récoltes, carte « Dans ton jardin » ;
     - **5a.5 Fin du lot** : version 0.7.0, documents, vérification indépendante, critère de fin prouvé par un test et dans le navigateur.

### Règles et données des récoltes (étape 5a.1)

150. **Format de fichier inchangé (4)** : la table des récoltes existe depuis le format 1. L'unité mémorisée (R12) se déduit des récoltes déjà saisies : c'est l'unité de la récolte de l'espèce enregistrée en dernier (date de modification), sinon l'unité par défaut des réglages. Raison : rien à migrer, et la mémoire suit le fichier d'un PC à l'autre. Effet assumé : supprimer la dernière récolte d'une espèce rend l'unité d'avant.
151. **Cultures proposées (R11)** : celles en place à la date choisie, le jour de fin compris (on récolte souvent le jour où l'on termine une culture). Le calcul est celui de l'Accueil (`homeSummary`), donc une culture d'une planche retirée du plan porte le code des planches qui la remplacent. Libellé « Poireau Bleu de Solaise · D1 », trié par nom pour qu'une lettre tapée trouve la culture.
152. **Totaux (R12)** : les grammes s'ajoutent aux kilos (même mesure, simple changement d'échelle) ; les pièces et les bottes restent à part, sans conversion. Exemple : « 2,3 kg + 6 pièces + 2 bottes ».
153. **Contrôles** : une date réelle, pas après aujourd'hui, une quantité plus grande que 0 (au plus 100 000). `src/data/harvestData.ts` refuse sans rien écrire une récolte impossible ou sur une culture inconnue. Une récolte se supprime (erreur de saisie) ; la modifier n'est pas prévu : on la supprime et on la retape.

### Écran Récoltes (étape 5a.2)

154. **Écran Récoltes** (`src/features/harvests/`), d'après la maquette : la saison en haut, le cadre « Ajouter une récolte » (date, culture en place, quantité, unité, note, « Ajouter », seule action orange de l'écran), puis le tableau. La saison et les filtres sont dans l'adresse (`#/recoltes?saison=2026&espece=…&planche=A1&mois=11`). Le bilan en barres et l'export Excel viennent au lot 5b.
155. **Saisie au clavier** : Entrée ajoute la ligne depuis n'importe quel champ, listes comprises. Le formulaire garde la date, la culture et l'unité, vide la quantité et la note, et remet le focus sur « Culture en place ». Une lettre tapée choisit la culture (liste triée par nom). Deux réglages du champ date de Chrome, trouvés à l'essai : Tab après la date va droit à la culture (Chrome s'arrêtait sur le bouton du calendrier, qui s'ouvre aussi avec Alt+Bas), et Maj+Tab depuis la culture revient sur le jour de la date (Chrome revenait sur l'année). Le focus passe à la ligne suivante dès la validation, sans attendre la fin de l'enregistrement.
156. **Filtres du tableau** : culture (espèce), planche (code) et mois de la saison, chacun avec les seuls choix présents dans la saison. Le titre donne le nombre de lignes et le total des lignes affichées (R12, « 2,6 kg + 10 pièces »). Les 30 premières lignes s'affichent, puis « Afficher les N autres ». Chaque ligne a « Supprimer », avec confirmation.
157. **Relecture par agents impossible pendant ce lot** : le lancement des agents (relecteur, testeur, verificateur) est refusé par le contrôle des permissions de la session. La relecture est faite par la session principale, sur le diff de chaque étape, avec la même liste (bugs, règles, DESIGN.md, données personnelles). À refaire par un agent si Julien le souhaite.

### Récolte depuis une planche (étape 5a.3)

158. **« Ajouter une récolte » dans la fiche d'une planche** (mode Cultiver, parcours 4) : un bouton à bord vert sur chaque culture en place (l'action orange de l'écran reste « Ajouter une culture »). Il ouvre une fenêtre avec la date (aujourd'hui, ou le dernier jour de la culture), la quantité (qui a le focus), l'unité retenue pour l'espèce (R12) et une note. Le jour doit tomber pendant que la culture était en place (R11). La légende de la culture donne ce qu'elle a déjà donné : « récoltes : 4,2 kg + 6 pièces ».
159. **Test instable relevé (sans lien avec le lot)** : `src/data/sync.test.ts`, « writes a change to the file a few seconds later, once for several quick changes », échoue environ une fois sur six (attend 2 écritures, en voit 1). Il dépend du minutage réel. Il peut faire échouer une publication sur GitHub : relancer le travail suffit. À corriger dans une session à part (horloge simulée).

### Accueil et fiche plante (étape 5a.4)

160. **Compteur des récoltes sur l'Accueil**, le quatrième, comme la maquette : « 2,4 kg récoltés en 2027 (+ 6 pièces) ». Le poids d'abord, les autres unités entre parenthèses, sans conversion (R12) ; sans poids, les pièces prennent la place (« 6 pièces récoltées en 2027 »). Fond orange pâle de l'alerte douce (`status-alert-surface`, texte `status-alert-text`, couple déjà testé), pour ne pas prendre une couleur de famille. Il mène à l'écran Récoltes, sur la saison.
161. **« Dernières récoltes »** sous « À faire bientôt » : les cinq dernières (date, culture, planche, quantité), avec « Tout voir ». Sans récolte, une phrase et « Ajouter une récolte ».
162. **Carte « Dans ton jardin » de la fiche plante** (renvoyée au lot 5, entrées 102 et 134) : elle ne demande que les cultures et les récoltes, elle est donc faite. Une ligne par culture de l'espèce, la plus récente en premier : planche, saison, variété (sauf « Non précisée ») et ce qu'elle a donné (R12), ou « pas de récolte » ; huit au plus, puis « Voir les récoltes de … » (écran Récoltes filtré sur l'espèce). Le graphique par saison de la maquette va avec le bilan en barres (lot 5b). La colonne « Dernier semis » des variétés (entrée 58) reste à faire : elle dépend des semis, pas des récoltes.

### Fin du lot 5a (étape 5a.5)

163. **Lot 5a terminé le 2 décembre 2026, version 0.7.0** (format de fichier 4 inchangé). Critère de fin vérifié :
     - par un test (`src/data/harvestData.test.ts`, « end criterion of lot 5a ») : sept récoltes inventées sur sept jours, chacune sur une culture choisie parmi celles en place ce jour-là (R11), l'unité reprise de la dernière de l'espèce (R12). Le tableau filtré sur la tomate donne ses quatre lignes et « 6 kg », sur la laitue ses trois lignes et « 6 pièces » ;
     - dans le navigateur, avec des données inventées (trois planches, quatre cultures) : sept récoltes du 24 au 30 novembre saisies au clavier seul (date tapée, lettre de la culture, quantité, Entrée ; l'unité « pièces » revient seule pour la laitue). Le filtre « Culture » choisi au clavier sur « Laitue » montre ses quatre lignes et « 10 pièces ». Depuis la planche A2, « Ajouter une récolte » ajoute 5 pièces, et la fiche affiche « récoltes : 15 pièces ». L'Accueil montre « 2,6 kg récoltés en 2026 (+ 15 pièces) » et les cinq dernières récoltes ; la fiche de la laitue, « A2 · 2026 · Batavia test · 15 pièces ».
164. **Vérification indépendante non faite** : le verificateur, comme les autres agents, n'a pas pu être lancé (entrée 157). La session principale a comparé le lot à la feuille de route, critère par critère, avec les preuves ci-dessus. À faire relire par un agent dès que les permissions le permettent.
165. **Laissé pour plus tard** : le bilan en barres, le graphique par saison de la fiche plante et l'export Excel (lot 5b) ; la colonne « Dernier semis » des variétés (entrée 162) ; la modification d'une récolte (entrée 153) ; le test instable de `sync.test.ts` (entrée 159).

### À vérifier par Julien (lot 5a)

166. Sur son PC, avec le vrai dossier Drive, après la mise à jour vers 0.7.0 :
     - une récolte saisie dans l'écran Récoltes arrive dans `potager.json` du dossier Drive (table `harvests`) ;
     - la saisie au clavier dans Chrome ou Edge sur son PC : Tab après la date va sur la culture, Maj+Tab revient sur le jour, Entrée ajoute la ligne ;
     - l'Accueil reste lisible avec quatre compteurs à la largeur de son écran.

## Lot 6b · Ouverture de saison

167. **Plan du lot, fait le 12 décembre 2026** d'après la feuille de route, le cahier des charges (R7, R15, parcours 5) et la maquette (Réglages, carte « Saison ») :
     - **6b.1 Règles et données de la saison** (`src/domain/season.ts`, `src/data/seasonData.ts`, format de fichier 5) avec leurs tests ;
     - **6b.2 Carte « Saison » des réglages** et écrans qui suivent la saison ouverte ;
     - **6b.3 Fin du lot** : version 0.8.0, documents, critère de fin prouvé par un test et dans le navigateur.

### Règles et données de la saison (étape 6b.1)

168. **Saison en cours** : la saison ouverte en avance (« Ouvrir la saison »), sinon l'année du jour (R7). Elle se calcule par `currentSeason(openedSeason, aujourd'hui)` : le plus grand des deux. Le 1er janvier, la saison change donc d'elle-même, sans action ; le bouton sert à préparer l'année suivante dès décembre.
169. **Format de fichier 5** : les préférences gardent `openedSeason` (année, ou `null`). Migration 4 → 5 du fichier et version 5 de la base du navigateur (`settingsV5`), avec leurs tests. La lecture des préférences complète les champs manquants par les valeurs par défaut, et une saison illisible compte comme aucune.
170. **Reconduire sans copier** : une culture sans date de fin compte déjà dans toutes les saisons jusqu'à la saison en cours (R7, `plantingSeasons`). Ouvrir 2027 suffit donc à reconduire les vivaces et les cultures en place, sans dupliquer de mise en place : l'historique et les récoltes restent attachés à la même culture.
171. **Cultures à reconduire** (`cropsToCarry`) : celles plantées avant la fin de la saison et pas terminées dans la saison. Les vivaces d'abord, puis par date de mise en place. Dans la fenêtre, toutes sont cochées ; une culture décochée (finie mais oubliée) se termine le 31 décembre de la saison quittée.
172. **Contrôles** (`openSeason`) : la saison est relue dans la même écriture (un autre onglet a pu l'ouvrir) ; on n'ouvre que la saison qui suit, et au plus un an d'avance sur aujourd'hui (2028 attend le 1er janvier 2027). Les cultures déjà terminées sont laissées telles quelles.
173. **Relecture de l'étape par l'agent relecteur** (accepté cette fois) : appliqué : saison relue dans l'écriture, plafond d'un an d'avance, saison illisible ignorée, test de la migration de la base. Le reste (branchement des écrans, journal) est fait aux étapes suivantes.

### Carte « Saison » des réglages (étape 6b.2)

174. **Carte « Saison »** (`src/features/settings/SeasonCard.tsx`), d'après la maquette : « Saison en cours : 2026 », la phrase sur ce qui passe dans la nouvelle saison, et « Ouvrir la saison 2027 » (bouton vert plein : l'écran n'a pas d'action orange). La fenêtre liste les cultures reconduites (« Fraisier · A3 · vivace », « Ail · A2 · en place depuis le 20 octobre ») avec une case à cocher chacune. Après l'ouverture : « La saison 2027 est ouverte. 2026 reste consultable. », et une phrase dit que 2028 s'ouvrira à partir du 1er janvier 2027. La phrase provisoire « L'ouverture d'une saison… arrive au lot 6 » est retirée.
175. **Saison précédente consultable** (R15) : rien n'est effacé. Rotations montre les quatre dernières saisons ; Semis et Récoltes ont leur choix de saison. La carte donne les liens vers la saison précédente.
176. **Écrans qui suivent la saison ouverte** : Rotations (colonne « en cours » et familles à éviter l'année suivante) et le plan en mode Cultiver (cultures reconduites, alerte « cette année »). **Semis, Récoltes et Accueil restent sur la date du jour** : ils notent des faits datés (un semis, une récolte de décembre comptent en 2026), et l'Accueil montre aujourd'hui (entrée 139). Raison : en décembre, après l'ouverture de 2027, une récolte de poireaux du 20 décembre aurait disparu d'un tableau réglé sur 2027. L'alerte d'une mise en place se juge toujours sur l'année de sa date (R7).

### Fin du lot 6b (étape 6b.3)

177. **Lot 6b terminé le 12 décembre 2026, version 0.8.0** (format de fichier 5). Critère de fin vérifié :
     - par un test (`src/data/seasonData.test.ts`, « end criterion of lot 6b ») : avec une saison 2026 inventée (tomates terminées en septembre sur A1, ail planté le 20 octobre sur A2, fraisiers vivaces sur A3, poireaux et laitues oubliées sur A4), ouvrir 2027 en décochant les laitues reconduit l'ail (« suite de la saison précédente »), les fraisiers et les poireaux ; les laitues se terminent le 31 décembre 2026 et restent dans 2026 ; une tomate sur A1 en 2027 donne l'alerte « Solanacées en 2026, retour en 2030 » ;
     - dans le navigateur, avec les mêmes données inventées : la fenêtre « Ouvrir la saison 2027 » liste fraisier, laitue, poireau et ail ; après l'ouverture, Rotations montre « 2027 · en cours » avec « → Ail », le fraisier et « → Poireau », la laitue seulement en 2026 ; en mode Cultiver, une tomate datée du 15 avril 2027 sur A1 affiche « Pas de tomate ici cette année. Des Solanacées y ont poussé en 2026. Attends 2030 pour y revenir. »
178. **Vérification indépendante faite par l'agent verificateur** : tous les critères OK (tests du lot relancés, carte montée dans les réglages, cultures reconduites, saison précédente consultable, format 5 et ses migrations). Il relève que la carte « Saison » n'a pas de test de composant (vérifiée dans le navigateur) et que le plafond d'un an d'avance est un ajout (entrée 172).
179. **Laissé pour plus tard** : revenir sur une ouverture faite par erreur (pas prévu : il suffit d'attendre, la saison du jour reprend le 1er janvier ; sinon restaurer la copie faite avant) ; le sélecteur de saison de l'Accueil (entrée 139).

### À vérifier par Julien (lot 6b)

180. Sur son PC, avec le vrai dossier Drive, après la mise à jour vers 0.8.0 :
     - le fichier `potager.json` passe au format 5 sans perte (préférences avec `openedSeason`) ;
     - avec les cultures de 2026 notées de mémoire, « Ouvrir la saison 2027 » liste bien les vivaces et les cultures d'hiver de l'ami, et Rotations montre 2027 en cours.

### Bibliothèque d'illustrations des légumes (12 décembre 2026)

181. **Illustrations des légumes** : Julien fournit une planche de 54 légumes illustrés. Elle est découpée en une image par légume (`src/assets/photos/<clé>.webp`, 176 px, 344 Ko en tout). Quand une clé a son image, `VegetableIcon` la montre dans le rond blanc ; sinon le dessin reste (pomme de terre, courge, persil, fève, maïs doux, fraisier). Haricots nain et à rames, et la ciboule, prennent l'image du haricot et de l'oignon. Les 12 images sans espèce du catalogue (asperge, patate douce, pourpier, champignons…) sont proposées comme pictogrammes à l'ajout d'une espèce. Le service worker garde les `.webp` hors ligne.

## Lot P1 · Plan : édition

182. **Plan du lot, fait le 12 décembre 2026** d'après la feuille de route (demande de Julien du 12 décembre) :
     - **P1.1 Sélection et édition** : sélection multiple, copier / couper / coller, poignées pour déplacer et faire pivoter, lignes de construction aimantées (`src/domain/planEdit.ts`, `src/plan-engine/snapping.ts`, `editPlan()` dans `src/data/index.ts`) ;
     - **P1.2 Clôture** (format de fichier 6) ;
     - **P1.3 Fin du lot** : version 0.9.0, documents, critère de fin prouvé dans le navigateur.

### Sélection et édition (étape P1.1)

183. **Une seule modification par geste** : coller, déplacer, faire pivoter ou retirer un groupe passe par `editPlan()`, qui relit le plan dans la base et écrit le résultat en un seul `PlanHistory.change()`. Un « Annuler » défait donc tout le geste. Les calculs (sélection, boîte, copie, collage, déplacement, rotation) sont des fonctions pures testées (`src/domain/planEdit.test.ts`).
184. **Sélection multiple** : Maj+clic ajoute ou retire un objet. **Rectangle de sélection : Maj+glisser sur un endroit vide** (option retenue) ; glisser sans Maj déplace toujours le plan, comme depuis le lot 3. Le rectangle prend ce qui est entièrement dedans et s'ajoute à la sélection. Les planches d'un potager sélectionné vont avec lui et ne comptent pas à part.
185. **Copier, couper, coller** : boutons « Copier », « Couper », « Coller » de l'étape 2, et Ctrl+C, Ctrl+X, Ctrl+V (sans effet dans un champ ou une fenêtre ouverte). Le presse-papiers est celui de l'appli, en mémoire tant qu'elle est ouverte (pas celui de Windows). Chaque collage décale la copie de 1 m de plus ; après « Couper », le premier collage revient à la même place. La copie est sélectionnée.
186. **Copier un potager** : il prend la lettre libre suivante, son nom suit (« Potager A » → « Potager B », un nom choisi est gardé), ses planches sont renommées (A1 → B1). **Une copie de planche est une planche neuve, sans historique** (`replacesBedIds` vide). Une planche copiée seule revient dans son potager s'il existe encore (code libre suivant, A3), sinon elle devient une planche seule (P2).
187. **Retirer la sélection** (Suppr, Couper, « Retirer du plan ») : objets et potagers sont enlevés ; **les planches sont archivées, jamais effacées (R5)**.
188. **Poignées** : au-dessus de la sélection, une flèche en croix (déplacer) et une flèche ronde (faire pivoter), de taille fixe à l'écran, avec une zone de prise de 44 px. La rotation se fait autour du centre de la boîte de la sélection, par degré ; **Maj donne des pas de 15°** (Maj tenu au départ ou pendant le geste). L'angle s'affiche près du pointeur. Chaque objet tourne aussi sur lui-même ; une cote, qui n'a pas d'angle propre, tourne par son extrémité. Les angles enregistrés restent entre −180° et 180°, comme le champ « Rotation » du panneau. On peut toujours glisser un objet lui-même pour le déplacer.
189. **Lignes de construction aimantées** : pendant un déplacement, les bords et le centre de la boîte de la sélection se collent, à 8 pixels près, aux bords et centres des autres objets, potagers et planches, et aux coins et à la boîte du contour du terrain, axe par axe. La ligne trouvée s'affiche en pointillé orange foncé sur toute la largeur du plan. **Alt coupe l'aimant**. Sans ligne, le déplacement reste au pas de 10 cm.
190. **Sélection multiple et panneaux** : avec un seul objet, le panneau habituel ; avec plusieurs, « N éléments sélectionnés » et « Retirer du plan ». Une sélection devenue vide après un « Annuler » se vide d'elle-même.

### Clôture (étape P1.2)

191. **Outil « Clôture »** (étape 2) : clic par point, double-clic, Entrée ou « Terminer » pour finir, Retour arrière enlève le dernier point, Échap arrête. Les points s'accrochent aux coins du terrain et des objets, sinon au pas de 10 cm. La consigne donne la longueur en cours (« Longueur : 12,40 m. »).
192. **Forme** : un objet du décor de genre `fence`, forme `polyline` (déjà prévue dans le modèle) : points relatifs au centre de leur boîte, avant rotation. Elle se déplace, se copie et pivote comme les autres. Dessin : trait brun tireté avec ses poteaux, longueur écrite au milieu (« 63,60 m », ou « Nom · 63,60 m »). Le panneau donne la longueur et le nombre de segments.
193. **Modifiable par ses points** : la clôture sélectionnée montre ses points ronds ; on les glisse comme les coins du contour. Ajouter ou enlever un point d'une clôture existante n'est pas fait (la redessiner) : laissé pour plus tard.
194. **Format de fichier 6** : une clôture est un genre d'objet nouveau, qu'une version 0.8 ne saurait pas dessiner. Le format passe donc à 6 : une copie au format 6 est refusée par une appli plus ancienne (« Mets l'appli à jour »). La migration 5 → 6 (`decorV6`) ne change aucune ligne ; la base du navigateur passe en version 6 avec la même migration. Test : `src/data/fileFormat.test.ts` (« reads a version 5 file unchanged »).

### Asperge, patate douce et pourpier (12 décembre 2026)

195. **Trois espèces de plus** (demande de Julien, maintenant qu'elles ont leur illustration) : Asperge (Asparagacées, vivace, hors rotation), Patate douce (Convolvulacées, racine) et Pourpier d'été (Portulacacées, feuille). Le catalogue passe à 14 familles et 54 espèces ; `ensureDefaults()` les ajoute chez l'ami sans toucher au reste.
196. **Délais hors des sources** : les trois sources du tableau ne citent pas ces familles. Délais choisis par prudence et notés comme tels sur la fiche : Convolvulacées 3 ans (comme les légumes-racines), Portulacacées 2 ans (comme les salades). Modifiables dans le catalogue.
197. **Couleurs** : Asparagacées bleu canard, Convolvulacées terre cuite, Portulacacées gris bleuté, ajoutées au DESIGN.md puis à `tokens.css` ; le test de contraste les vérifie. Le pourpier d'hiver (claytone, autre famille : Montiacées) n'est pas ajouté.

### Fin du lot P1 (étape P1.3)

198. **Relecture par l'agent relecteur** (faite) : six défauts corrigés avec tests. Un point de clôture ne s'aimante plus sur sa propre position. Couper puis coller rend les mêmes objets (identifiants, lettre du potager, historique des planches gardés). Maj+clic sur une planche d'un potager sélectionné retire le potager. Un clic simple sur un membre du groupe ne garde que lui. Échap vide la sélection. La boîte d'une cote compte son décalage.
199. **Touche Alt** : elle n'est lue qu'au déplacement du pointeur. Appuyer sur Alt sans bouger ne coupe l'aimant qu'au mouvement suivant. Laissé ainsi, c'est sans effet sur le résultat.
200. **Commit hors du lot** : c848439 « Lot P1 · Vegetable library » vient d'une autre session (bibliothèque de légumes), glissé entre P1.1 et P1.2. Il ne fait pas partie de ce lot.
201. **Critère de fin prouvé dans le navigateur** (données de test inventées) : deux arbres sélectionnés par Maj+clic, copiés et collés (décalage de 1 m), la copie alignée sur le bord gauche de la maison par une ligne aimantée (bord gauche à 16,2 m, celui de la maison), tournée à 45° avec Maj (pas de 15°), une clôture de trois segments (63,60 m). Après rechargement, la base (version 6) garde tout. Annuler défait chaque geste.
202. **Version 0.9.0**, format de fichier 6.
203. **Laissé pour plus tard** : ajouter ou retirer un point d'une clôture existante (on la redessine), raccourci Ctrl+Z.

### À vérifier par Julien (fin du lot P1)

- Le fichier du dossier Drive passe au format 6 sans perte (ouvrir l'appli, attendre l'écriture).
- L'export PDF montre une clôture.
- La rotation par pas de 15° avec Maj, à la vraie souris (l'outil de test ne transmet pas Maj au glisser).

## Lot H · Barre du haut

204. **Plan du lot, fait le 12 décembre 2026** d'après la feuille de route (demande de Julien du 12 décembre) : H.1 la barre (saison et date, sauvegarde), H.2 fin du lot (version 0.10.0, documents). Pas de météo, aucun appel réseau.

### La barre (étape H.1)

205. **Où** : en haut de la zone de contenu de chaque écran, alignée à droite (`src/app/TopBar.tsx`, monté dans `AppLayout`), au-dessus du bandeau de mise à jour.
206. **Saison astronomique** : `src/domain/astronomicalSeason.ts`, dates fixes (printemps 20 mars, été 21 juin, automne 22 septembre, hiver 21 décembre). Elle est distincte de la saison du jardin (R7 : l'année civile, `season.ts`). Test : « end criterion of lot H » (19 décembre automne, 21 décembre hiver).
207. **Correction de l'exemple de la feuille de route** : « Hiver · samedi 12 décembre 2026 » ne suit pas la règle donnée juste après. Le 12 décembre est en automne (hiver à partir du 21). La règle gagne : la barre affiche « Automne · samedi 12 décembre 2026 ».
208. **Changement de date** : un minuteur jusqu'à minuit, plus une vérification au retour sur la fenêtre (un PC mis en veille peut retarder le minuteur).
209. **Sauvegarde** : à droite, l'état puis le bouton « Sauvegarder maintenant » (`folderSync.saveNow()`, l'enregistrement automatique 3 s après un changement reste). L'état dit « Sauvé le 12/12 à 15:04 » (`formatShortSavedTime`), ou « Enregistrement en cours… » avec l'icône qui tourne. L'état de la synchro gagne un champ `saving` (lecture ou écriture du fichier en cours, `src/data/sync.ts`) ; l'animation tourne aussi pendant l'attente de 3 s avant l'écriture automatique (changements pas encore dans le fichier), comme le texte du menu. Après un clic, elle dure au moins 0,8 s, sinon une écriture rapide ne se verrait pas.
210. **`prefers-reduced-motion`** : l'icône ne tourne pas, le texte « Enregistrement en cours… » suffit.
211. **Sans dossier (R17)** : à la place du bouton, un lien « Données dans ce navigateur seulement » (ou « Accès au dossier à autoriser ») avec l'icône d'alerte, vers les réglages. En échec d'écriture : « Enregistrement en échec » avec l'icône d'alerte, et le bouton reste pour réessayer.
212. **État en bas du menu gardé** : la maquette le montre sur chaque écran (« Sauvé sur Drive à 14:02 »). Il fait doublon avec la barre ; à retirer au lot C si Julien le trouve de trop.
213. **Bouton à 44 px** (pas la petite taille de 36 px), règle du DESIGN.md. Bouton ordinaire, pas orange : l'action orange de chaque écran reste la sienne.

### Fin du lot H (étape H.2)

214. **Critère de fin prouvé** : par les tests (`astronomicalSeason.test.ts` pour le 19 et le 21 décembre ; `sync.test.ts` « says it is saving while it writes the file ») et dans le navigateur, avec un dossier en mémoire dont l'écriture prend 1,5 s : un clic sur « Sauvegarder maintenant » écrit `potager.json` (3e écriture), montre « Enregistrement en cours… » avec l'icône, puis « Sauvé le 12/12 à 12:11 ». Sans dossier, le lien de la barre mène à `#/reglages`. La règle `prefers-reduced-motion` est lue dans les styles chargés.
215. **Relecture** : faite par la session (pas d'agent relecteur ni verificateur lancé, lot court). Points vus : l'animation pendant l'attente de 3 s est voulue (entrée 209) ; aucun couple de couleurs nouveau (textes `text`, `text-muted`, `primary` sur le fond, déjà testés).
216. **Version 0.10.0**, format de fichier 6 inchangé.

### À vérifier par Julien (fin du lot H)

- Avec le vrai dossier Drive : un clic sur « Sauvegarder maintenant » met à jour la date et l'heure, et `potager.json` change dans Drive.
- Laisser l'appli ouverte après minuit : la date change sans recharger.

## Lot P2 · Plan : légumes dans les planches

217. **Plan du lot, fait le 12 décembre 2026** d'après la feuille de route (demande de Julien du 12 décembre) :
     - **P2.1 Données** : espacement par espèce, emplacements d'une planche, plants posés sur les emplacements (format de fichier 7) ;
     - **P2.2 Plan** : bibliothèque des légumes, ronds des emplacements, glisser-déposer, « x plants de … », récolte en glissant hors de la planche ;
     - **P2.3 Fin du lot** : version 0.11.0, documents, critère de fin prouvé dans le navigateur.

### Données (étape P2.1)

218. **Espacement par espèce** : deux nombres en centimètres, entre les plants d'un rang et entre les rangs, plus leur source. Modifiables dans « Modifier la fiche » ; la fiche plante a une carte « Espacement ». Les 54 espèces de départ sont remplies.
219. **Source de l'espacement** : écartements usuels des guides de jardinage et des sachets de graines, pour un climat tempéré (laitue 30 × 30 cm, poireau 12 × 30 cm, tomate 50 × 80 cm…). Aucune source unique belge ne donne les 54 espèces ; la fiche le dit (« À adapter à la variété »). **À vérifier par Julien** avec l'ami.
220. **Emplacements d'une planche** (`Bed.grid`) : nombre de rangs, plants par rang, écart entre rangs et entre plants (cm). Les rangs suivent la longueur de la planche et se rangent dans sa largeur ; la grille est centrée. Numéro d'emplacement = rang × plants par rang + place dans le rang (`src/domain/bedSlots.ts`).
221. **Proposition d'après l'espèce** : autant de rangs et de plants que la planche en contient avec l'espacement de l'espèce (30 cm s'il manque). Sur une planche de 1,20 × 5 m, la laitue (30 × 30) donne 4 rangs de 16 plants.
222. **Plants posés** (`Planting.slots`) : les emplacements où la culture a encore des plants. Poser un légume complète la culture de cette espèce en place sur la planche (pas terminée), sinon en crée une. Elle vient du dernier lot de semis de l'espèce qui a encore des plants (R9), sinon ce sont des plants achetés, variété « Non précisée ». La part de planche (R8) suit la part des emplacements pris.
223. **Récolter un plant** : il quitte son emplacement ; le nombre de plants posés ne baisse pas (R9 compte ce qui a été placé). Le dernier plant termine la culture ce jour-là, elle reste dans l'historique.
224. **Format de fichier 7** : migration 6 → 7 (`speciesV7`, `bedV7`, `plantingV7`) ; les espèces de départ reçoivent leur espacement, les espèces ajoutées par l'ami restent sans espacement. Base du navigateur en version 7 avec la même migration. Test : `src/data/fileFormat.test.ts` (« reads a version 6 file »).

### Plan (étape P2.2)

225. **Où** : en mode Cultiver, une planche choisie montre sous son titre la bibliothèque « Légumes » (recherche, 54 espèces avec leur illustration), le nombre de plants à placer, puis « Emplacements ». « En place » et l'historique suivent. Option retenue pour pouvoir glisser sans faire défiler le panneau.
226. **Ronds des emplacements** : brun foncé (`plan.slot`, #4A3222, ajouté au DESIGN.md puis à `tokens.css`) avec un bord blanc, sur la planche choisie seulement. Les légumes posés se voient sur **toutes** les planches : leur illustration dans un rond blanc, toujours droite même sur une planche tournée (`SlotsLayer.tsx`, `VegetableGlyph`).
227. **Régler les emplacements** : rangs, plants par rang, écarts (cm). Taper les rangs ou les plants par rang répartit les écarts sur la planche (3 × 5 sur 1,20 × 5 m donne 40 et 100 cm) ; taper un écart le garde, avec un avertissement si la grille dépasse. « Découper en emplacements » ou « Enregistrer les emplacements » enregistre, par l'historique du plan (Annuler marche). Au plus 400 emplacements. Une espèce choisie affiche sa proposition (« Pour laitue : 4 rangs de 16 plants… ») et « Reprendre cette proposition ».
228. **Poser** : glisser un légume de la bibliothèque sur un rond libre, ou le choisir et « Placer 10 plants de laitue » (remplit les ronds libres dans l'ordre). Un rond pris ou une planche sans emplacements donne un message. Une culture nouvelle vérifie la rotation (R2) ; l'alerte s'affiche dans le message et la culture garde « plantée malgré l'alerte » (R3), sans bloquer.
229. **Récolter en glissant** : un légume glissé hors de sa planche ouvre « Récolter le légume poireau ? ». « Non » le laisse à sa place ; « Oui » le retire (journal 223) puis ouvre « Ajouter une récolte » pour la culture. Lâché sur la planche, il revient à sa place (le déplacer d'un rond à l'autre n'est pas fait).
230. **Défaut corrigé** : une illustration est une image que le navigateur glisse d'elle-même ; le glisser partait de l'image, sans le légume. Les images des pictogrammes ne se glissent plus (`draggable={false}`).
231. **Laissés pour plus tard** : les légumes sur l'aperçu de l'Accueil (pas simple : l'aperçu dessine les planches à part) ; déplacer un légume d'un rond à l'autre ; glisser au clavier (le panneau « Placer » et « Terminer la culture » restent utilisables sans souris).

### Fin du lot P2 (étape P2.3)

232. **Critère de fin prouvé dans le navigateur** (données de test inventées, planche A1 de 1,20 × 5 m) : A1 découpée en 3 rangs de 5 emplacements (écarts 40 et 100 cm), 5 poireaux posés par glisser-déposer depuis la bibliothèque, 10 laitues par « Placer 10 plants de laitue » ; les 15 légumes se voient sur le plan, aussi planche non choisie et après rechargement. Un poireau glissé hors de la planche ouvre « Récolter le légume poireau ? » ; « Non » le laisse (15 légumes), « Oui » le retire (14, son rond redevient libre) et ouvre « Ajouter une récolte ». Choisir la laitue affiche « Pour laitue : 4 rangs de 16 plants (30 cm entre les plants, 30 cm entre les rangs) » ; test « end criterion of lot P2 » dans `src/domain/bedSlots.test.ts`.
233. **Relecture** : faite par la session (pas d'agent relecteur ni verificateur : préférence globale de Julien, pas de sous-agent sans demande). Points vus et corrigés : image glissée au lieu du légume (entrée 230), « 1 plants », « 0 emplacement libre », formulaire des emplacements trop large pour le panneau. Aucun nouveau couple texte / fond (textes `text` sur `surface` et `surface-muted`, déjà testés) ; le rond brun foncé n'est pas un texte.
234. **Version 0.11.0**, format de fichier 7.

### À vérifier par Julien (fin du lot P2)

- Le fichier du dossier Drive passe au format 7 sans perte ; les espèces ajoutées par l'ami restent sans espacement.
- Les espacements de départ (journal 219) avec l'ami, sur deux ou trois légumes qu'il connaît bien.
- Le glisser-déposer à la vraie souris, sur une planche tournée.

## Lot C · Version cadeau

235. **Plan du lot, fait le 12 décembre 2026** d'après la feuille de route (section « Lot C ») :
     - **C.1 Menu** : écrans pas finis masqués, état de la sauvegarde en bas du menu tranché ;
     - **C.2 Guide et transfert** : guide d'une page, procédure de transfert du terrain du Drive de Julien vers celui de l'ami ;
     - **C.3 Recette** : une semaine fictive sur un profil vierge, relecture avec la checklist WCAG 2.2, corrections ;
     - **C.4 Fin du lot** : version 1.0.0, liste unique « À vérifier par Julien », documents.

### Menu (étape C.1)

236. **Écrans pas finis** (décision 3 du 2 décembre) : seule la Frise est encore un écran vide (lot 6c). Elle sort du menu (`hidden` dans `src/app/navigation.ts`, liste `menuItems`) mais garde son adresse `#/frise`, qui dit « Cet écran arrive avant l'été 2027 » au lieu de « au lot 6 » : l'ami ne connaît pas les lots. Les autres écrans sont finis pour ce qu'ils montrent ; les parties à venir (bilan en barres, export Excel) n'ont aucun bouton visible.
237. **État de la sauvegarde en bas du menu : retiré** (option recommandée). La barre du haut (lot H) montre le même état, avec l'heure, « Sauvegarder maintenant » et le lien vers les réglages quand les données ne sont que dans le navigateur (R17). Deux zones `role="status"` annonçaient la même chose aux lecteurs d'écran. L'Accueil garde son encart détaillé. `DESIGN.md` (mise en page) suit.

### Guide et transfert (étape C.2)

238. **Guide d'une page** : `docs/guide.md`, en Markdown dans le dépôt (lisible sur GitHub, imprimable). Cinq étapes : Google Drive pour ordinateur, installer l'appli, choisir le dossier « Potager », noter la saison 2026, placer un premier semis (avec l'alerte de rotation). Pas de page d'aide dans l'appli (option recommandée : Julien installe avec l'ami, décision 4 ; le guide sert ensuite). Les libellés sont ceux des écrans.
239. **Transfert du terrain** : `docs/transfert-du-terrain.md`, pour Julien. Option recommandée : copier **tout le dossier Potager** (`potager.json`, `fond-de-plan-….jpg`, `sauvegardes/`) sur une clé USB, le coller dans « Mon Drive » de l'ami, puis choisir ce dossier dans une appli neuve. Écarté : partager le dossier Drive de Julien (les données de l'ami seraient chez Julien) ; « Exporter une copie » seule (elle n'emporte pas l'image du terrain). Un navigateur neuf n'a aucune modification (le catalogue de départ ne passe pas par `commit()`), donc le fichier du dossier gagne toujours. Le piège noté : modifier l'appli avant de choisir le dossier rend le navigateur plus récent ; la parade (« Restaurer depuis un fichier ») est dans la procédure.

### Recette (étape C.3)

240. **Méthode** : serveur de développement, données inventées, dossier « Potager » simulé par le stockage privé du site (OPFS, de vrais `FileSystemDirectoryHandle`) branché à la place de `showDirectoryPicker`, absent du navigateur de test. Le code de l'appli est celui de la vraie version : « Choisir le dossier », `BrowserFolder`, lecture et écriture de `potager.json` et du fond de plan.
241. **Semaine fictive, côté Julien** (dossier « Potager-julien ») : un terrain inventé (image 600 × 400 px dessinée à la volée, deux potagers A et B de trois planches), une tomate de 2026 sur A1 notée par « Ajouter une culture » (15 mai) puis terminée (30 septembre), un semis de 40 poireaux le 7 décembre, repiqué à 32 le 10, une récolte de 2,4 kg de tomates le 20 août par la saisie rapide. Tout est arrivé dans le dossier (`potager.json` de 36 Ko, `fond-de-plan-….jpg`, `sauvegardes/`).
242. **Transfert et critère de fin, côté ami** : le dossier copié tel quel (« Potager-ami »), puis le profil vidé (base, caches, service worker, stockage local) : l'appli repart sans aucun potager (`changedAt` = 0, 54 espèces de départ). En suivant le guide : « Choisir le dossier » dans les Réglages ; le plan revient avec ses deux potagers et son fond de plan (lu dans le dossier), ainsi que la culture, le lot et la récolte. Nouveau semis de 12 tomates, repiquage, « Mettre en place sur le plan », date du 15 mai 2027 : A1 devient orange hachurée et le panneau affiche « Pas de tomate ici en 2027. Des Solanacées y ont poussé en 2026. Attends 2030 pour y revenir. » **Critère de fin tenu** (sauf l'installation, voir 245).
243. **Guide corrigé d'après la recette** : la date de mise en place n'est pas dans « Ajouter une culture » mais sous le plan (« Mise en place le ») ; en décembre, elle vaut aujourd'hui, donc 2026, et une tomate replantée la même saison ne donne pas d'alerte (R2 ne compte que les saisons d'avant). Le guide dit de mettre la date prévue, au printemps.
244. **Relecture WCAG 2.2 (A et AA)** avec `CHECKLIST-WCAG22.md`, par un contrôle dans le navigateur de chaque écran (noms accessibles, cibles, titres, langue, débordement à 320 px) et la relecture du code :
     - **corrigé** : 1.4.10 (à 320 px, les Réglages débordaient : grille des cartes en `minmax(min(340px, 100%), 1fr)` ; le tableau des récoltes défile seul dans `.table-scroll`) ; 2.5.8 (curseur « Visibilité du fond » de 16 px de haut, maintenant 44 px) ;
     - **conformes** : 1.1.1 (icônes décoratives `aria-hidden`, images avec `alt`), 1.3.1 et 3.3.2 (tous les champs ont un `<label>`), 1.4.1 (planches hachurées et libellées, pas seulement colorées), 1.4.3 (test de contraste), 2.1.1 (plan au clavier : flèches, + et −), 2.4.1 (lien d'évitement), 2.4.2 (titre par écran), 2.4.7 (focus visible), 3.1.1 (`lang="fr"`), 4.1.3 (`role="status"`) ;
     - **sans objet** : médias (1.2), authentification (3.3.8), données personnelles à saisir (1.3.5), aide (3.2.6) ;
     - **écart connu, laissé** : 2.5.7, déplacer ou tourner un objet du plan demande de le glisser (les tailles et la rotation ont des champs, pas la position). Option recommandée : ne rien changer avant le gel (l'ami utilise une souris) et l'ajouter au lot « Retours » de janvier.
245. **Pas vérifiable ici, donc à vérifier par Julien** : l'installation de l'appli (le navigateur de test ne l'offre pas), le vrai dossier Drive et un profil Chrome neuf.

### Fin du lot C (étape C.4)

246. **Lot C terminé le 12 décembre 2026, version 1.0.0** (format de fichier 7 inchangé), avant le gel du 21 décembre. Contenu : Frise masquée du menu, état de la sauvegarde retiré du bas du menu, guide d'une page (`docs/guide.md`), procédure de transfert (`docs/transfert-du-terrain.md`), recette sur un profil vierge, relecture WCAG 2.2 et trois corrections. Critère de fin prouvé (entrée 242), sauf l'installation, à vérifier par Julien.
247. **Relecture** : faite par la session (pas d'agent relecteur ni verificateur, préférence globale de Julien). Aucun nouveau couple texte / fond. Les données de test (dossiers simulés et base du navigateur) sont effacées.
248. **Laissé pour plus tard** : position d'un objet du plan sans glisser (WCAG 2.5.7, entrée 244), au lot « Retours ».

### Rendu du décor (après la version 1.0.0)

249. **Décor plus illustré, demandé et validé par Julien le 12 décembre 2026** (« ça fait vraiment plat », maquette `potager-pack/maquette/rendu-decor.html`). Ombre portée vers le bas-droite, une silhouette par type d'arbre (feuillu en lobes, fruitier avec fruits, conifère en étoile, arbuste en grappe, haie bosselée), une matière par objet (toit en quatre pans avec tuiles et cheminée, abri en planches, serre vitrée, terrasse en dalles, allée en gravier, mare avec margelle, clôture à poteaux et lattes). Version d'avant : tag local `v1.0.0-avant-rendu-decor`.
250. **Ombres sans filtre ni dégradé** : copie de la silhouette décalée (`plan.shadow` à 22 %), dans la même direction quelle que soit la rotation de l'objet. Raison : svg2pdf.js ne garde pas les filtres ; l'export PDF a été vérifié avec tous les types posés.
251. **L'abri passe du gris au bois** (validé par Julien avec la maquette). Le token `plan.shed` n'est plus utilisé (gardé dans DESIGN.md et tokens.css pour ne rien casser) ; la vignette de l'abri dans la bibliothèque passe aussi en `plan.wood`. 24 tokens `plan.*` ajoutés (DESIGN.md puis tokens.css), aucun texte sur ces couleurs, donc aucun nouveau couple de contraste.

252. **Vignettes de la bibliothèque au même style que le plan** (demande de Julien, 12 décembre 2026) : chaque vignette est un petit dessin fait par les mêmes formes que le plan (`DecorThumbnail`), donc elles restent identiques si le rendu change. Une haie ou une allée montre un morceau de 3 fois sa largeur. Zone de potager et planche seule gardent leur vignette. Les règles `.decor-swatch--*` du décor dans `plan.css` ne servent plus, elles seront retirées quand `plan.css` ne sera plus en cours de modification par une autre session.

### Refonte de l'interface (après la version 1.0.0)

253. **Nouvelle interface, demandée et validée par Julien le 12 décembre 2026** (maquette `potager-pack/maquette/interface-plan.html`, direction « Clean Minimal + Botanical »). Palette : vert principal `#1B5E3B`, fond `#F5F7F2`, texte `#303A34`, bordures fines (1 px), angles moins arrondis (cartes 12 px). Le rouge `#D9534F` proposé n'est pas pris pour du texte (3,9:1 sur blanc) : « Retirer » garde `status.danger-text`. Les bordures des champs passent à `#858F87` (3:1 sur blanc, WCAG 1.4.11).
254. **Police Inter à la place de Nunito** : `@fontsource/inter` 5.3.2 (licence OFL, version figée, intégrée au build), graisses 400, 500, 600 et 700. `@fontsource/nunito` est retiré.
255. **Menu réduit par défaut** à ses icônes avec le libellé dessous (76 px), bouton « Ouvrir » / « Réduire » ; le choix est gardé dans le navigateur (`localStorage`, clé `potager.menu`). **Barre du haut** blanche sur toute la largeur : un écran peut y mettre son titre et ses commandes (`src/ui/topBarSlot.ts`, createPortal). L'écran Plan y met « Mon jardin », Aménager / Cultiver et les étapes.
256. **Écran Plan** : barre d'outils horizontale avec icônes (Sélection, Cote, Texte, Clôture ; copier, couper, coller et annuler, rétablir en icônes seules ; Tout voir ; Exporter en PDF au bout), bibliothèque en tuiles sur 3 colonnes avec les vignettes de l'entrée 252, aide en encart blanc sur le coin du plan (plus de bandeau jaune), zoom en bas à droite et échelle en bas à gauche. Sous la sélection, une barre d'actions : Pivoter de 15° (un seul objet du décor), Dupliquer (copier puis coller), Retirer du plan. Panneau d'un objet à deux onglets, Général (nom) et Dimensions (taille, rotation).
257. **Laissé de côté (gel du code le 21 décembre)** : les fonctions de la maquette qui n'existent pas encore (verrouiller, mettre devant, hauteur d'un arbre, note, onglets Apparence, Culture et Infos), les raccourcis Ctrl+Z / Ctrl+Y, et le même style pour les autres écrans (ils prennent seulement la palette et la police). Les panneaux du terrain, d'un potager et d'une planche n'ont pas encore d'onglets.

### Légumes dans les planches, retouches (après la version 1.0.0)

258. **Emplacements visibles sans découpage** (demande de Julien, 12 décembre 2026) : une planche jamais découpée montre la grille proposée par défaut (30 cm, `gridOf`) ; le premier légume posé l'enregistre dans `Bed.grid`. Les trous sont petits (on voit la terre), séparés par des lignes brun clair en pointillés.
259. **Aimantation et déplacement** : un légume glissé (depuis la bibliothèque ou depuis le plan) se cale au centre du trou libre sous le pointeur. Lâché sur un autre trou libre de sa planche, il demande « Déplacer le légume … ? » (`moveSlot`) ; hors de sa planche, il propose toujours la récolte. Pas de déplacement d'une planche à l'autre.
260. **La planche en grand sous le plan** (`BedCloseUp`) : cadre, terre, trous ; un clic sur un trou vide ouvre une fenêtre de choix du légume ; les cultures sans emplacement y sont rappelées avec leur part de planche.
261. **Photos des légumes détourées** : les 54 illustrations avaient un fond blanc opaque ; il est rendu transparent (remplissage depuis les bords, bord adouci) et le rond blanc derrière un légume du plan est retiré.
262. **Corrections** : une culture posée sur des emplacements affiche son nombre de plants au lieu d'une part de planche ; `spreadGrid` arrondit l'écart vers le bas (400 cm / 13 donnait 31 cm et une fausse alerte « dépassent de la planche ») ; le message des plants hors de la grille dit comment les retrouver.

263. **Version 1.1.0** (demande de Julien, 12 décembre 2026) : elle regroupe le rendu du décor (entrées 249 à 252), la refonte de l'interface (253 à 257) et les retouches des légumes dans les planches (258 à 262). Format de fichier 7 inchangé.

### Associations de cultures (après la version 1.1.0)

264. **Bons et mauvais voisins** (demande de Julien, 12 décembre 2026) : en mode Cultiver, un légume choisi dans la bibliothèque ou cliqué sur la planche en grand montre, à droite, ses bons voisins (à glisser comme la bibliothèque), ceux absents du catalogue par leur nom (basilic, œillet d'Inde, capucine, aneth), et ceux à tenir éloignés avec la raison. Sur la planche, deux légumes qui ne s'entendent pas sont entourés de rouge en pointillé, et la raison est écrite sous la planche ; la pose d'un mauvais voisin ajoute un avertissement au message. L'appli prévient, elle n'interdit pas (R3). Voisinage = même planche (plus simple que la distance entre plants). Table dans `src/domain/companions.ts`, par clé d'icône du catalogue de départ : une espèce ajoutée par l'ami n'a pas d'associations. Source : tables usuelles des guides de jardinage français. Pas de changement de format.

265. **Cultiver, retouches d'affichage** (demandes de Julien, 12 décembre 2026) : liste « En place » compacte (image, nom, date, trois boutons-icônes avec info-bulle) ; planche en grand tournée comme sur le plan, plus en miroir ; cases de la bibliothèque toutes de la même taille (3 colonnes, nom sur deux lignes au plus) ; en mode Cultiver, la page tient dans l'écran : le panneau de droite défile seul et se replie (« Replier », bande pour le déplier), et la planche choisie se déplie sous le plan, qui rétrécit d'autant. Sous 900 px de large, la page reprend son défilement normal.

### Frise (Gantt) et Calendrier, avancés avant Noël

266. **Lots 6c et 6e avancés** (demande de Julien, 12 décembre 2026 : « fais le Gantt et le calendrier avant Noël ») : l'écran `#/frise` sort du menu caché, sous le nom « Calendrier », avec deux vues. **Frise** : une ligne par culture sur l'année (pépinière hachurée, en place, récoltes en foncé, aux couleurs de la famille), le repère de fin des gelées (R16, réglage existant) et le trait du jour, année précédente et suivante. **Calendrier** : les étapes datées (semis, repiquage, mise en place, récolte, fin) par année (un point par jour), trimestre, mois ou semaine ; un clic sur un jour ouvre le mois ou la semaine. Tout est calculé à partir des données existantes (`src/domain/timeline.ts`) : pas de changement de format. Laissé de côté : la « conservation » (aucune date de stockage dans le fichier) et les périodes de semis conseillées, qui restent au lot S (janvier).

267. **Pictos en couleur et fiche légume en panneau** (demandes de Julien, 12 décembre 2026, deux sessions publiées ensemble car elles touchent les mêmes fichiers du catalogue) : pictos dessinés pour le dépôt (`src/assets/pictos.tsx`, libres de droits) dans le menu, les titres d'écran, les compteurs de l'Accueil, les étapes du plan et les filtres de Semis, le mot toujours à côté ; photo du légume dans Rotations (vue Cultures) et Récoltes. Le catalogue ouvre la fiche d'un légume dans un panneau latéral (`?fiche=<id>`, `PlantDrawer`, `PlantSheet`) ; `#/catalogue/<id>` montre la même fiche en page.

268. **Retour aux icônes au trait et périodes par légume dans la Frise** (demandes de Julien, 12 décembre 2026 : « je préfère les anciennes icônes au look logiciel professionnel » ; dans le Gantt, en sélectionnant un légume, voir ses périodes). Les pictos en couleur de l'entrée 267 sont retirés (`pictos.tsx` supprimé) : le menu reprend les icônes au trait, et chaque titre d'écran, Calendrier compris, porte l'icône de son écran. La photo des légumes dans Rotations et Récoltes et la fiche en panneau restent. Frise : une liste « Légume » (ou un clic sur le nom d'une culture) montre quatre lignes, « Faire germer la graine » (sous abri, au chaud), « Faire les semis » (dehors), « Planter en pleine terre » et « Récolte », par mois, puis seulement les cultures de ce légume. Périodes des 54 espèces de départ dans `src/domain/growingPeriods.ts`, valeurs usuelles des calendriers de semis pour la Belgique, sans changement de format ; rien pour une espèce ajoutée. Cela avance une partie du lot S (périodes de semis).

269. **Périodes conseillées : une ligne par légume, plusieurs légumes** (demande de Julien, 12 décembre 2026 : « 1 légume = une ligne », pour en choisir plusieurs). La liste devient « Ajouter un légume » ; un clic sur le nom d'une culture l'ajoute aussi, « Retirer » l'enlève, « Voir tous les légumes » vide le choix (adresse `?legume=a,b`). Sur chaque ligne, les quatre périodes sont quatre fines bandes superposées, dans l'ordre de la légende (germer, semer, planter, récolter), chacune avec son motif : elles se chevauchent souvent (laitue, poireau), une seule bande les cacherait.

270. **Page d'installation** (demande de Julien, 26 décembre 2026) : `/potager/installer/`, l'adresse à envoyer pour installer l'appli. Page statique hors de React (`installer/index.html`, `src/install/`), avec les mêmes tokens. Le bouton « Installer sur ce PC » utilise `beforeinstallprompt` (Chrome, Edge) ; sans lui, un message dit quoi faire. La capture montre un jardin inventé. Un navigateur qui a déjà ouvert l'appli affiche l'Accueil à cette adresse, jusqu'à la mise à jour de l'appli (service worker).

271. **Banderole rouge sans dossier de sauvegarde** (demande de Julien, 28 décembre 2026 : l'ami a perdu une soirée de saisie, faute d'avoir choisi un dossier). `src/app/NoFolderBanner.tsx`, en haut de tous les écrans, visible au défilement, sans bouton pour la fermer. « Choisir le dossier » ouvre directement la fenêtre de choix. Elle s'affiche aussi si le navigateur ne sait pas écrire dans un dossier. Nouveau token `status.danger-strong`. Elle ne s'affiche pas quand un dossier est choisi mais que son accès reste à autoriser.
272. **Banderole rouge aussi quand l'accès au dossier est à autoriser** (accord de Julien, 28 décembre 2026 ; remplace la dernière phrase de l'entrée 271). Après un redémarrage, rien n'est écrit dans le dossier avant « Autoriser l'accès » : la banderole le dit et porte ce bouton.

273. **« Quand semer » : le calendrier de tous les légumes** (demande de l'ami, transmise par Julien, 28 décembre 2026 : le Gantt n'est pas lisible, et il faut planter un légume pour le voir). L'écran Calendrier s'ouvre sur « Quand semer » : les légumes du catalogue, tous affichés sans rien planter, sur les douze mois. Une couleur par action (semis intérieur, semis extérieur, plantation, récolte), son nom dans la barre, à la place des bandes de 8 px à motifs de l'entrée 269. Boutons pour ne montrer qu'une action ; « Comparer » garde le choix de plusieurs légumes. La Frise devient « Mes cultures », avec les mêmes couleurs et le nom dans les barres. Nouveaux tokens `action.*`. Les périodes sont celles de l'entrée 268, inchangées. Elles restent à sourcer et à rendre modifiables (lot S).

274. **« Meilleurs moments » dans la fiche d'un légume** (demande de Julien, 28 décembre 2026) : un mini Gantt en tête de fiche, une ligne par action, avec les mois écrits en toutes lettres.

### Lot S · Calendrier des semis (28 décembre 2026)

275. **Périodes sourcées pour la Belgique** : les périodes de l'entrée 268 sont remplacées. Source principale : le calendrier des semis de Cycle en Terre (semencier bio belge, 2022). Compléments : Vegiwise (Liège), Nature & Progrès Belgique (récoltes), COMPO Belgique, Landbouwleven (patate douce), RTBF et L'Avenir (fraisier, cresson). On ne reprend que les mois et le lien ; les sources s'affichent dans la fiche plante. Un demi-mois compte pour un mois entier. Un semis absent des sources est retiré.
276. **Cinquième action, « Semis sous abri »** (serre ou châssis, sans chauffage), avec sa couleur `action.cover`. Les sources donnent une seule période pour tous les semis protégés. Choix fait ici, pas dans les sources : « intérieur » pour les légumes frileux (tomate, poivron, aubergine), « sous abri » pour les rustiques (poireau, oignon, choux).
277. **Ce qui reste sans source belge** : la ciboule, pour tout. La plantation seule : chou-fleur, brocoli, chou de Bruxelles, chou de Milan, chou-rave, chou chinois, céleri branche, fenouil, persil, laitue, chicorée, maïs doux, topinambour, asperge. La mise en germination de la patate douce. Ces mois gardent la valeur usuelle précédente et la fiche le dit. Par assimilation : chou rouge d'après « chou cabus », mizuna et moutarde d'après « salade asiatique », courges d'après « courge / courgette ». Pour le cresson, la source parle du cresson alénois, alors que la fiche porte le nom latin du cresson de fontaine : à trancher.
278. **Périodes modifiables** : dans « Meilleurs moments », « Modifier les périodes » ouvre douze mois à cocher par action. « Revenir aux périodes conseillées » annule tout. Une espèce ajoutée par le jardinier part sans période et peut en recevoir. « Meilleurs moments », « Quand semer » et « Ce mois-ci » lisent tous les périodes modifiées.
279. **Format de fichier 8** : `Species.periods`, `null` = périodes conseillées. Seul ce que le jardinier change est enregistré : une correction future du calendrier profitera aux autres fiches. Migration 7 → 8 (`speciesV8`), la même pour le fichier et le navigateur. Vérifiée par des tests et dans le navigateur, avec une base au format 7 : 55 espèces, aucune valeur perdue.
280. **« Ce mois-ci » sur l'Accueil**, sous « À faire bientôt » : c'est le premier écran ouvert, et l'écran Semis parle des lots déjà semés. Quatre listes : semer à l'intérieur, sous abri, dehors, planter. Un légume ouvre sa fiche. La vue suit la date du jour.
281. **Version 1.2.0**. Critère vérifié par un test et dans le navigateur, à la date du 10 février 2027 : poireau et oignon proposés sous abri, tomate seulement à l'intérieur.

282. **Banderole rouge aussi quand l'enregistrement échoue** (accord de Julien, 28 décembre 2026 : « Oui, ajoute-la » ; complète 271 et 272). Constat : la barre du haut disait « Enregistrement en échec », sans banderole. Cause probable, non prouvée : dossier déplacé, renommé ou supprimé. Deux actions : « Réessayer » et « Choisir le dossier ». La banderole reste pendant les nouveaux essais (toutes les 30 s) et part à la première sauvegarde réussie (`src/app/saveError.ts`). La logique de sauvegarde ne change pas : un `potager.json` déjà présent dans le dossier choisi est toujours copié avant d'être remplacé.

283. **Changer la date de plantation** (demande de Julien, 28 décembre 2026) : une icône calendrier dans la liste « En place » d'une planche. La date doit être réelle, pas après la fin ni la première récolte, pas avant le semis du lot (`startDateError`). **Une date après aujourd'hui est refusée** : « En place » ne montre que les cultures commencées, la culture disparaîtrait de la liste sans pouvoir être corrigée. L'ajout d'une culture, lui, accepte toujours une date future, pour préparer le printemps (guide, étape 5) : une telle culture ne peut donc pas encore changer de date avant son jour. Rotations et historique se calculent sur la date : ils suivent, même si l'année change.

284. **« Mes cultures » au format de « Quand semer »** (demande de Julien, 28 décembre 2026 : « le calendrier gantt "quand semer" est impeccable »). Les deux vues partagent leur tableau, leurs filtres et leurs barres (`src/features/timeline/YearTable.tsx`). Avec douze colonnes égales, une date se place selon son mois et son jour (`src/domain/yearLayout.ts`). Une barre trop courte pour son mot l'écrit à côté, sans sortir du tableau en décembre ; sans place libre, elle prend sa propre ligne. L'aspect de « Quand semer » ne change pas. **Version 1.2.1**, avec les entrées 282 et 283.

285. **Alertes fines, planche toujours visible** (demande de Julien, 28 décembre 2026). Cause : dans la planche en grand, le dessin était le seul élément à pouvoir rétrécir ; l'alerte de voisinage le réduisait à 0 px. Il garde maintenant sa hauteur (120 à 190 px selon l'écran). Banderole rouge et bandeaux : texte de 13 px, boutons de 32 px avec une zone cliquable de 44 px. Sous la banderole rouge, la barre du haut ne répète plus l'état de la sauvegarde. **Version 1.2.2**.

286. **Cultures prévues** (accord de Julien, 28 décembre 2026 : « Oui, ajoute-le » ; lève la limite de l'entrée 283). Une culture datée d'après aujourd'hui est rangée dans « Prévu », sous « En place », avec deux actions : changer la date, supprimer. « Changer la date de plantation » accepte une date future, dans les deux listes. Le jour venu, la culture passe d'elle-même dans « En place ». Corrigé aussi : l'historique d'une planche dit « prévu le », « Mes cultures » montre seulement le jour prévu avec le mot « Prévu », et Rotations ne dit plus « en place depuis » pour une vivace prévue. Laissé tel quel : un lot placé en entier à une date future est « Mis en place » dans Semis ; les emplacements d'une culture reportée redeviennent libres sur le plan, si bien que deux cultures peuvent finir au même endroit. **Version 1.2.3**.

287. **Excel : modèle à remplir, import et export** (demande de Julien, 28 décembre 2026 : l'ami a tout noté à la main et veut passer par Excel). Carte « Excel » des Réglages. Un seul format de classeur : feuilles « Mode d'emploi », « Plantations », « Récoltes » et « Listes ». Le modèle est créé par l'appli, avec les planches du plan et les légumes du catalogue en listes déroulantes. L'import montre d'abord ce qu'il ajoute et les lignes à corriger, avec leur numéro.
    - Il ajoute, sans rien effacer. Une ligne déjà présente est laissée de côté ; seule une date de fin manquante est complétée. Les bonnes lignes entrent même si d'autres sont à corriger.
    - Une copie `avant-import` est faite avant chaque import, comme pour une restauration.
    - Origine vide : « Plants achetés ». Place prise vide : planche entière. Une culture non vivace de plus d'un an sans date de fin est signalée.
    - Les lots de semis (écran Semis) ne passent pas par l'import.
    - L'export Excel prévu au lot 5b est donc fait ; il reste le bilan en barres. Dépendance ajoutée : ExcelJS 4.4.0 (MIT), chargée seulement à l'usage. Format de fichier 8 inchangé. **Version 1.3.0**.

### À vérifier par Julien (liste unique, remplace celles des lots 4 à P2)

Sur son PC, avec le vrai dossier Drive, après la mise à jour vers 1.2.0.

**Données et sauvegarde**
- L'appli s'ouvre sans erreur ; `potager.json` passe au format 8 sans perte (préférences avec `openedSeason`, espèces ajoutées par l'ami sans espacement ni période).
- « Sauvegarder maintenant » met à jour la date et l'heure en haut à droite, et `potager.json` change dans Drive.
- Renommer un instant le dossier Potager dans Drive : la banderole rouge s'affiche, puis disparaît après « Réessayer » une fois le nom remis.
- Une récolte saisie arrive dans `potager.json` (table `harvests`).
- Laisser l'appli ouverte après minuit : la date change sans recharger.

**Remise (lot C)**
- Le transfert du terrain (`docs/transfert-du-terrain.md`) sur un **profil Chrome neuf** : dossier collé dans Drive, « Choisir le dossier », plan et fond de plan retrouvés.
- L'installation de l'appli depuis la barre d'adresse (icône « Installer »), puis son ouverture hors ligne.
- Le guide (`docs/guide.md`) relu une fois, en le suivant.

**Plan et cultures, avec le vrai terrain**
- Un semis, un repiquage, puis « Mettre en place sur le plan » sur une planche du vrai terrain ; une culture de 2026 notée de mémoire puis terminée apparaît dans l'historique de la planche et dans Rotations.
- Rotations reste lisible avec les quatre potagers (filtre « Potager ») ; l'aperçu de l'Accueil aussi (taille des codes, cadrage).
- « Ouvrir la saison 2027 » liste les vivaces et les cultures d'hiver de l'ami, et Rotations montre 2027 en cours. **À faire après la saisie de la saison 2026, et pas avant le 25 décembre si l'ami veut le faire lui-même.**
- L'export PDF montre une clôture.
- À la vraie souris : la rotation par pas de 15° avec Maj ; le glisser-déposer d'un légume sur une planche tournée.

**Écrans et saisie**
- Excel : télécharger le modèle avec les vraies planches, remplir quelques lignes des notes de l'ami, importer.
- Saisie des récoltes au clavier dans Chrome ou Edge : Tab après la date va sur la culture, Maj+Tab revient sur le jour, Entrée ajoute la ligne.
- L'Accueil reste lisible avec quatre compteurs à la largeur de son écran.

**Avec l'ami, après la remise**
- Les espacements de départ (entrée 219) sur deux ou trois légumes qu'il connaît bien.
- Les périodes de semis et de plantation (entrées 275 à 277) des légumes qu'il cultive, d'abord celles notées « usuel » ; il corrige dans la fiche.
- Le cresson qu'il cultive : alénois ou de fontaine.
