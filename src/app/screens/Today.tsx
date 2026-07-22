import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { recommend } from '../../engine/recommend';
import { dateKey } from '../../engine/random';
import type { PlaceCategory, WeatherCondition } from '../../engine/types';
import type { CheckInPlace } from '../../engine/places';
import CheckInModal from '../components/CheckInModal';
import CityDiorama from '../components/CityDiorama';
import { Button, Card, SectionTitle } from '../components/ui';
import { useCityClock, useStore, useWeather } from '../store';
import { saveWidgetSnapshot } from '../widget';
import { useTheme, type Theme } from '../theme';

const CONDITION_LABEL: Record<WeatherCondition, string> = {
  clear: '☀️ Clear',
  partly: '⛅ Partly cloudy',
  overcast: '☁️ Overcast',
  fog: '🌫️ Fog',
  drizzle: '🌦️ Drizzle',
  rain: '🌧️ Rain',
  snow: '🌨️ Snow',
  thunder: '⛈️ Thunder',
};

export default function TodayScreen() {
  const store = useStore();
  const { city, progress, cityCheckIns, cityLandmarks, cityLandmarkVisits, cityPlaceVisits } = store;
  const weather = useWeather(city);
  const { hour, minute } = useCityClock(city.tz);
  const { width } = useWindowDimensions();
  const dioramaSize = Math.min(width - 24, 520);
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [modal, setModal] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<PlaceCategory | undefined>();
  const [toast, setToast] = useState<string | null>(null);

  const recs = useMemo(
    () => recommend(store.state.checkIns, store.state.goals, `${city.id}:${dateKey()}`, city.name),
    [store.state.checkIns, store.state.goals, city.id, city.name]
  );

  const save = (place: string, category: PlaceCategory, note?: string, placeMeta?: CheckInPlace) => {
    const xp = store.checkIn(place, category, note, placeMeta);
    setToast(`+${xp} XP · ${place} added to your ${city.name} plate`);
    setTimeout(() => setToast(null), 3500);
  };

  const timeLabel = `${`${hour}`.padStart(2, '0')}:${`${minute}`.padStart(2, '0')}`;

  // Keep the home-screen widget fed with today's diorama (iOS dev builds
  // with the App Group configured; silently a no-op elsewhere).
  const dioramaRef = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const t = setTimeout(async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { captureRef } = require('react-native-view-shot');
        const uri = await captureRef(dioramaRef, { format: 'png', quality: 1 });
        await saveWidgetSnapshot(uri, {
          cityName: city.name,
          temperatureC: weather.temperatureC,
          condition: weather.condition,
          dateKey: dateKey(),
          updatedAt: Date.now(),
        });
      } catch {
        // view-shot not installed / capture failed — widget just keeps old art.
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [city.id, city.name, weather.condition, weather.temperatureC, hour]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.city}>{city.name}</Text>
        <Text style={styles.meta}>
          {CONDITION_LABEL[weather.condition]} · {weather.temperatureC}° · {timeLabel} local
        </Text>

        <View ref={dioramaRef} collapsable={false} style={{ alignItems: 'center', marginTop: 6 }}>
          <CityDiorama
            cityId={city.id}
            archetype={city.archetype}
            landmarks={cityLandmarks}
            cityLandmarkVisits={cityLandmarkVisits}
            placeVisits={cityPlaceVisits}
            unlocks={progress.unlocks}
            weather={weather}
            hour={hour}
            minute={minute}
            size={dioramaSize}
          />
        </View>
        <Text style={styles.hint}>
          {cityCheckIns.length > 0
            ? `${cityCheckIns.length} check-in${cityCheckIns.length === 1 ? '' : 's'} shaping this plate · new angle tomorrow`
            : 'Check in to places and they appear on your plate · new angle tomorrow'}
        </Text>

        <Button label={`📍 Check in somewhere in ${city.name}`} onPress={() => { setSuggestedCategory(undefined); setModal(true); }} />

        <SectionTitle>Today's ideas for you</SectionTitle>
        {recs.map((r) => (
          <Card key={r.kind + r.category} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={styles.recTitle}>{r.title}</Text>
              <Text style={styles.recXp}>~{r.xpHint} XP</Text>
            </View>
            <Text style={styles.recReason}>{r.reason}</Text>
            <View style={{ flexDirection: 'row', marginTop: 10, alignItems: 'center' }}>
              <Text style={[styles.kind, r.kind === 'stretch' && { color: theme.accent }, r.kind === 'goal' && { color: theme.teal }]}>
                {r.kind === 'comfort' ? 'comfort pick' : r.kind === 'stretch' ? 'comfort-zone stretch' : 'goal-aligned'}
              </Text>
              <View style={{ flex: 1 }} />
              <Text
                style={styles.doIt}
                onPress={() => {
                  setSuggestedCategory(r.category);
                  setModal(true);
                }}
              >
                Did it →
              </Text>
            </View>
          </Card>
        ))}

        <Text style={styles.footnote}>
          Every day {city.name} regrows with a fresh camera angle, layout, and light — shaped by
          your check-ins, the live weather, and the local clock.
        </Text>
      </ScrollView>

      {toast && (
        <View style={styles.toast}>
          <Text style={{ color: theme.bg, fontWeight: '700' }}>{toast}</Text>
        </View>
      )}

      <CheckInModal
        visible={modal}
        cityName={city.name}
        cityCountry={city.country}
        onClose={() => setModal(false)}
        onSave={save}
        initialCategory={suggestedCategory}
      />
    </View>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    scroll: { padding: 16, paddingBottom: 40 },
    city: { fontSize: 30, fontWeight: '800', color: theme.ink, marginTop: 6 },
    meta: { color: theme.sub, marginTop: 3, fontSize: 15 },
    hint: { color: theme.sub, fontSize: 12.5, textAlign: 'center', marginBottom: 14, marginTop: -4 },
    recTitle: { fontWeight: '700', color: theme.ink, fontSize: 15, flexShrink: 1, paddingRight: 8 },
    recXp: { color: theme.gold, fontWeight: '800' },
    recReason: { color: theme.sub, marginTop: 5, lineHeight: 19 },
    kind: { fontSize: 12, fontWeight: '700', color: theme.sub, textTransform: 'uppercase', letterSpacing: 0.6 },
    doIt: { color: theme.ink, fontWeight: '800' },
    footnote: { color: theme.sub, fontSize: 12.5, marginTop: 18, lineHeight: 18, textAlign: 'center' },
    toast: {
      position: 'absolute',
      bottom: 24,
      left: 20,
      right: 20,
      backgroundColor: theme.ink,
      borderRadius: 14,
      padding: 14,
      alignItems: 'center',
    },
  });
}
