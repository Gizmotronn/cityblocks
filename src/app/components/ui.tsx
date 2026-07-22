import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme, type Theme } from '../theme';

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: theme.ink, borderColor: theme.ink }]}
    >
      <Text style={[styles.chipText, selected && { color: theme.bg }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost';
  disabled?: boolean;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        kind === 'ghost' && styles.buttonGhost,
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.buttonText, kind === 'ghost' && { color: theme.ink }]}>{label}</Text>
    </Pressable>
  );
}

function useStyles() {
  const theme = useTheme();
  return useMemo(() => makeStyles(theme), [theme]);
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      borderRadius: theme.radius,
      padding: 16,
      shadowColor: theme.scheme === 'dark' ? '#000' : '#000',
      shadowOpacity: theme.scheme === 'dark' ? 0.25 : 0.05,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.sub,
      marginBottom: 10,
      marginTop: 22,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.faint,
      backgroundColor: theme.card,
      marginRight: 8,
      marginBottom: 8,
    },
    chipText: { color: theme.ink, fontSize: 13, fontWeight: '600' },
    button: {
      backgroundColor: theme.ink,
      borderRadius: 14,
      paddingVertical: 13,
      alignItems: 'center',
    },
    buttonGhost: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.faint,
    },
    buttonText: { color: theme.bg, fontWeight: '700', fontSize: 15 },
  });
}
