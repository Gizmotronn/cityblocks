import { Platform } from 'react-native';
import type { WeatherInfo } from '../engine/types';

/**
 * Widget snapshot pipeline (iOS).
 *
 * The app renders today's diorama, captures it as a PNG, and drops it (plus a
 * small JSON of weather/city metadata) into the App Group shared container.
 * The WidgetKit extension (targets/widget/) reads both and displays them.
 *
 * Everything here is defensive: on web, in Expo Go without the dev build, or
 * before the App Group is configured, calls quietly no-op so the app itself
 * never breaks. See docs/WIDGETS.md for the one-time native setup.
 */

export const APP_GROUP = 'group.es.scroobl.cityblocks';

export interface WidgetMeta {
  cityName: string;
  temperatureC: number;
  condition: WeatherInfo['condition'];
  dateKey: string;
  updatedAt: number;
}

/** Directory shared with the widget extension, or null when unavailable. */
function sharedDir(): { uri: string } | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // expo-file-system ≥ SDK 52 exposes App Group containers.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Paths } = require('expo-file-system');
    const containers = Paths.appleSharedContainers as Record<string, { uri: string }>;
    return containers?.[APP_GROUP] ?? null;
  } catch {
    return null;
  }
}

/**
 * Copy a captured diorama PNG + metadata into the shared container.
 * @param capturedPngUri file:// URI from react-native-view-shot's captureRef.
 * @returns true if the widget data was written.
 */
export async function saveWidgetSnapshot(
  capturedPngUri: string,
  meta: WidgetMeta
): Promise<boolean> {
  const dir = sharedDir();
  if (!dir) return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { File, Directory } = require('expo-file-system');
    const target = new Directory(dir.uri);
    const png = new File(capturedPngUri);
    const dest = new File(target, 'city.png');
    if (dest.exists) dest.delete();
    png.copy(dest);
    const metaFile = new File(target, 'meta.json');
    metaFile.write(JSON.stringify(meta));
    return true;
  } catch (e) {
    console.warn('widget snapshot failed', e);
    return false;
  }
}
