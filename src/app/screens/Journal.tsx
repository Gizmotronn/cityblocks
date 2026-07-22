import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_META } from '../../engine/recommend';
import { Card, SectionTitle } from '../components/ui';
import { useStore } from '../store';
import { useTheme, type Theme } from '../theme';

export default function JournalScreen() {
  const store = useStore();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const cityName = (id: string) => store.cities.find((c) => c.id === id)?.name ?? id;

  const byDate = useMemo(() => {
    const groups = new Map<string, typeof store.state.checkIns>();
    for (const c of [...store.state.checkIns].sort((a, b) => b.date.localeCompare(a.date))) {
      const list = groups.get(c.date) ?? [];
      list.push(c);
      groups.set(c.date, list);
    }
    return [...groups.entries()];
  }, [store.state.checkIns]);

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Journal</Text>
      <Text style={styles.caption}>
        Everywhere you've been. Each entry is a brick in one of your cities.
      </Text>
      {byDate.length === 0 && (
        <Card style={{ marginTop: 24, alignItems: 'center', padding: 28 }}>
          <Text style={{ fontSize: 34 }}>🧱</Text>
          <Text style={{ color: theme.ink, fontWeight: '700', marginTop: 8 }}>Nothing yet</Text>
          <Text style={{ color: theme.sub, textAlign: 'center', marginTop: 4 }}>
            Check in from the Today tab and your history will grow here.
          </Text>
        </Card>
      )}
      {byDate.map(([date, entries]) => (
        <View key={date}>
          <SectionTitle>{date}</SectionTitle>
          {entries.map((e) => (
            <Card key={e.id} style={styles.row}>
              <Text style={{ fontSize: 22, marginRight: 12 }}>{CATEGORY_META[e.category].emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.place}>{e.placeName}</Text>
                <Text style={styles.sub}>
                  {cityName(e.cityId)} · {e.category}
                  {e.note ? ` · “${e.note}”` : ''}
                </Text>
              </View>
              <Pressable onPress={() => store.removeCheckIn(e.id)} hitSlop={10}>
                <Text style={{ color: theme.faint, fontSize: 16 }}>✕</Text>
              </Pressable>
            </Card>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    scroll: { padding: 16, paddingBottom: 40 },
    title: { fontSize: 30, fontWeight: '800', color: theme.ink, marginTop: 6 },
    caption: { color: theme.sub, marginTop: 3 },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    place: { fontWeight: '700', color: theme.ink, fontSize: 15 },
    sub: { color: theme.sub, fontSize: 13, marginTop: 2 },
  });
}
