import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';

/**
 * RevenueCat, same setup as Okio. Products in App Store Connect / Play Console:
 * okio_pro_yearly (€29.99) and okio_pro_monthly (€6.99), both in the "pro" entitlement,
 * offered in the default RevenueCat offering as packages $rc_annual and $rc_monthly.
 */
export type PlanId = 'yearly' | 'monthly';

let ready = false;
export function initPurchases(userId?: string) {
  const key = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
  if (!key || ready) return;
  try {
    Purchases.configure({ apiKey: key, appUserID: userId });
    ready = true;
  } catch (e) {
    console.warn('[purchases] configure failed', e);
  }
}

/** True when the "pro" entitlement is active after the purchase. In development without keys, it simulates success. */
export async function purchase(plan: PlanId): Promise<boolean> {
  if (!ready) {
    if (__DEV__) return true;
    return false;
  }
  try {
    const offerings = await Purchases.getOfferings();
    const pkg = plan === 'yearly' ? offerings.current?.annual : offerings.current?.monthly;
    if (!pkg) return false;
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return !!customerInfo.entitlements.active.pro;
  } catch {
    return false;
  }
}

/** "Restore purchases" (required by App Review): true when the "pro" entitlement comes back. */
export async function restore(): Promise<boolean> {
  if (!ready) return false;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active.pro;
  } catch {
    return false;
  }
}
