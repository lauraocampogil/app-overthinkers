import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist, type ConfigPlugin } from 'expo/config-plugins';

/**
 * app.json holds the real config. With FREE_APPLE_ID=1 (npm run ios:free) the app builds with a free
 * Apple ID ("Personal Team"), which can't use push notifications or App Groups:
 *  - no expo-notifications / expo-widgets plugins (no push entitlement, no widget extension),
 *  - its own bundle id, so it never clashes with the store app,
 *  - extra.freeAppleId tells the app to skip the widget at runtime.
 */
const FREE = process.env.FREE_APPLE_ID === '1';
const DROP = new Set(['expo-notifications', 'expo-widgets']);

/** Expo adds expo-notifications' push entitlement even when the plugin isn't listed: strip it last. */
const withoutPush: ConfigPlugin = (c) =>
  withEntitlementsPlist(c, (m) => {
    delete m.modResults['aps-environment'];
    delete m.modResults['com.apple.security.application-groups'];
    // NO_HEALTH=1 npm run ios:free, if your free Apple ID refuses HealthKit.
    if (process.env.NO_HEALTH === '1') {
      delete m.modResults['com.apple.developer.healthkit'];
      delete m.modResults['com.apple.developer.healthkit.access'];
    }
    return m;
  });

export default ({ config }: ConfigContext): ExpoConfig => {
  if (!FREE) return config as ExpoConfig;
  return withoutPush({
    ...config,
    name: 'Okio Dev',
    plugins: (config.plugins ?? []).filter((p) => !DROP.has((Array.isArray(p) ? p[0] : p) as string)),
    ios: { ...config.ios, bundleIdentifier: 'com.lauraocampo.okio.dev', entitlements: {} },
    extra: { ...config.extra, freeAppleId: true },
  } as ExpoConfig);
};
