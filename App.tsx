import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import CitiesScreen from './src/app/screens/Cities';
import JournalScreen from './src/app/screens/Journal';
import MeScreen from './src/app/screens/Me';
import TodayScreen from './src/app/screens/Today';
import { StoreProvider, useStore } from './src/app/store';
import { useTheme, type Theme } from './src/app/theme';

type Tab = 'today' | 'cities' | 'journal' | 'me';

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'today', label: 'Today', icon: '🏙️' },
  { id: 'cities', label: 'Cities', icon: '🗺️' },
  { id: 'journal', label: 'Journal', icon: '📓' },
  { id: 'me', label: 'You', icon: '🎒' },
];

function Root() {
  const [tab, setTab] = useState<Tab>('today');
  const { hydrated } = useStore();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (!hydrated) {
    return (
      <View style={[styles.app, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 40 }}>🏙️</Text>
      </View>
    );
  }

  return (
    <View style={styles.app}>
      <View style={{ flex: 1 }}>
        {tab === 'today' && <TodayScreen />}
        {tab === 'cities' && <CitiesScreen />}
        {tab === 'journal' && <JournalScreen />}
        {tab === 'me' && <MeScreen />}
      </View>
      <View style={styles.tabbar}>
        {TABS.map((t) => (
          <Pressable key={t.id} style={styles.tab} onPress={() => setTab(t.id)}>
            <Text style={{ fontSize: 20, opacity: tab === t.id ? 1 : 0.45 }}>{t.icon}</Text>
            <Text style={[styles.tabLabel, tab === t.id && { color: theme.ink, fontWeight: '800' }]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AppShell() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Root />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    app: {
      flex: 1,
      backgroundColor: theme.bg,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    tabbar: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: theme.faint,
      backgroundColor: theme.bg,
      paddingBottom: Platform.OS === 'ios' ? 18 : 8,
      paddingTop: 8,
    },
    tab: { flex: 1, alignItems: 'center' },
    tabLabel: { fontSize: 11, color: theme.sub, marginTop: 2, fontWeight: '600' },
  });
}
