// Calcul de la note de prudence d'un trajet et des points gagnés.
// Ce fichier ne dépend ni du téléphone ni d'Expo : on peut le tester seul.

/** Un relevé GPS pris pendant le trajet. */
export type Releve = {
  /** Heure du relevé, en millisecondes. */
  t: number;
  latitude: number;
  longitude: number;
  /** Vitesse donnée par le GPS, en mètres par seconde (null si inconnue). */
  vitesse: number | null;
};

export type BilanTrajet = {
  distanceKm: number;
  dureeMinutes: number;
  freinagesBrusques: number;
  accelerationsBrusques: number;
  /** Note de prudence sur 100. */
  note: number;
  points: number;
};

/** Au-delà de 3 m/s² (environ 0,3 g), un freinage ou une accélération est jugé brusque. */
export const SEUIL_BRUSQUE = 3;
/** Points retirés à la note pour chaque événement brusque par tranche de 10 km. */
export const PENALITE_PAR_EVENEMENT = 10;
/** En dessous de cette distance, le trajet ne rapporte pas de points. */
export const DISTANCE_MINIMUM_KM = 1;

/** Distance à vol d'oiseau entre deux relevés, en kilomètres (formule de haversine). */
export function distanceEntre(a: Releve, b: Releve): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Points par kilomètre selon la note : une conduite prudente rapporte davantage. */
export function pointsParKm(note: number): number {
  if (note >= 90) return 2;
  if (note >= 75) return 1.5;
  if (note >= 60) return 1;
  return 0;
}

export function analyserTrajet(releves: Releve[]): BilanTrajet {
  let distanceKm = 0;
  let freinagesBrusques = 0;
  let accelerationsBrusques = 0;

  for (let i = 1; i < releves.length; i++) {
    const avant = releves[i - 1];
    const apres = releves[i];
    distanceKm += distanceEntre(avant, apres);

    // On compare la vitesse entre deux relevés proches (0,5 à 5 secondes d'écart).
    const secondes = (apres.t - avant.t) / 1000;
    if (avant.vitesse === null || apres.vitesse === null) continue;
    if (secondes < 0.5 || secondes > 5) continue;
    const acceleration = (apres.vitesse - avant.vitesse) / secondes;
    if (acceleration <= -SEUIL_BRUSQUE) freinagesBrusques++;
    if (acceleration >= SEUIL_BRUSQUE) accelerationsBrusques++;
  }

  const dureeMinutes =
    releves.length > 1 ? (releves[releves.length - 1].t - releves[0].t) / 60000 : 0;

  // Nombre d'événements ramené à 10 km, pour comparer des trajets de longueurs différentes.
  // Un trajet très court compte comme s'il faisait 1 km, pour ne pas exagérer un seul écart.
  const evenements = freinagesBrusques + accelerationsBrusques;
  const evenementsPar10Km = (evenements / Math.max(distanceKm, 1)) * 10;
  const note = Math.max(0, Math.round(100 - PENALITE_PAR_EVENEMENT * evenementsPar10Km));

  const points =
    distanceKm < DISTANCE_MINIMUM_KM ? 0 : Math.round(distanceKm * pointsParKm(note));

  return {
    distanceKm: Math.round(distanceKm * 100) / 100,
    dureeMinutes: Math.round(dureeMinutes * 10) / 10,
    freinagesBrusques,
    accelerationsBrusques,
    note,
    points,
  };
}
