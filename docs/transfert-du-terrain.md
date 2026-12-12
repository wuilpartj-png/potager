# Transférer le terrain vers le PC de l'ami

Pour Julien, le jour de la remise. Le plan du terrain est dessiné dans **ton** dossier « Potager » de Google Drive.
Il faut le passer dans le dossier « Potager » du Drive de l'ami, fond de plan compris.
Une copie de fichiers suffit : l'appli d'un navigateur neuf prend toujours ce qu'elle trouve dans le dossier choisi.

## Ce que contient le dossier

- `potager.json` : toutes les données (plan, planches, catalogue, semis, cultures, récoltes, réglages) ;
- `fond-de-plan-AAAA-MM-JJ-HHMM.jpg` : l'image du terrain (il peut y en avoir plusieurs, l'appli prend celle que nomme `potager.json`) ;
- `sauvegardes/` : les copies de sécurité.

## Avant le jour J, sur ton PC

1. Ouvre l'appli, attends « Sauvé le … » en haut à droite, puis clique sur « Sauvegarder maintenant ».
2. Ferme l'appli.
3. Dans l'Explorateur, ouvre « Google Drive », « Mon Drive », « Potager ».
4. Copie **tout le dossier Potager** sur une clé USB (ou compresse-le en `.zip`).
5. Vérifie sur la clé : `potager.json` et au moins un `fond-de-plan-….jpg`.

Ne partage pas ton dossier Drive avec l'ami : ses données doivent être dans **son** Drive, pas dans le tien.

## Le jour J, sur le PC de l'ami

1. Installe Google Drive pour ordinateur et connecte le compte de l'ami (guide, étape 1).
2. Colle le dossier **Potager** de la clé dans « Google Drive », « Mon Drive ». S'il existe déjà un dossier Potager vide, colle son contenu dedans.
3. Attends que Drive ait envoyé les fichiers (coche verte sur le dossier).
4. Installe l'appli et choisis ce dossier (guide, étapes 2 et 3).
5. Contrôle : le plan s'affiche dans **Plan**, avec l'image du terrain et les quatre potagers ; « Sauvé le … » s'affiche en haut à droite.

## Après le transfert

- Ton propre dossier « Potager » reste chez toi. Ce que l'ami change ensuite ne revient pas chez toi.
- Si l'appli de l'ami a été ouverte et modifiée **avant** le choix du dossier, ses données du navigateur sont plus récentes que le fichier :
  l'appli garderait celles du navigateur et copierait l'ancien fichier dans `sauvegardes/`. Dans ce cas,
  **Réglages**, « Copies de sécurité », « Restaurer depuis un fichier », et choisis `potager.json` de la clé.
- Le plus simple est donc de choisir le dossier **avant** de toucher à quoi que ce soit dans l'appli.
