import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ALL_CATEGORIES, CATEGORY_META } from '../../engine/recommend';
import type { PlaceCategory } from '../../engine/types';
import { searchPlaces, type CheckInPlace, type PlaceSearchResult } from '../../engine/places';
import { useTheme, type Theme } from '../theme';
import { Button } from './ui';

export default function CheckInModal({
  visible,
  cityName,
  cityCountry,
  onClose,
  onSave,
  initialCategory,
}: {
  visible: boolean;
  cityName: string;
  cityCountry?: string;
  onClose: () => void;
  onSave: (placeName: string, category: PlaceCategory, note?: string, place?: CheckInPlace) => void;
  initialCategory?: PlaceCategory;
}) {
  const [category, setCategory] = useState<PlaceCategory | undefined>(initialCategory);
  const [place, setPlace] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(null);
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  // Reset when reopened with a fresh suggestion.
  React.useEffect(() => {
    if (visible) {
      setCategory(initialCategory);
      setPlace('');
      setSelectedPlace(null);
      setResults([]);
      setSearchError(null);
      setNote('');
    }
  }, [visible, initialCategory]);

  const runSearch = async () => {
    const q = place.trim();
    if (q.length < 3 || searching) return;
    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchPlaces(q, cityName, cityCountry);
      setResults(found);
      if (found.length === 0) setSearchError('No places found. You can still check in manually.');
    } catch {
      setSearchError('Place search is unavailable. You can still check in manually.');
    } finally {
      setSearching(false);
    }
  };

  const selectPlace = (result: PlaceSearchResult) => {
    setSelectedPlace(result);
    setPlace(result.name);
    if (result.category) setCategory(result.category);
  };

  const save = () => {
    if (!category) return;
    const name = selectedPlace?.name ?? (place.trim() || CATEGORY_META[category].label);
    onSave(name, category, note.trim() || undefined, selectedPlace ?? undefined);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <Text style={styles.title}>Check in · {cityName}</Text>
            <Text style={styles.caption}>
              Search for a real place, then CityBlocks renders a tiny version of it on your plate.
            </Text>
            <View style={styles.searchRow}>
              <TextInput
                placeholder="Search a place"
                placeholderTextColor={theme.sub}
                value={place}
                onChangeText={(text) => {
                  setPlace(text);
                  setSelectedPlace(null);
                }}
                onSubmitEditing={runSearch}
                returnKeyType="search"
                style={[styles.input, { flex: 1, marginVertical: 0 }]}
              />
              <Pressable
                onPress={runSearch}
                disabled={place.trim().length < 3 || searching}
                style={[styles.searchButton, (place.trim().length < 3 || searching) && { opacity: 0.55 }]}
              >
                <Text style={styles.searchButtonText}>{searching ? '...' : 'Search'}</Text>
              </Pressable>
            </View>
            <Text style={styles.attribution}>Place search by OpenStreetMap/Nominatim. Searches run only when you tap Search.</Text>
            {searchError && <Text style={styles.error}>{searchError}</Text>}
            {results.length > 0 && (
              <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
                {results.map((result) => {
                  const on = selectedPlace?.id === result.id;
                  return (
                    <Pressable
                      key={result.id}
                      onPress={() => selectPlace(result)}
                      style={[styles.result, on && styles.resultOn]}
                    >
                      <Text style={[styles.resultName, on && { color: theme.bg }]} numberOfLines={1}>
                        {result.name}
                      </Text>
                      <Text style={[styles.resultAddress, on && { color: theme.bg, opacity: 0.78 }]} numberOfLines={2}>
                        {result.displayName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
            <ScrollView style={{ maxHeight: 240 }}>
              <View style={styles.grid}>
                {ALL_CATEGORIES.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const on = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.cat, on && styles.catOn]}
                    >
                      <Text style={{ fontSize: 22 }}>{meta.emoji}</Text>
                      <Text style={[styles.catText, on && { color: theme.bg }]}>{cat}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <TextInput
              placeholder="A note for future you (optional)"
              placeholderTextColor={theme.sub}
              value={note}
              onChangeText={setNote}
              style={styles.input}
            />
            <Button label={category ? 'Check in' : 'Pick a category'} onPress={save} disabled={!category} />
            <Pressable onPress={onClose} style={{ alignItems: 'center', padding: 12 }}>
              <Text style={{ color: theme.sub, fontWeight: '600' }}>Cancel</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(15,14,12,0.55)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: theme.bg,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      padding: 20,
      paddingBottom: 34,
    },
    grabber: {
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.faint,
      marginBottom: 14,
    },
    title: { fontSize: 20, fontWeight: '800', color: theme.ink },
    caption: { color: theme.sub, marginTop: 4, marginBottom: 14 },
    searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 7 },
    searchButton: {
      backgroundColor: theme.ink,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      minWidth: 76,
      alignItems: 'center',
    },
    searchButtonText: { color: theme.bg, fontWeight: '800' },
    attribution: { color: theme.sub, fontSize: 11.5, lineHeight: 16, marginBottom: 8 },
    error: { color: theme.accent, fontSize: 12, fontWeight: '700', marginBottom: 8 },
    results: { maxHeight: 154, marginBottom: 10 },
    result: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.faint,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 7,
    },
    resultOn: { backgroundColor: theme.ink, borderColor: theme.ink },
    resultName: { color: theme.ink, fontWeight: '800' },
    resultAddress: { color: theme.sub, fontSize: 12, marginTop: 2, lineHeight: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    cat: {
      width: '31%',
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.faint,
    },
    catOn: { backgroundColor: theme.ink, borderColor: theme.ink },
    catText: { fontSize: 12, fontWeight: '600', color: theme.ink, marginTop: 3 },
    input: {
      backgroundColor: theme.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.faint,
      paddingHorizontal: 14,
      paddingVertical: 11,
      marginVertical: 6,
      color: theme.ink,
    },
  });
}
