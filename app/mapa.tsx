import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

// 💡 CORREGIDO: Apunta a la ruta real de tu controller (/recorridos/registrar)
const BACKEND_URL = "http://10.64.14.3:8080/recorridos/registrar";

export default function MapScreen() {
  const [location, setLocation] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Función para enviar las coordenadas a Spring Boot
  const enviarCoordenadasAlBackend = async (coords: {
    latitude: number;
    longitude: number;
  }) => {
    try {
      console.log(
        `🚀 Enviando al Back -> Lat: ${coords.latitude}, Lng: ${coords.longitude}`,
      );

      const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // 💡 CORREGIDO: Mandamos 'lat' y 'lng' para mantener armonía con tu lógica en Java
          lat: coords.latitude,
          lng: coords.longitude,
          timestamp: new Date().toISOString(),
          usuarioId: 1,
        }),
      });

      if (response.ok) {
        console.log("✅ Coordenada guardada con éxito en MySQL");
      } else {
        // Imprime el estatus exacto por si acaso
        console.log("⚠️ El backend respondió con un error:", response.status);
      }
    } catch (error) {
      console.log(
        "❌ Error de conexión con el Backend. ¿Verificaste la IP?:",
        error,
      );
    }
  };

  useEffect(() => {
    let gpsInterval: any;

    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permiso de localización denegado.");
        return;
      }

      // 1. Ubicación inicial de respaldo para pintar el mapa rápido
      const respaldoLima = { latitude: -12.0463, longitude: -77.0427 };
      setLocation(respaldoLima);

      // 2. Crear un bucle que se ejecute cada 10 segundos para simular el rastreo del juego
      gpsInterval = setInterval(async () => {
        try {
          let currentInferredLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          const nuevasCoords = currentInferredLocation.coords;
          setLocation(nuevasCoords);

          // Enviamos la coordenada fresca a Java
          await enviarCoordenadasAlBackend(nuevasCoords);
        } catch (err) {
          console.log(
            "GPS del emulador inactivo, enviando posición actual del mapa como simulación.",
          );
          await enviarCoordenadasAlBackend(respaldoLima);
        }
      }, 10000);
    })();

    return () => {
      if (gpsInterval) clearInterval(gpsInterval);
    };
  }, []);

  if (errorMsg) {
    return (
      <View style={styles.center}>
        <Text>{errorMsg}</Text>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4285F4" />
        <Text style={{ marginTop: 10 }}>Iniciando rastreo...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        showsUserLocation={true}
      >
        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          title="Tu posición"
          description="Rastreando y conquistando..."
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: "100%", height: "100%" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});
