import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { buildProfile, CATEGORY_META } from '../../engine/recommend';
import { Card, Chip, SectionTitle } from '../components/ui';
import { useStore } from '../store';
import { useTheme, type Theme } from '../theme';

const UNLOCK_LABEL: Record<string, string> = {
  blossom: '🌸 Blossom trees',
  boats: '🛥️ More boats',
  fountain: '⛲ Plaza fountain',
  flags: '🚩 Landmark flags',
  streetlights: '🏮 Street lights',
  balloon: '🎈 Hot-air balloon',
};

export default function MeScreen() {
  const store = useStore();
  const { progress } = store;
  const profile = buildProfile(store.state.checkIns);
  const [goalDraft, setGoalDraft] = useState('');
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const addGoal = () => {
    const g = goalDraft.trim();
    if (!g) return;
    store.setGoals([...store.state.goals, g]);
    setGoalDraft('');
  };

  const levelPct =
    progress.xpToNext === 0
      ? 1
      : Math.min(1, progress.xp / Math.max(1, progress.xp + progress.xpToNext));

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>You</Text>
      <Text style={styles.caption}>The traveler behind the cities.</Text>

      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text style={styles.level}>Level {progress.level}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ color: theme.sub, fontWeight: '600' }}>{progress.xp} XP</Text>
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${Math.round(levelPct * 100)}%` }]} />
        </View>
        <Text style={{ color: theme.sub, fontSize: 13 }}>
          {progress.xpToNext > 0 ? `${progress.xpToNext} XP to the next unlock` : 'Max level — for now'}
          {progress.streakDays > 1 ? ` · 🔥 ${progress.streakDays}-day streak` : ''}
        </Text>
      </Card>

      <SectionTitle>Plate unlocks</SectionTitle>
      <Card>
        {Object.entries(UNLOCK_LABEL).map(([id, label]) => {
          const unlocked = progress.unlocks.includes(id as never);
          return (
            <View key={id} style={styles.unlockRow}>
              <Text style={{ color: unlocked ? theme.ink : theme.sub, fontWeight: unlocked ? '700' : '400' }}>
                {label}
              </Text>
              <Text>{unlocked ? '✓' : '🔒'}</Text>
            </View>
          );
        })}
        <Text style={{ color: theme.sub, fontSize: 12.5, marginTop: 8 }}>
          Unlocks appear as new details on every city plate you own.
        </Text>
      </Card>

      <SectionTitle>Badges</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {progress.badges.length === 0 && (
          <Text style={{ color: theme.sub }}>No badges yet — go do something new.</Text>
        )}
        {progress.badges.map((b) => (
          <Chip key={b.id} label={`${b.emoji} ${b.label}`} />
        ))}
      </View>

      <SectionTitle>Who you're becoming</SectionTitle>
      <Card>
        {profile.totalCheckIns === 0 ? (
          <Text style={{ color: theme.sub }}>
            Check in to a few places and I'll start sketching your tastes here.
          </Text>
        ) : (
          <>
            <Text style={{ color: theme.ink, lineHeight: 20 }}>
              {profile.topCategories.length > 0 &&
                `You gravitate to ${profile.topCategories
                  .map((c) => CATEGORY_META[c].label)
                  .join(', ')}.`}
            </Text>
            <Text style={{ color: theme.sub, marginTop: 8, lineHeight: 19 }}>
              Comfort zone breadth: {Math.round(profile.comfortZoneBreadth * 100)}% of place types
              explored. Stretch picks on the Today tab pay bonus XP because they widen this.
            </Text>
          </>
        )}
      </Card>

      <SectionTitle>Your goals</SectionTitle>
      <Card>
        <Text style={{ color: theme.sub, fontSize: 13, marginBottom: 10 }}>
          Tell CityBlocks what matters — fitness, writing, photography, career, courage — and daily
          ideas will bend toward them.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {store.state.goals.map((g, i) => (
            <Chip
              key={`${g}-${i}`}
              label={`${g} ✕`}
              onPress={() => store.setGoals(store.state.goals.filter((_, j) => j !== i))}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          <TextInput
            placeholder="Add a goal…"
            placeholderTextColor={theme.sub}
            value={goalDraft}
            onChangeText={setGoalDraft}
            onSubmitEditing={addGoal}
            style={[styles.input, { flex: 1, marginRight: 8 }]}
          />
          <Text onPress={addGoal} style={styles.add}>
            Add
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    scroll: { padding: 16, paddingBottom: 40 },
    title: { fontSize: 30, fontWeight: '800', color: theme.ink, marginTop: 6 },
    caption: { color: theme.sub, marginTop: 3 },
    level: { fontSize: 22, fontWeight: '800', color: theme.ink },
    barTrack: {
      height: 10,
      borderRadius: 6,
      backgroundColor: theme.bg,
      marginVertical: 10,
      overflow: 'hidden',
    },
    barFill: { height: 10, borderRadius: 6, backgroundColor: theme.gold },
    unlockRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 7,
    },
    input: {
      backgroundColor: theme.bg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.faint,
      paddingHorizontal: 14,
      paddingVertical: 10,
      color: theme.ink,
    },
    add: {
      color: theme.ink,
      fontWeight: '800',
      alignSelf: 'center',
      padding: 10,
    },
  });
}
