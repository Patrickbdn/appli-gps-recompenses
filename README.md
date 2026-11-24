# Conduite récompensée

Application mobile (iPhone et Android) qui note la prudence de chaque trajet
et donne des points au conducteur. Les points serviront plus tard dans des
magasins auto et moto partenaires, ou pour réduire une prime d'assurance.

Ce dépôt contient le **tout premier prototype** : un bouton pour démarrer un
trajet, un bouton pour l'arrêter, puis la note du trajet et les points gagnés.

## Comment la note est calculée

Le calcul se trouve dans [`src/notation.ts`](src/notation.ts).

- Le GPS donne la position et la vitesse environ une fois par seconde.
- Un changement de vitesse de plus de 3 m/s en une seconde (environ 0,3 g)
  compte comme un **freinage brusque** ou une **accélération brusque**.
- La note part de 100. Chaque événement brusque par tranche de 10 km retire
  10 points.
- Les points gagnés dépendent de la distance et de la note :

| Note        | Points par km |
| ----------- | ------------- |
| 90 à 100    | 2             |
| 75 à 89     | 1,5           |
| 60 à 74     | 1             |
| moins de 60 | 0             |

Un trajet de moins de 1 km ne rapporte pas de points.

Ces réglages sont un point de départ, à ajuster après les premiers essais sur
la route.

## Ce que le prototype ne fait pas encore

- Le respect des limitations de vitesse (il faut une carte des limitations).
- Le suivi quand l'écran est éteint ou l'appli en arrière-plan.
- L'enregistrement des points d'un lancement à l'autre.
- La distinction conducteur / passager et voiture / moto.

## Lancer l'appli (pour les développeurs)

```bash
npm install
npm test          # vérifie le calcul de la note
npm run typecheck # vérifie le code TypeScript
npx expo start    # puis scanner le QR code avec l'appli Expo Go
```
