import type { ImageSourcePropType } from 'react-native';

/**
 * Finished Blender plates shipped with the app. The runtime does not model
 * buildings; it selects one of these authored 3D renders.
 */
const CITY_ASSETS: Record<string, ImageSourcePropType> = {
  generic: require('../../assets/cities/generic.png'),
  melbourne: require('../../assets/cities/melbourne.png'),
  tallinn: require('../../assets/cities/tallinn.png'),
  zurich: require('../../assets/cities/zurich.png'),
  basel: require('../../assets/cities/basel.png'),
  reykjavik: require('../../assets/cities/reykjavik.png'),
  geneva: require('../../assets/cities/geneva.png'),
  santiago: require('../../assets/cities/santiago.png'),
  london: require('../../assets/cities/london.png'),
  'san-francisco': require('../../assets/cities/san-francisco.png'),
  nyc: require('../../assets/cities/nyc.png'),
  amsterdam: require('../../assets/cities/amsterdam.png'),
  oslo: require('../../assets/cities/oslo.png'),
  berlin: require('../../assets/cities/berlin.png'),
};

export function cityAssetFor(cityId: string): ImageSourcePropType {
  return CITY_ASSETS[cityId] ?? CITY_ASSETS.generic;
}

export const cityAssetIds = Object.keys(CITY_ASSETS);
