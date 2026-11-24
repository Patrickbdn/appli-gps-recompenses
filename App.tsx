import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { analyserTrajet, type BilanTrajet, type Releve } from './src/notation';

type Etat = 'attente' | 'en-route' | 'termine';

export default function App() {
  const [etat, setEtat] = useState<Etat>('attente');
  const [erreur, setErreur] = useState<string | null>(null);
  const [bilan, setBilan] = useState<BilanTrajet | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [nbReleves, setNbReleves] = useState(0);

  const releves = useRef<Releve[]>([]);
  const abonnement = useRef<Location.LocationSubscription | null>(null);

  // Arrête le suivi GPS si l'écran se ferme pendant un trajet.
  useEffect(() => () => abonnement.current?.remove(), []);

  async function demarrer() {
    setErreur(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setErreur("Sans accès à la position, l'appli ne peut pas noter le trajet.");
      return;
    }
    releves.current = [];
    setNbReleves(0);
    setBilan(null);
    abonnement.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
      (position) => {
        releves.current.push({
          t: position.timestamp,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          vitesse: position.coords.speed !== null && position.coords.speed >= 0 ? position.coords.speed : null,
        });
        setNbReleves(releves.current.length);
      },
    );
    setEtat('en-route');
  }

  function arreter() {
    abonnement.current?.remove();
    abonnement.current = null;
    const resultat = analyserTrajet(releves.current);
    setBilan(resultat);
    setTotalPoints((total) => total + resultat.points);
    setEtat('termine');
  }

  return (
    <View style={styles.page}>
      <Text style={styles.titre}>Conduite récompensée</Text>
      <Text style={styles.total}>{totalPoints} points</Text>

      {etat === 'en-route' ? (
        <>
          <Text style={styles.info}>Trajet en cours… ({nbReleves} relevés GPS)</Text>
          <Text style={styles.info}>Posez le téléphone sur son support et ne le touchez plus.</Text>
          <Pressable style={[styles.bouton, styles.boutonArret]} onPress={arreter}>
            <Text style={styles.texteBouton}>Terminer le trajet</Text>
          </Pressable>
        </>
      ) : (
        <Pressable style={styles.bouton} onPress={demarrer}>
          <Text style={styles.texteBouton}>Démarrer un trajet</Text>
        </Pressable>
      )}

      {erreur && <Text style={styles.erreur}>{erreur}</Text>}

      {etat === 'termine' && bilan && (
        <View style={styles.carte}>
          <Text style={styles.note}>Note : {bilan.note} / 100</Text>
          <Text style={styles.info}>+{bilan.points} points</Text>
          <Text style={styles.info}>
            {bilan.distanceKm} km en {bilan.dureeMinutes} min
          </Text>
          <Text style={styles.info}>Freinages brusques : {bilan.freinagesBrusques}</Text>
          <Text style={styles.info}>Accélérations brusques : {bilan.accelerationsBrusques}</Text>
        </View>
      )}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  titre: { fontSize: 24, fontWeight: '600' },
  total: { fontSize: 40, fontWeight: '700', color: '#1b7f3b' },
  info: { fontSize: 16, color: '#333', textAlign: 'center' },
  bouton: { backgroundColor: '#1b5fbf', paddingVertical: 16, paddingHorizontal: 28, borderRadius: 12, marginTop: 8 },
  boutonArret: { backgroundColor: '#b3261e' },
  texteBouton: { color: '#fff', fontSize: 18, fontWeight: '600' },
  erreur: { color: '#b3261e', textAlign: 'center' },
  carte: { marginTop: 16, padding: 16, borderRadius: 12, backgroundColor: '#f2f5f9', alignItems: 'center', gap: 4, alignSelf: 'stretch' },
  note: { fontSize: 22, fontWeight: '600' },
});
