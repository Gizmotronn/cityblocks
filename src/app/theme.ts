import { useColorScheme } from 'react-native';

export interface Theme {
  bg: string;
  card: string;
  ink: string;
  sub: string;
  faint: string;
  accent: string;
  teal: string;
  gold: string;
  green: string;
  radius: number;
  scheme: 'light' | 'dark';
}

/** App-wide look: soft paper tones that let the dioramas carry the color. */
export const lightTheme: Theme = {
  bg: '#f3f1ec',
  card: '#ffffff',
  ink: '#2e2c28',
  sub: '#8a867e',
  faint: '#d9d5cd',
  accent: '#b5443c',
  teal: '#3f7d8c',
  gold: '#d9a441',
  green: '#3f7d5f',
  radius: 18,
  scheme: 'light',
};

/** Dark variant: warm charcoal paper instead of pure black, same accent family. */
export const darkTheme: Theme = {
  bg: '#171613',
  card: '#221f1b',
  ink: '#f2efe8',
  sub: '#9a958a',
  faint: '#3a352d',
  accent: '#e0685d',
  teal: '#5fa3b3',
  gold: '#e6b95a',
  green: '#5fa682',
  radius: 18,
  scheme: 'dark',
};

/** Backwards-compatible static export — prefer useTheme() in components. */
export const theme = lightTheme;

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}
