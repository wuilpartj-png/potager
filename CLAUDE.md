# CLAUDE.md – Mon potager

Instructions pour Claude Code sur ce dépôt. À lire avant toute modification.

## Le projet

Appli de gestion de potager pour un ami de Julien (le développeur) : semis, repiquages, plan du terrain avec historique pour les rotations, récoltes. Une seule personne l'utilise, sur son PC, le soir, dans Chrome ou Edge.

- Appli web statique et installable (PWA), **sans serveur**, publiée sur GitHub Pages : https://wuilpartj-png.github.io/potager/
- Données : IndexedDB (Dexie) plus un fichier `potager.json` dans un dossier « Potager » de Google Drive pour ordinateur (API File System Access). En place depuis le lot 1 (`src/data/`).
- Dépôt **public** : le code est public, les données restent chez l'ami.

## Documents de référence (dans l'ordre d'autorité)

1. `docs/cahier-des-charges.md` : fonctions, règles R1 à R17, modèle de données, architecture, lots. Il fait foi. L'original est en ligne : https://claude.ai/artifact/BKzti3hmBr99wknPgzpf2q
2. `docs/DESIGN.md` : il fait foi pour le visuel (couleurs, typographie, composants, contrastes, ton des textes).
3. La maquette (14 écrans, style C « Potager illustré ») : modèle pour la disposition et les textes. Si elle diffère du DESIGN.md, le DESIGN.md gagne. Des captures et le HTML de chaque écran sont dans le pack de reprise (`maquette/`), et en ligne : https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4
4. `docs/journal.md` : les décisions déjà prises. **Ajoute une entrée pour chaque nouvelle décision.**
5. La feuille de route (`F:\DOCUMENTS\claude code\Mon Potager\potager-pack\FEUILLE-DE-ROUTE.md`, hors du dépôt) : l'ordre des lots, les échéances (remise à l'ami le 25 décembre 2026, code gelé le 21) et la méthode d'enchaînement. Résumé dans le journal (entrées 108 à 111).

## Commandes

```bash
npm install
npm run dev        # serveur de développement (le service worker n'y est pas actif)
npm run check      # contrôle TypeScript + tests : doit passer avant chaque commit
npm run build      # version publiable dans dist/
npm run preview    # sert dist/ : à utiliser pour tester le hors ligne et l'installation
```

Node 22.13 minimum (pdf.js). Un envoi sur `main` publie automatiquement (`.github/workflows/deploy.yml` : typecheck, tests, build, GitHub Pages).

## Pile technique (versions figées, sans `^`)

React 19.3, React Router 8.5 (mode hash), TypeScript 7.0, Vite 8.4, vite-plugin-pwa 2.0, Vitest 5.1, @fontsource/inter 5.3 (depuis la refonte de l'interface, journal 254), Dexie 4.4 (lot 1), fake-indexeddb 6.2 (tests seulement), pdfjs-dist 6.5.438, jsPDF 4.2.1 et svg2pdf.js 2.9.0 (lot 3, chargés seulement quand on en a besoin). CSS avec variables, **pas de Tailwind**. Toutes les bibliothèques et la police sont intégrées au build : **aucun CDN**, aucun appel réseau à l'exécution.

ExcelJS 4.4.0 (journal 287), chargé seulement pour l'import et l'export Excel. Toute nouvelle dépendance : version figée, licence libre, notée dans le journal.

## Architecture

```
src/
├─ app/          démarrage, navigation (router.tsx, navigation.ts), mise en page, service worker
├─ domain/       objets et règles métier (R1 à R17) + leurs tests ; aucune dépendance à React ni à Dexie
├─ data/         base Dexie, schéma, migrations, fichier du dossier Drive, copies
├─ plan-engine/  moteur de plan repris de l'appli « Plan du verger » ; ne connaît rien du potager
├─ features/     un dossier par écran : home, plan, sowing, harvests, rotations, timeline, crops, settings, onboarding
├─ ui/           composants communs, tokens.css, base.css, icônes, test de contraste
├─ install/      page d'installation (`installer/index.html`, publiée sur `/potager/installer/`), hors de React
└─ assets/       symboles vus du dessus, icônes des légumes
```

Chaque couche n'utilise que celles du dessous : les écrans ne touchent jamais directement la base ; le moteur de plan ne connaît pas le potager.

Routes (hash) : `#/`, `#/plan`, `#/semis`, `#/recoltes`, `#/rotations`, `#/frise`, `#/catalogue`, `#/reglages`. Elles sont définies dans `src/app/router.tsx` et `src/app/navigation.ts`, qui doivent rester alignés.

## Règles de travail

1. **Enchaîne sans attendre d'accord** (décision de Julien du 2 décembre 2026 : « je préfère que tu enchaines pour ce projet. Mon objectif est d'avoir une application fonctionnelle. »). Une session par lot. Pour chaque choix, prends l'option recommandée, note-la dans `docs/journal.md` et continue. Arrête-toi pour demander **seulement** en cas de risque de donnée personnelle dans le dépôt, d'action irréversible hors du dépôt, ou de critère de fin impossible à tenir. Ce qui demande le PC de Julien (Drive réel, terrain de l'ami) va dans le journal, rubrique « À vérifier par Julien », et ne bloque pas le lot. Si tu présentes des choix à Julien, numérote les points et les options (1.a, 1.b…).
2. **Reprends Julien** s'il se trompe ou s'il est flou.
3. **Ne pas anticiper les lots suivants** : l'ordre et le contenu des lots sont ceux de la feuille de route.
4. **Un commit par étape terminée**, message clair en anglais, préfixé `Lot N · `. `npm run check` doit passer. Envoie sur GitHub à la fin de chaque étape.
5. **Aucune donnée personnelle dans le dépôt** : ni adresse, ni plan du terrain, ni capture Google Maps, ni nom de l'ami, y compris dans les exemples et les tests. Les données d'exemple sont inventées. Le `.gitignore` bloque `potager.json`, `fond-de-plan.*` et `sauvegardes/`.
6. **Auteur des commits** : `wuilpartj-png <wuilpartj-png@users.noreply.github.com>` (pas d'e-mail personnel dans l'historique public).
7. **Code et noms de fichiers en anglais ; interface et documents en français**, au tutoiement, sans emoji, sans point d'exclamation dans les messages système.
8. **À la fin de chaque lot** : bilan court, mise à jour de `docs/journal.md`, version publiée et vérifiée.

## Règles d'interface (résumé du DESIGN.md)

- Utilise toujours les variables de `src/ui/tokens.css` (`var(--color-primary)`, `font: var(--font-h2)`…), jamais de couleur en dur. Si un token manque : modifie d'abord `docs/DESIGN.md`, puis `tokens.css`.
- **Contraste ≥ 4,5:1** pour tout texte. Tout nouveau couple texte/fond est ajouté à `src/ui/contrast.test.ts`. Pas de texte blanc sur `#E8742A` ni sur `#2E9C46` (utiliser `accent-strong` et `status-ok-strong`).
- Une seule action orange (`button-accent`) par écran. Boutons et zones cliquables d'au moins 44 px de haut. Rien sous 12 px.
- Un état ne repose jamais sur la couleur seule (hachures, icône ou mot en plus).
- Interface plate : pas d'ombre, pas de dégradé, pas de carte à bordure gauche colorée.
- Chaque famille botanique a sa couleur, la même partout (catalogue, plan, rotations, frise).
- Textes : phrases courtes (moins de 20 mots), boutons à l'infinitif (« Ajouter une récolte »), majuscule au premier mot seulement, nombres à la française (« 1,8 kg »). L'appli prévient, elle n'interdit jamais (règle R3).
- Accessibilité : vrais `<button>`, `<a>`, `<label>` ; focus visible ; `prefers-reduced-motion` respecté.

## Points d'attention connus

- **Mise à jour en mode « prompt »** (lot 1) : une nouvelle version attend ; le bandeau « Une nouvelle version de l'appli est prête » la lance au clic (`src/app/UpdateBanner.tsx`). `clientsClaim: true` est mis explicitement dans `vite.config.ts` : ne pas le retirer, sinon l'appli ne s'ouvre plus hors ligne après la première visite. Ne pas remettre `skipWaiting: true` : la page se rechargerait au milieu d'une saisie.
- **Toute écriture de données passe par `DataStore.commit()`** (`src/data/store.ts`) : c'est ce qui note la date du changement et déclenche l'écriture de `potager.json` 3 s plus tard. Les écrans utilisent `src/data/index.ts`, jamais la base directement.
- **Format de `potager.json` versionné** (`src/data/fileFormat.ts`, version 8 depuis le lot S) : tout changement de forme des données = nouvelle version, migration dans `MIGRATIONS` et test. La base du navigateur (`db.ts`) suit avec sa propre version et la même migration.
- **Catalogue de départ** (`src/domain/catalog.ts`, lot 2) : identifiants fixes. `DataStore.ensureDefaults()` ajoute ce qui manque, sans toucher à l'existant et **sans passer par `commit()`**. Ainsi, un navigateur neuf ne paraît jamais plus récent que le fichier du dossier. Ne pas le changer en modification ordinaire. Si la suppression d'espèces arrive, retenir les espèces de départ supprimées (sinon elles reviennent).
- **Couleurs de famille** : classe `family family--<colorKey>` (`src/ui/families.css`), puis `var(--family-surface)`, `var(--family-text)`, `var(--family-bar)`. Une nouvelle famille demande ses trois couleurs dans DESIGN.md puis `tokens.css` : le test de contraste échoue sinon. Au démarrage, la date `changedAt` du fichier est comparée à celle du navigateur : la plus récente gagne, et ce qui est remplacé est d'abord copié dans `sauvegardes/`.
- **Écriture dans le dossier Drive** : vérifiée le 1er décembre 2026 sur le PC de Julien avec Google Drive pour ordinateur (mode « streaming », dossier dans « Mon Drive »). Les écritures, les copies et la restauration marchent, et Drive les envoie en ligne. Si un autre PC pose problème : mode « miroir » de Drive, ou export manuel (« Exporter une copie »).
- **Moteur de plan** (`src/plan-engine/`, lot 3) : réécrit d'après l'appli « Plan du verger » de Julien, une page HTML gardée hors du dépôt (`F:\DOCUMENTS\claude code\Mon Potager\plan-du-verger`). Elle contient son adresse et son terrain : **rien n'en est copié**. Le plan compte en **mètres** : une épaisseur ou une taille fixe à l'écran se multiplie par `px` (mètres par pixel, fourni par le canevas), ou utilise `vector-effect: non-scaling-stroke`. Un CSS en `px` y fait des mètres.
- **Modifications du plan** : toujours par `PlanHistory.change()` (`src/data/planData.ts`), pour qu'« Annuler » marche. Une opération à la fois : deux modifications rapides ne se mélangent pas.
- **Édition du plan** (lot P1) : sélection, copier / coller, déplacement, rotation et retrait d'un groupe sont des fonctions pures de `src/domain/planEdit.ts` ; `editPlan()` (`src/data/index.ts`) les applique au plan relu dans la base, en une seule modification. Les lignes aimantées sont dans `src/plan-engine/snapping.ts`. Rectangle de sélection : Maj+glisser sur un vide (glisser sans Maj déplace le plan). Le presse-papiers est en mémoire. Une copie de planche n'a pas d'historique. Les poignées passent leurs touches (Maj, Alt) par `DragHandler.move(p, keys)`.
- **Légumes dans les planches** (lot P2, format 7) : emplacements d'une planche dans `Bed.grid` (rangs le long de la planche, centrés), plants posés dans `Planting.slots` (numéros d'emplacement). Calculs purs dans `src/domain/bedSlots.ts` ; écritures `placeInSlots` et `harvestSlot` (`src/data/cropData.ts`). Espacement par espèce (`plantSpacing`, `rowSpacing`, `spacingSource`, en cm). Les images des pictogrammes ont `draggable={false}` : sans cela, le glisser part de l'image et la planche ne reçoit rien.
- **Périodes de semis** (lot S, format 8) : périodes conseillées et sources dans `src/domain/growingPeriods.ts` ; `Species.periods` ne garde que les modifications du jardinier (`null` = conseillées). Les écrans passent par `growingPeriods(species)` et `monthActions(species, mois)`, jamais par la table. Un mois sans source belge est noté `?` : ne pas inventer de source.
- **Clôture** (lot P1, format 6) : objet du décor `fence`, forme `polyline` aux points relatifs au centre, avant rotation.
- **Fond de plan** : un fichier `fond-de-plan-AAAA-MM-JJ-HHMM.jpg` dans le dossier Potager (nouveau nom à chaque import), plus une copie dans le navigateur. `potager.json` n'en garde que le nom.
- **Export PDF** : svg2pdf.js ne lit pas le CSS. `printableSvg()` recopie les styles de l'écran en attributs et met les textes en Helvetica, normal ou gras (une autre graisse fait retomber sur Times).
- **Planches (R5, R13)** : une planche n'est jamais effacée, seulement archivée (`archived`). Redécouper un potager archive ses planches, et chaque nouvelle planche reprend l'historique de celles qu'elle recouvre (`replacesBedIds`).
- **Accueil** (lot 6a) : les calculs sont dans `src/domain/home.ts` (lots à repiquer et prêts à planter, cultures en place à une date). Le compteur des récoltes et « Dernières récoltes » y sont depuis le lot 5a.
- **Récoltes** (lot 5a) : règles dans `src/domain/harvest.ts` (R11 : cultures en place à la date, par `homeSummary` ; R12 : unité déduite de la dernière récolte enregistrée de l'espèce, sans champ dans le fichier ; grammes ajoutés aux kilos, pièces et bottes à part). Écritures dans `src/data/harvestData.ts`. La saisie rapide (`src/features/harvests/QuickEntry.tsx`) corrige deux arrêts du champ date de Chrome au clavier (Tab, Maj+Tab) : ne pas les retirer.
- **Excel** (journal 287) : `src/domain/excelImport.ts` décide ce que chaque ligne ajoute (fonctions pures), `src/data/excelFile.ts` lit et écrit le classeur, `src/data/excelData.ts` enregistre en un seul `commit()`. Modèle, export et import partagent les mêmes colonnes. Un import n'efface rien et peut être refait.
- **Saison** (lot 6b, R15) : la saison en cours est `currentSeason(openedSeason, aujourd'hui)` (`src/domain/season.ts`, hook `useCurrentSeason`). « Ouvrir la saison » (Réglages) enregistre `openedSeason` et termine le 31 décembre les cultures décochées ; les autres continuent d'elles-mêmes (une culture sans date de fin compte jusqu'à la saison en cours). Rotations et le mode Cultiver suivent la saison ouverte ; Semis, Récoltes et Accueil restent sur la date du jour.
- **Barre du haut** (lot H) : `src/app/TopBar.tsx`. Depuis le lot C, c'est le seul état de la sauvegarde du cadre (plus rien en bas du menu) ; l'Accueil garde son encart. Saison astronomique (dates fixes) dans `src/domain/astronomicalSeason.ts`, distincte de la saison du jardin (R7). L'animation suit `SyncStatus.saving` (fichier lu ou écrit) et `pending`.
- **Test instable** : `src/data/sync.test.ts` (« once for several quick changes ») échoue parfois, selon le minutage. Relancer ; à corriger avec une horloge simulée.
- **Écrans pas finis** (lot C) : `hidden: true` dans `navItems` les retire du menu (`menuItems`) sans retirer la route. Plus aucun écran caché depuis la Frise et le Calendrier (journal 266).
- **Recette sans Drive** (lot C) : le navigateur de Claude n'a pas `showDirectoryPicker`. On le remplace par un dossier du stockage privé du site (`navigator.storage.getDirectory()`), puis `folderSync.setDisconnected('no-folder')` et « Choisir le dossier » (journal 240).
- Le service worker n'est pas actif avec `npm run dev` : tester l'installation et le hors ligne avec `npm run build && npm run preview`.

## État

- **Lot 0 · Socle** : terminé et publié le 30 novembre 2026 (voir `docs/journal.md`).
- **Lot 1 · Données et sauvegarde** : terminé et publié le 1er décembre 2026 (version 0.2.0). Critère de fin vérifié sur le PC de Julien avec Google Drive.
- **Lot 2 · Catalogue** : terminé et publié le 1er décembre 2026 (version 0.3.1). Il comprend le catalogue de départ (11 familles, 51 espèces), l'écran Catalogue, la fiche plante, et l'ajout et la modification d'espèces et de variétés. Critère vérifié : l'ami confirme que toutes ses espèces sont dans le catalogue. Asperge, pourpiers et patate douce sont laissés de côté (familles sans délai sourcé).
- **Lot 3 · Plan, mode Aménager** : terminé et publié le 1er décembre 2026 (version 0.4.0, format de fichier 3). Il comprend le fond de plan et son calage, le contour mesuré, le décor, les cotes, les potagers et leur découpage en planches, et l'export PDF. Critère vérifié le 2 décembre 2026 sur le PC de Julien : le terrain de l'ami dessiné à l'échelle sur sa capture, avec ses quatre potagers.
- **Lot 4 · Cultiver et rotations** : terminé et publié le 2 décembre 2026 (version 0.5.0, format de fichier 4). Il comprend les lots de semis (écran Semis : repiquage, pertes, notes), le plan en mode Cultiver (ajout d'une culture depuis un lot, en semis direct ou en plants achetés, planches vertes ou orange hachurées, alerte détaillée, « Planter quand même »), la fiche d'une planche (fin de culture, historique) et l'écran Rotations. Critère vérifié par un test et dans le navigateur : une tomate sur une planche qui a porté une Solanacée il y a moins de 4 ans donne l'alerte. Points à vérifier sur le PC de Julien : journal, fin du lot 4.
- **Lot 6a · Accueil** : terminé et publié le 2 décembre 2026 (version 0.6.0, format de fichier 4 inchangé). Il comprend les compteurs, « À faire bientôt » (lots à repiquer et prêts à planter, avec « Repiquer » et « Mettre en place »), les cultures en place avec un aperçu du potager aux couleurs des familles, et l'état de la sauvegarde. Les calculs sont dans `src/domain/home.ts`. « Dernières récoltes » attend le lot 5a. Critère vérifié par un test et dans le navigateur : avec des données de test, l'Accueil montre les plants à repiquer et les cultures en place. Points à vérifier sur le PC de Julien : journal, fin du lot 6a.
- **Lot 5a · Saisie des récoltes** : terminé et publié le 2 décembre 2026 (version 0.7.0, format de fichier 4 inchangé). Il comprend l'écran Récoltes (saisie rapide au clavier, tableau filtrable par culture, planche et mois, suppression), la récolte depuis la fiche d'une planche, le compteur des récoltes et « Dernières récoltes » sur l'Accueil, et la carte « Dans ton jardin » de la fiche plante. Critère vérifié par un test et dans le navigateur : une semaine de récoltes de test saisie au clavier seul, puis filtrée par espèce. Vérification indépendante par agent pas faite (agents refusés par les permissions, journal entrée 164). Points à vérifier sur le PC de Julien : journal, fin du lot 5a.
- **Lot 6b · Ouverture de saison** : terminé et publié le 12 décembre 2026 (version 0.8.0, format de fichier 5). Il comprend la carte « Saison » des réglages (« Ouvrir la saison », cultures reconduites à cocher), la saison ouverte suivie par Rotations et le mode Cultiver, et la saison précédente consultable. Critère vérifié par un test et dans le navigateur : avec une saison 2026 de test, ouvrir 2027 reconduit l'ail planté en octobre et les fraisiers, et une tomate en 2027 sur une planche de Solanacées de 2026 donne l'alerte. Points à vérifier sur le PC de Julien : journal, fin du lot 6b.
- **Lot P1 · Plan : édition** : terminé et publié le 12 décembre 2026 (version 0.9.0, format de fichier 6). Il comprend, en mode Aménager, la sélection multiple (Maj+clic, Maj+glisser), copier / couper / coller (boutons et Ctrl+C / X / V), les poignées pour déplacer et faire pivoter (Maj : pas de 15°), les lignes de construction aimantées (Alt les coupe) et l'outil Clôture. Critère vérifié dans le navigateur : deux arbres copiés, collés, alignés sur la maison par une ligne aimantée, tournés de 45°, une clôture de trois segments, tout encore là après rechargement. Points à vérifier sur le PC de Julien : journal, fin du lot P1.
- **Lot H · Barre du haut** : terminé et publié le 12 décembre 2026 (version 0.10.0, format de fichier 6 inchangé). Il comprend, en haut à droite de chaque écran, la saison astronomique et la date du jour (mise à jour à minuit), l'état de la sauvegarde (« Sauvé le 12/12 à 15:04 ») avec « Sauvegarder maintenant », l'animation pendant l'enregistrement (immobile avec `prefers-reduced-motion`) et, sans dossier, un lien vers les réglages. Pas de météo. Critère vérifié par des tests et dans le navigateur (dossier en mémoire). Points à vérifier sur le PC de Julien : journal, fin du lot H.
- **Lot P2 · Plan : légumes dans les planches** : terminé et publié le 12 décembre 2026 (version 0.11.0, format de fichier 7). Il comprend, en mode Cultiver, la bibliothèque des légumes, les emplacements d'une planche (ronds brun foncé, rangs, plants par rang et écarts réglables, proposés d'après l'espèce), la pose par glisser-déposer ou « Placer 10 plants de laitue », les légumes dessinés sur le plan, et la récolte en glissant un légume hors de sa planche. L'espacement des 54 espèces est dans la fiche plante. Critère vérifié dans le navigateur. Points à vérifier sur le PC de Julien : journal, fin du lot P2.
- **Lot C · Version cadeau** : terminé et publié le 12 décembre 2026 (**version 1.0.0**, format de fichier 7 inchangé). Il comprend la Frise masquée du menu (`hidden` dans `navigation.ts`), l'état de la sauvegarde retiré du bas du menu (la barre du haut le montre), le guide d'une page (`docs/guide.md`), la procédure de transfert du terrain (`docs/transfert-du-terrain.md`), la recette sur un profil vierge et la relecture WCAG 2.2. Critère vérifié dans le navigateur avec un dossier simulé : plan et fond de plan retrouvés, semis placé, alerte de rotation. Une seule liste « À vérifier par Julien » est à la fin du journal (installation, vrai Drive, profil Chrome neuf).
- **Version 1.1.0** : publiée le 12 décembre 2026 (format de fichier 7 inchangé). Elle regroupe le rendu du décor, la refonte de l'interface (police Inter, nouvelle palette, menu réduit) et, en mode Cultiver, les emplacements visibles sur chaque planche, l'aimantation au centre d'un trou, la confirmation d'un déplacement et la planche en grand sous le plan (journal 249 à 263).
- **Lot S · Calendrier des semis** : terminé et publié le 28 décembre 2026 (version 1.2.0, format de fichier 8). Il comprend les périodes de semis (intérieur, sous abri, extérieur), de plantation et de récolte des 54 espèces, sourcées pour la Belgique, modifiables dans la fiche plante, et « Ce mois-ci » sur l'Accueil. Critère vérifié par un test et dans le navigateur : en février, poireaux et oignons proposés, pas de tomate en place. Sans source belge : la ciboule, et la plantation de 14 légumes (journal 277).
- **Version 1.2.1** : publiée le 28 décembre 2026 (format de fichier 8 inchangé). Banderole rouge aussi quand l'enregistrement échoue, date de plantation modifiable depuis une planche, « Mes cultures » au format de « Quand semer » (journal 282 à 284).
- **Version 1.2.3** : publiée le 28 décembre 2026 (format de fichier 8 inchangé). Cultures prévues : liste « Prévu » d'une planche, date de plantation future (journal 286).
- **Version 1.3.0** : publiée le 28 décembre 2026 (format de fichier 8 inchangé). Modèle Excel à remplir, import et export des plantations et récoltes (journal 287).
- **Prochain** : suite du lot Retours (janvier 2027), puis lot 5b (bilan en barres ; l'export Excel est fait), selon la feuille de route.
