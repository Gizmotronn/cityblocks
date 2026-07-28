import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ARCHETYPES } from '../../engine/archetypes';
import { GAZETTEER } from '../../engine/gazetteer';
import { nearestCity, reverseGeocodeCity, SAME_CITY_RADIUS_KM } from '../../engine/geolocate';
import type { ArchetypeId } from '../../engine/types';
import CityDiorama from '../components/CityDiorama';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { getDeviceLocation, LocationError } from '../location';
import { useStore } from '../store';
import { useTheme, type Theme } from '../theme';

const ARCHETYPE_IDS = Object.keys(ARCHETYPES) as ArchetypeId[];

export default function CitiesScreen() {
  const store = useStore();
  const [name, setName] = useState('');
  const [archetype, setArchetype] = useState<ArchetypeId>('canal');
  const [twin, setTwin] = useState<string | undefined>(undefined);
  const [locating, setLocating] = useState(false);
  const [locateMessage, setLocateMessage] = useState<{ text: string; tone: 'ok' | 'info' | 'error' } | null>(null);
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const create = () => {
    if (!name.trim()) return;
    store.addCustomCity(name.trim(), archetype, twin);
    setName('');
  };

  const useMyLocation = async () => {
    if (locating) return;
    setLocating(true);
    setLocateMessage(null);
    try {
      const { lat, lon } = await getDeviceLocation();
      const { city, distanceKm } = nearestCity(lat, lon);
      if (distanceKm < SAME_CITY_RADIUS_KM) {
        store.selectCity(city.id);
        setLocateMessage({ text: `You're near ${city.name} — switched to it.`, tone: 'ok' });
      } else {
        const found = await reverseGeocodeCity(lat, lon).catch(() => undefined);
        if (found) {
          setName(found.name);
          setLocateMessage({
            text: `You're near ${found.name} — not in your collection yet. Found it below to grow it.`,
            tone: 'info',
          });
        } else {
          setLocateMessage({ text: "Couldn't identify a nearby city. You can still found one below.", tone: 'info' });
        }
      }
    } catch (err) {
      const msg = err instanceof LocationError ? err.message : 'Could not get your location.';
      setLocateMessage({ text: msg, tone: 'error' });
    } finally {
      setLocating(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Cities</Text>
      <Text style={styles.caption}>
        Pick a city to grow, or invent one of your own. Each keeps its own plate, check-ins and
        weather.
      </Text>

      <Pressable
        onPress={useMyLocation}
        disabled={locating}
        style={[styles.locateButton, locating && { opacity: 0.6 }]}
      >
        <Text style={styles.locateButtonText}>{locating ? 'Locating…' : '📍 Use my location'}</Text>
      </Pressable>
      {locateMessage && (
        <Text
          style={[
            styles.locateMessage,
            locateMessage.tone === 'error' && { color: theme.accent },
          ]}
        >
          {locateMessage.text}
        </Text>
      )}

      <SectionTitle>Your collection</SectionTitle>
      {store.cities.map((c) => {
        const count = store.state.checkIns.filter((k) => k.cityId === c.id).length;
        const selected = c.id === store.city.id;
        return (
          <Pressable key={c.id} onPress={() => store.selectCity(c.id)}>
            <Card style={[styles.cityRow, selected && { borderColor: theme.ink, borderWidth: 1.5 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cityName}>
                  {c.name} {c.custom ? '✨' : ''}
                </Text>
                <Text style={styles.citySub}>
                  {c.country ?? '—'} · {ARCHETYPES[c.archetype].label}
                  {count > 0 ? ` · ${count} check-ins` : ''}
                </Text>
              </View>
              {selected && <Text style={{ fontSize: 18 }}>📍</Text>}
              {c.custom && (
                <Pressable onPress={() => store.removeCustomCity(c.id)} hitSlop={10}>
                  <Text style={{ color: theme.sub, marginLeft: 12 }}>✕</Text>
                </Pressable>
              )}
            </Card>
          </Pressable>
        );
      })}

      <SectionTitle>Create your own city</SectionTitle>
      <Card>
        <TextInput
          placeholder="City name (e.g. Teddyville)"
          placeholderTextColor={theme.sub}
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
        <Text style={styles.label}>Style</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {ARCHETYPE_IDS.map((a) => (
            <Chip
              key={a}
              label={ARCHETYPES[a].label}
              selected={archetype === a}
              onPress={() => setArchetype(a)}
            />
          ))}
        </View>
        <Text style={styles.label}>Borrow live weather from</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip label="No weather twin" selected={twin === undefined} onPress={() => setTwin(undefined)} />
          {GAZETTEER.slice(0, 6).map((g) => (
            <Chip key={g.id} label={g.name} selected={twin === g.id} onPress={() => setTwin(g.id)} />
          ))}
        </View>
        {name.trim().length > 0 && (
          <View style={{ alignItems: 'center', marginVertical: 10 }}>
            <CityDiorama
              cityId={`custom-preview-${name.trim()}`}
              archetype={archetype}
              landmarks={[]}
              unlocks={[]}
              hour={12}
              minute={0}
              size={240}
            />
            <Text style={{ color: theme.sub, fontSize: 12, marginTop: 4 }}>
              A first glimpse — it regrows daily
            </Text>
          </View>
        )}
        <Button label="Found this city" onPress={create} disabled={!name.trim()} />
      </Card>
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    scroll: { padding: 16, paddingBottom: 40 },
    title: { fontSize: 30, fontWeight: '800', color: theme.ink, marginTop: 6 },
    caption: { color: theme.sub, marginTop: 3 },
    locateButton: {
      alignSelf: 'flex-start',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.faint,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginTop: 14,
    },
    locateButtonText: { color: theme.ink, fontWeight: '700', fontSize: 13 },
    locateMessage: { color: theme.sub, fontSize: 12.5, marginTop: 8, lineHeight: 17 },
    cityRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    cityName: { fontWeight: '700', fontSize: 16, color: theme.ink },
    citySub: { color: theme.sub, marginTop: 2, fontSize: 13 },
    input: {
      backgroundColor: theme.bg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.faint,
      paddingHorizontal: 14,
      paddingVertical: 11,
      color: theme.ink,
    },
    label: {
      color: theme.sub,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginTop: 14,
      marginBottom: 8,
    },
  });
}
