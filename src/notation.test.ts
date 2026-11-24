import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyserTrajet, pointsParKm, type Releve } from './notation.ts';

// Fabrique un trajet en ligne droite vers le nord : un relevé par seconde,
// avec la vitesse (m/s) donnée pour chaque seconde.
function trajet(vitesses: number[]): Releve[] {
  let latitude = 45;
  return vitesses.map((vitesse, i) => {
    if (i > 0) latitude += vitesses[i - 1] / 111_195; // mètres -> degrés de latitude
    return { t: i * 1000, latitude, longitude: 5, vitesse };
  });
}

test('une conduite régulière obtient 100 et des points', () => {
  // 20 m/s (72 km/h) pendant 100 secondes, soit environ 2 km.
  const bilan = analyserTrajet(trajet(Array(101).fill(20)));
  assert.equal(bilan.note, 100);
  assert.equal(bilan.freinagesBrusques, 0);
  assert.ok(bilan.distanceKm > 1.9 && bilan.distanceKm < 2.1);
  assert.equal(bilan.points, 4); // 2 km x 2 points
});

test('un freinage brusque est détecté et baisse la note', () => {
  const vitesses = [...Array(100).fill(20), 14, ...Array(50).fill(14)]; // -6 m/s en 1 s
  const bilan = analyserTrajet(trajet(vitesses));
  assert.equal(bilan.freinagesBrusques, 1);
  assert.equal(bilan.accelerationsBrusques, 0);
  assert.ok(bilan.note < 100);
});

test('une accélération brusque est détectée', () => {
  const vitesses = [...Array(50).fill(10), 15, ...Array(100).fill(15)];
  const bilan = analyserTrajet(trajet(vitesses));
  assert.equal(bilan.accelerationsBrusques, 1);
});

test('un freinage progressif ne compte pas', () => {
  // On passe de 20 à 0 m/s en 10 secondes : 2 m/s² seulement.
  const vitesses = [...Array(100).fill(20), 18, 16, 14, 12, 10, 8, 6, 4, 2, 0];
  assert.equal(analyserTrajet(trajet(vitesses)).freinagesBrusques, 0);
});

test('un trajet de moins de 1 km ne rapporte pas de points', () => {
  const bilan = analyserTrajet(trajet(Array(30).fill(10))); // environ 300 m
  assert.equal(bilan.points, 0);
});

test('les relevés sans vitesse sont ignorés pour les freinages', () => {
  const releves = trajet(Array(100).fill(20));
  releves[50] = { ...releves[50], vitesse: null };
  assert.equal(analyserTrajet(releves).freinagesBrusques, 0);
});

test('aucun relevé : bilan vide', () => {
  assert.deepEqual(analyserTrajet([]), {
    distanceKm: 0,
    dureeMinutes: 0,
    freinagesBrusques: 0,
    accelerationsBrusques: 0,
    note: 100,
    points: 0,
  });
});

test('barème des points', () => {
  assert.equal(pointsParKm(95), 2);
  assert.equal(pointsParKm(80), 1.5);
  assert.equal(pointsParKm(60), 1);
  assert.equal(pointsParKm(59), 0);
});
