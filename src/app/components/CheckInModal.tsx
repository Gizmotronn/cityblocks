import React, { useState } from 'react';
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
import { theme } from '../theme';
import { Button } from './ui';

export default function CheckInModal({
  visible,
  cityName,
  onClose,
  onSave,
  initialCategory,
}: {
  visible: boolean;
  cityName: string;
  onClose: () => void;
  onSave: (placeName: string, category: PlaceCategory, note?: string) => void;
  initialCategory?: PlaceCategory;
}) {
  const [category, setCategory] = useState<PlaceCategory | undefined>(initialCategory);
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');

  // Reset when reopened with a fresh suggestion.
  React.useEffect(() => {
    if (visible) {
      setCategory(initialCategory);
      setPlace('');
      setNote('');
    }
  }, [visible, initialCategory]);

  const save = () => {
    if (!category) return;
    onSave(place.trim() || CATEGORY_META[category].label, category, note.trim() || undefined);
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
              Every kind of place you visit becomes a building on your plate.
            </Text>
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
                      <Text style={[styles.catText, on && { color: '#fff' }]}>{cat}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <TextInput
              placeholder="Place name (optional)"
              placeholderTextColor={theme.sub}
              value={place}
              onChangeText={setPlace}
              style={styles.input}
            />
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

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,28,24,0.45)', justifyContent: 'flex-end' },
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
