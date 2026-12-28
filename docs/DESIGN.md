---
version: alpha
name: Mon potager – Potager illustré
description: Appli de gestion de potager pour un jardinier amateur, sur PC. Interface chaleureuse et familière, plan du jardin vu du dessus façon paysagiste.
colors:
  primary: "#1B5E3B"
  on-primary: "#FFFFFF"
  accent: "#E8742A"
  accent-strong: "#B4501A"
  on-accent: "#FFFFFF"
  background: "#F5F7F2"
  surface: "#FFFFFF"
  surface-muted: "#EEF2EA"
  surface-warm: "#F1EDE4"
  border: "#E3E6DF"
  border-strong: "#858F87"
  text: "#303A34"
  text-muted: "#535E57"
  text-subtle: "#626C65"
  nav:
    background: "#1B5E3B"
    text: "#D4E6DA"
    active-background: "#FFFFFF"
    active-text: "#1B5E3B"
  status:
    ok: "#2E9C46"
    ok-strong: "#23793A"
    ok-surface: "#DDF2D6"
    ok-text: "#1E5A2B"
    warn: "#E8742A"
    warn-surface: "#FFF1D6"
    warn-text: "#5E3B00"
    alert-surface: "#FFE8D6"
    alert-text: "#7A330C"
    danger-text: "#A8341A"
    danger-strong: "#B3261E" # banderole « pas de dossier de sauvegarde », texte blanc
    info-surface: "#E7F1FA"
    info-text: "#1F4A6B"
    frost: "#CFE3F4"
  action: # étapes d'une culture dans le calendrier, texte blanc dans la barre
    indoor: "#6B4AA0"
    cover: "#A03A6C"
    outdoor: "#1F6A9C"
    plant: "#23793A"
    harvest: "#B4501A"
  plan:
    lawn: "#CFE3A8"
    lawn-dot: "#B5D28A"
    gravel: "#EAE2CF"
    soil: "#8A6446"
    soil-line: "#7A563B"
    slot: "#4A3222" # lot P2 : emplacement d'un légume (rond brun foncé, bord blanc)
    bed-zone: "#E7D9C4"
    bed-zone-border: "#C9B394"
    roof: "#C66A4A"
    roof-shade: "#B35A3C"
    water: "#7DB7D6"
    tree: "#6FA45A"
    tree-light: "#8CBE70"
    hedge: "#4E8240"
    shed: "#8FA3AE"
    terrace: "#D9B98E"
    shadow: "#1F2D1A" # rendu du décor : ombre portée, opacité 22 %
    roof-light: "#CF7553"
    roof-dark: "#9C4B33"
    roof-edge: "#6E3322" # rendu du décor : rives et tuiles
    ridge: "#F0B496" # rendu du décor : faîtage
    stone: "#8A8580" # rendu du décor : cheminée
    stone-edge: "#5C5652"
    rim: "#BCAE95" # rendu du décor : margelle
    wood: "#9A8466" # rendu du décor : abri, compost
    wood-light: "#B29B7B"
    wood-line: "#6E5A40" # rendu du décor : planches
    wood-dark: "#6B4A30" # rendu du décor : poteaux, tronc
    wood-edge: "#54432E"
    glass: "#D8EEF6" # rendu du décor : serre
    glass-edge: "#5E8FA8"
    terrace-line: "#C4A173" # rendu du décor : joints des dalles
    terrace-edge: "#A9875A"
    gravel-dot: "#C9B898"
    gravel-edge: "#A99474" # rendu du décor : bords d'allée
    tree-dark: "#3A6B2C" # rendu du décor : contour des arbres
    conifer-dark: "#1D401E"
    berry: "#7A2A5A" # rendu du décor : baies d'arbuste
    water-light: "#E6F4FB" # rendu du décor : reflets
    water-dark: "#3F7FA6"
    rotation-ok: "#2E9C46"
    rotation-ok-fill: "#9BE39F"
    rotation-warn: "#E8742A"
    rotation-warn-hatch: "#FFB27A"
    selection: "#1B5E3B"
  family:
    solanaceae:
      surface: "#FDE3E1"
      text: "#9E2A22"
      bar: "#EE8A80"
    brassicaceae:
      surface: "#ECE4F6"
      text: "#5B3F86"
      bar: "#B3A0D6"
    fabaceae:
      surface: "#E3F0DA"
      text: "#35641F"
      bar: "#98C978"
    alliaceae:
      surface: "#F6EFD2"
      text: "#6E5A10"
      bar: "#DCCB6E"
    apiaceae:
      surface: "#FBE8D3"
      text: "#8A4A0F"
      bar: "#F2AE6E"
    cucurbitaceae:
      surface: "#E0F2EC"
      text: "#1E6650"
      bar: "#6CC9A8"
    chenopodiaceae:
      surface: "#F6E0EA"
      text: "#8A2C5A"
      bar: "#CF7FA6"
    asteraceae:
      surface: "#DFECF5"
      text: "#2B5F80"
      bar: "#8FBEDC"
    valerianaceae:
      surface: "#EEF3E6"
      text: "#3E5A30"
      bar: "#A9C98F"
    poaceae:
      surface: "#EFE8DC"
      text: "#5E4B32"
      bar: "#C8B08A"
    rosaceae:
      surface: "#FBE3E8"
      text: "#93304A"
      bar: "#F3B7C4"
    asparagaceae:
      surface: "#DDF0F4"
      text: "#1F5E6E"
      bar: "#7CC4D4"
    convolvulaceae:
      surface: "#F3E3DA"
      text: "#7A3E22"
      bar: "#D9977A"
    portulacaceae:
      surface: "#E9ECEE"
      text: "#46525C"
      bar: "#AEB8C0"
typography:
  display:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.15
  h1:
    fontFamily: Inter
    fontSize: 27px
    fontWeight: 700
    lineHeight: 1.2
  h2:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  h3:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  body-strong:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.5
  label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.3
  label-strong:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.3
  caption:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.4
  micro:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
  metric:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.1
rounded:
  xs: 4px
  sm: 8px
  md: 8px
  lg: 8px
  xl: 10px
  card: 12px
  dialog: 16px
  full: 999px
spacing:
  xxs: 4px
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  nav-width: 210px
  nav-width-narrow: 76px
  topbar-height: 56px
  side-panel: 320px
motion:
  fast:
    duration: 120ms
    timingFunction: ease-out
  base:
    duration: 200ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-accent:
    backgroundColor: "{colors.accent-strong}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.xl}"
    padding: 0 20px
    height: 44px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.xl}"
    padding: 0 18px
    height: 44px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.lg}"
    padding: 0 16px
    height: 44px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 9px 10px
    height: 44px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 18px
  nav-item:
    backgroundColor: "{colors.nav.background}"
    textColor: "{colors.nav.text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 10px 12px
  nav-item-active:
    backgroundColor: "{colors.nav.active-background}"
    textColor: "{colors.nav.active-text}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.lg}"
    padding: 10px 12px
  segmented:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.xl}"
    padding: 4px
  segmented-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.md}"
    padding: 7px 14px
  chip-filter:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 0 12px
    height: 36px
  badge-plot:
    backgroundColor: "{colors.plan.soil}"
    textColor: "#FFFFFF"
    typography: "{typography.micro}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  pill-ready:
    backgroundColor: "{colors.status.ok-strong}"
    textColor: "#FFFFFF"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 4px 10px
  pill-to-do:
    backgroundColor: "{colors.accent-strong}"
    textColor: "#FFFFFF"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 4px 10px
  pill-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
    typography: "{typography.caption}"
    rounded: "{rounded.md}"
    padding: 4px 10px
  banner-info:
    backgroundColor: "{colors.status.info-surface}"
    textColor: "{colors.status.info-text}"
    typography: "{typography.caption}"
    rounded: "{rounded.xl}"
    padding: 6px 12px
  banner-warn:
    backgroundColor: "{colors.status.warn-surface}"
    textColor: "{colors.status.warn-text}"
    typography: "{typography.caption}"
    rounded: "{rounded.xl}"
    padding: 6px 12px
  banner-ok:
    backgroundColor: "{colors.status.ok-surface}"
    textColor: "{colors.status.ok-text}"
    typography: "{typography.caption}"
    rounded: "{rounded.xl}"
    padding: 6px 12px
  strip-no-folder:
    backgroundColor: "{colors.status.danger-strong}"
    textColor: "{colors.on-primary}"
    typography: "{typography.caption}"
    padding: 4px 24px
  alert-rotation:
    backgroundColor: "{colors.status.alert-surface}"
    textColor: "{colors.status.alert-text}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: 12px 14px
---

# Mon potager – DESIGN.md

Référence visuelle de l'appli. La maquette fait foi pour la disposition des écrans : [Maquette – Appli potager](https://claude.ai/artifact/XnLA4hEvdEwPFELwFJCef4). Le cahier des charges fait foi pour les fonctions et les règles : [Cahier des charges](https://claude.ai/artifact/BKzti3hmBr99wknPgzpf2q).

## Overview

Style « Potager illustré ». L'utilisateur est un jardinier amateur qui encode sur son PC, le soir. L'appli doit donner envie de l'ouvrir : un plan du jardin vu du dessus, avec la pelouse, les arbres, les toits et les planches en terre, comme un plan de paysagiste.

Autour du plan, l'interface reste simple et calme : fond crème, menu vert sapin à gauche, cartes blanches aux coins arrondis. Une seule action principale par écran, en orange.

Trois idées guident tous les écrans :

1. Le plan est le cœur de l'appli : on y voit l'état du potager d'un coup d'œil.
2. Chaque famille botanique a sa couleur, la même partout : catalogue, plan, rotations.
3. L'appli parle comme un voisin jardinier : tutoiement, phrases courtes, mots du jardin.

## Colors

- **Vert sapin `primary`** : menu, titres, liens, sélection sur le plan, boutons de validation dans un parcours.
- **Orange `accent`** : l'action principale de l'écran, et les alertes de rotation. Sous du texte blanc, utiliser `accent-strong` (#B4501A) : l'orange clair #E8742A n'atteint que 3,0:1 avec le blanc. L'orange clair reste réservé aux traits, aux hachures et aux bordures.
- **Fond crème `background`** et **cartes blanches `surface`** : jamais de blanc pur en fond de page, jamais de noir pur pour le texte (`text` = #26301F).
- **Statuts** : vert pour « prêt » ou « rotation respectée », orange pour « à faire » ou « trop tôt », bleu pour l'information (gelées, aide). Pour un texte blanc sur vert, utiliser `status.ok-strong` (#23793A) : le vert #2E9C46 n'atteint que 3,5:1.
- **Familles botaniques** : chaque famille a trois teintes, `surface` (fond de pastille), `text` (texte sur ce fond) et `bar` (barre de la frise, sans texte dessus). Tous les couples texte/fond dépassent 5,7:1.
- **Plan** : couleurs « physiques » (pelouse, terre, gravier, toit, eau, feuillage). Elles ne servent jamais à porter une information seules.

Un état ne repose jamais sur la couleur seule. La rotation non respectée est aussi hachurée ; une planche occupée montre ses plantes ; un statut a toujours un mot.

## Typography

Une seule police : **Inter** (licence OFL, intégrée à l'appli), en quatre graisses, 400, 500, 600 et 700. Elle remplace Nunito depuis la refonte de l'interface (journal).

| Token | Taille | Graisse | Usage |
| --- | --- | --- | --- |
| `display` | 32 px | 800 | Titre de la fiche d'une plante |
| `h1` | 27 px | 800 | Titre de l'écran |
| `h2` | 18 px | 800 | Titre d'une carte ou d'une section |
| `h3` | 16 px | 800 | Sous-titre dans un panneau |
| `body` | 15 px | 400 | Texte courant |
| `body-strong` | 15 px | 800 | Noms de cultures, de variétés, de planches dans les listes |
| `label` | 14 px | 600 | Libellés de champs, boutons secondaires |
| `caption` | 13 px | 600 | Aides, légendes, pastilles |
| `micro` | 12 px | 800 | Codes de planche (A1, B2…) |
| `metric` | 32 px | 800 | Compteurs de l'accueil |

Rien en dessous de 12 px. Les nombres s'écrivent à la française : « 1,8 kg », « 12 plants », « 15 mai ».

## Layout

- Écran pensé d'abord pour un PC de 1280 px de large et plus.
- Menu à gauche, fond vert sapin. Réduit par défaut à ses icônes avec leur libellé dessous (`spacing.nav-width-narrow`), il s'ouvre à 210 px (`spacing.nav-width`) avec le bouton « Ouvrir » ; le choix est gardé dans le navigateur. Barre du haut blanche de 56 px (`spacing.topbar-height`) : le titre de l'écran et ses commandes à gauche, la date et l'état de la sauvegarde à droite.
- Zone de contenu : marges de 20 px en haut et 24 px sur les côtés, 14 à 16 px entre les blocs.
- Écrans avec panneau de détail (plan, semis, fiche) : contenu principal à gauche, panneau de 260 à 340 px à droite (`spacing.side-panel`).
- Le plan prend toute la place disponible, sans dépasser 600 px de haut à l'écran.
- En dessous de 820 px de large, le menu passe au-dessus et les panneaux passent sous le contenu. L'appli reste lisible sur tablette, mais la saisie sur téléphone n'est pas visée en V1.
- Grilles de cartes : `repeat(auto-fill, minmax(220px, 1fr))` pour le catalogue, 4 colonnes pour les compteurs de l'accueil.

## Elevation & Depth

L'interface est plate : aucune ombre portée, aucun dégradé. Les plans se séparent par la couleur de surface (crème, blanc, vert pâle) et par des bordures de 2 px `border` (#EEF3E6).

Seule exception : une fenêtre de dialogue s'affiche sur un voile sombre à 40 % d'opacité, avec les coins `rounded.dialog`.

## Shapes

| Token | Rayon | Usage |
| --- | --- | --- |
| `xs` | 4 px | Planches sur le plan |
| `sm` | 8 px | Codes de planche, pastilles de famille, zones de potager |
| `md` | 10 px | Champs, pastilles de statut, filtres |
| `lg` | 12 px | Boutons secondaires, éléments du menu |
| `xl` | 14 px | Boutons d'action, bandeaux |
| `card` | 18 px | Cartes et panneaux |
| `dialog` | 24 px | Fenêtres de dialogue, carte de l'assistant |
| `full` | 999 px | Points de récolte, pastilles rondes |

Les formes du plan restent simples pour les planches (rectangles arrondis). Le décor est plus illustré pour se reconnaître d'un coup d'œil (maquette « rendu-decor » validée le 12 décembre 2026) : ombre portée douce vers le bas-droite (`plan.shadow` à 22 %, copie décalée de la silhouette, sans filtre ni dégradé pour rester exportable en PDF), une silhouette par type d'arbre (feuillu en lobes, fruitier avec fruits, conifère en étoile, arbuste en grappe, haie bosselée), une matière par objet (tuiles, planches, vitres, dalles, gravier, reflets) et un contour fin plus foncé.

## Motion & Micro-interaction

- Survol et appui : changement de fond en 120 ms (`motion.fast`).
- Ouverture d'un panneau ou d'un menu : 200 ms (`motion.base`).
- Sur le plan, aucune animation décorative : le zoom et le déplacement suivent la souris sans inertie.
- Une planche sélectionnée reçoit un contour vert sapin en pointillé, sans clignotement.
- `prefers-reduced-motion` : toutes les transitions passent à 0 ms.

## Voice & Content Strategy

- **Tutoiement** et ton de voisin jardinier : « Clique sur une planche verte », « Ces planches sont prêtes ».
- **Phrases courtes**, moins de 20 mots. Un message dit ce qui se passe, puis quoi faire.
- **Boutons** : un verbe à l'infinitif, deux ou trois mots, sans point : « Mettre en place », « Ajouter une récolte », « Ouvrir la saison 2027 ».
- **Majuscule** seulement au premier mot : « Catalogue des plantes », pas « Catalogue Des Plantes ».
- **Alertes de rotation** : la famille, l'année, le délai et l'année de retour possible. Exemple : « Des Solanacées y ont poussé en 2026. Attends 2030 pour y revenir. »
- **Erreurs** : jamais de code technique. Exemple : « Impossible d'enregistrer dans le dossier Potager. Vérifie que Google Drive est lancé, puis réessaie. »
- **Repères indicatifs** marqués comme tels : « Repère indicatif : garde un œil sur la météo. »
- Pas d'emoji, pas de point d'exclamation dans les messages système.

## Components

**Boutons.** `button-accent` (orange foncé, texte blanc) pour l'action principale de l'écran, une seule par écran. `button-primary` (vert sapin) pour avancer dans un parcours : « Mettre en place sur le plan », « Choisir le dossier ». `button-secondary` (fond blanc, bordure 2 px vert sapin ou `border-strong`) pour le reste. Hauteur minimale 44 px. Les liens d'action discrets sont soulignés.

**Menu.** `nav-item` sur fond vert sapin, `nav-item-active` sur fond paille. Chaque élément a une icône au trait et un libellé.

**Champs.** `input` avec une bordure de 2 px `border-strong`, libellé au-dessus en `label`. La quantité d'une récolte a une bordure orange quand elle a le focus.

**Sélecteur à onglets.** `segmented` (fond vert pâle) avec l'option active en `segmented-active` (fond blanc). Sert pour « Aménager / Cultiver », « Par culture / Par planche ».

**Cartes.** `card` blanche, bordure 2 px `border`, titre en `h2` vert sapin.

**Pastilles.**

- `badge-plot` : code de planche, blanc sur terre.
- Pastille de famille : fond `family.<famille>.surface`, texte `family.<famille>.text`.
- Statut d'un lot : `pill-ready` (prêt à planter), `pill-to-do` (à repiquer), `pill-neutral` (en pépinière, mis en place).

**Bandeaux.** `banner-info` (bleu : gelées, aide), `banner-warn` (orange clair : consigne en cours), `banner-ok` (vert : sauvegarde faite). `alert-rotation` pour l'alerte de rotation dans le panneau d'une planche. `strip-no-folder` (rouge, texte blanc, pleine largeur, au-dessus de la barre du haut) : seulement tant que rien n'est écrit dans un dossier de sauvegarde (aucun dossier choisi, accès à autoriser, ou enregistrement en échec). En échec, elle porte « Réessayer » et « Choisir le dossier » ; elle reste sans clignoter pendant les nouveaux essais et part à la première sauvegarde réussie. Bandeaux et alertes restent fins (une ligne quand la largeur le permet, boutons de 32 px avec une zone cliquable de 44 px). Une alerte ne réduit jamais le dessin de la planche.

**Plan du jardin.** Les calques se dessinent dans cet ordre :

1. pelouse (`plan.lawn` avec des points `plan.lawn-dot`), gravier, terrasse ;
2. bâtiments : maison au toit en quatre pans (`roof-light`, `roof-shade`, `roof`, `roof-dark`), tuiles et rives `roof-edge`, faîtage clair `ridge`, cheminée `stone` ; abri en planches `wood` ; serre `glass` à montants blancs ; nom dans une étiquette blanche arrondie ;
3. arbres (silhouette `tree`, reflet `tree-light`, contour `tree-dark` ; conifère `hedge` et `conifer-dark`), haies, eau (margelle `rim`, reflets `water-light`), compost, clôture (rail `wood-light`, lattes et poteaux `wood-dark`) ;
4. zones de potager (`bed-zone`, bordure `bed-zone-border`, nom au-dessus en `micro`) ;
5. planches en terre (`soil` avec des lignes `soil-line`), plantes vues du dessus en motif répété (ail : bulbes clairs ; poireau : traits verts ; fraisier : feuilles et fruits rouges) ;
6. états de rotation pendant un placement : vert `rotation-ok` (contour 3 px et voile vert à 35 %) ou orange `rotation-warn` (contour 3 px et hachures `rotation-warn-hatch`) ;
7. sélection (contour vert sapin en pointillé), codes de planche dans une étiquette blanche, nord et échelle.

**Calendrier.** Une couleur par action, la même pour tous les légumes, et le nom de l'action écrit en blanc dans la barre : semis intérieur `action.indoor`, semis sous abri `action.cover`, semis extérieur `action.outdoor`, plantation `action.plant`, récolte `action.harvest`. « Quand semer » montre les périodes conseillées de tous les légumes, sur autant de lignes qu'il en faut pour que rien ne se chevauche ; mois en cours sur fond vert pâle, fin des gelées en pointillé `status.info-text`. « Ce mois-ci » (Accueil) et le choix des mois d'une fiche reprennent ces couleurs ; un mois coché est rempli, en gras et souligné. « Mes cultures » a la même présentation, avec les mêmes composants (`YearTable.tsx`) : tableau encadré, douze mois égaux, mêmes barres et mêmes boutons de filtre (pépinière, en place, récoltes) ; aujourd'hui est un trait orange de 2 px. Le mot d'une barre trop courte s'écrit à côté, en `text`, du côté où il y a de la place.

**Icônes.** Dessinées au trait, épaisseur 1,8 sur une grille de 20 px, en `currentColor`. Les légumes du catalogue sont des pictogrammes simples dans un rond vert pâle.

## Do's and Don'ts

- Faire : une seule action orange par écran.
- Faire : doubler chaque couleur d'état par un motif, une icône ou un mot.
- Faire : reprendre la couleur d'une famille partout où cette famille apparaît.
- Faire : écrire les quantités avec leur unité, kilos et pièces séparés.
- Ne pas faire : du texte blanc sur l'orange clair #E8742A ou sur le vert #2E9C46.
- Ne pas faire : des ombres, des dégradés, des cartes à bordure gauche colorée.
- Ne pas faire : des emoji, du texte sous 12 px, des boutons de moins de 44 px de haut.
- Ne pas faire : présenter une alerte de rotation comme une interdiction. L'appli prévient, le jardinier décide.
