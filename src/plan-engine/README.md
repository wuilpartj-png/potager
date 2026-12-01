# plan-engine

Moteur de plan repris de l'appli « Plan du verger » de Julien (lot 3), réécrit en TypeScript et en React. Il ne connaît rien du potager : il dessine et calcule en mètres, l'écran Plan (`src/features/plan/`) lui donne quoi dessiner.

| Fichier | Rôle |
| --- | --- |
| `geometry.ts` | Points, surface, périmètre, rectangles tournés, côtés mesurés (« les coins suivent »), aimantation, recouvrement |
| `view.ts` | Vue en mètres : zoom, déplacement, « Tout voir », échelle graphique, pas de la grille |
| `PlanCanvas.tsx` | Le canevas SVG : molette, pincement, glisser, clavier, grille, nord, échelle, dépôt d'objets |
| `Dimension.tsx` | Une cote, comme sur un plan d'architecte |
| `background.ts` | Fond de plan : passage pixels ↔ mètres, calage par une longueur connue, rotation |
| `pictureImport.ts` | Lecture d'une capture (image ou page de PDF avec pdf.js), toujours en JPEG |
| `pdfExport.ts` | Export PDF à l'échelle (jsPDF et svg2pdf.js), avec cartouche |
