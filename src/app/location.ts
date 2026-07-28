import { Platform } from 'react-native';
import * as Location from 'expo-location';

export class LocationError extends Error {}

/** Current device coordinates, asking for foreground permission if needed. */
export async function getDeviceLocation(): Promise<{ lat: number; lon: number }> {
  if (Platform.OS === 'web') {
    if (!('geolocation' in navigator)) {
      throw new LocationError('This browser does not support location.');
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        (err) => reject(new LocationError(err.message || 'Location request was denied.')),
        { enableHighAccuracy: false, timeout: 15000 }
      );
    });
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new LocationError('Location permission was denied.');
  }
  const pos = await Location.getCurrentPositionAsync({});
  return { lat: pos.coords.latitude, lon: pos.coords.longitude };
}
