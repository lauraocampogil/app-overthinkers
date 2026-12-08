import { Platform } from 'react-native';

/**
 * Apple Health (iOS) and Health Connect (Android; Samsung Health, Google Fit and Fitbit sync into it).
 * Everything goes through this file so the rest of the app never touches a native module directly.
 * On web, Expo Go or a build without the module, `available()` is false and the screens say so.
 */
export type Workout = { id: string; start: Date; minutes: number; outdoor: boolean | null; type: string };
export type DayHealth = { steps: number; waterMl: number; workouts: Workout[] };

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
let hk: any = null;
let hc: any = null;
try {
  if (Platform.OS === 'ios') {
    const m = require('@kingstinct/react-native-healthkit');
    if (m?.isHealthDataAvailable?.()) hk = m;
  } else if (Platform.OS === 'android') {
    hc = require('react-native-health-connect');
  }
} catch {
  hk = hc = null;
}

export const healthName = Platform.OS === 'android' ? 'Health Connect' : 'Apple Health';
export const available = () => !!(hk || hc);

const READ_IOS = ['HKQuantityTypeIdentifierStepCount', 'HKQuantityTypeIdentifierDietaryWater', 'HKWorkoutTypeIdentifier'];
const READ_ANDROID = ['Steps', 'Hydration', 'ExerciseSession'];

/** Asks once for read access (and write access to water, so glasses logged in Okio land in Health too). */
export async function connect(): Promise<boolean> {
  try {
    if (hk) return await hk.requestAuthorization({ toRead: READ_IOS, toShare: ['HKQuantityTypeIdentifierDietaryWater'] });
    if (hc) {
      if (!(await hc.initialize())) return false;
      const granted = await hc.requestPermission([
        ...READ_ANDROID.map((recordType) => ({ accessType: 'read', recordType })),
        { accessType: 'write', recordType: 'Hydration' },
      ]);
      return granted.length > 0;
    }
  } catch (e) {
    console.warn('[health] connect failed', e);
  }
  return false;
}

const dayRange = (day: Date) => {
  const start = new Date(day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
};

/** Steps, water and workouts for one local day. */
export async function readDay(day = new Date()): Promise<DayHealth> {
  const { start, end } = dayRange(day);
  const empty: DayHealth = { steps: 0, waterMl: 0, workouts: [] };
  try {
    if (hk) {
      const filter = { date: { startDate: start, endDate: end } };
      const [steps, water, workouts] = await Promise.all([
        hk.queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], { filter, unit: 'count' }),
        hk.queryStatisticsForQuantity('HKQuantityTypeIdentifierDietaryWater', ['cumulativeSum'], { filter, unit: 'ml' }),
        hk.queryWorkoutSamples({ filter, limit: 0 }),
      ]);
      return {
        steps: Math.round(steps?.sumQuantity?.quantity ?? 0),
        waterMl: Math.round(water?.sumQuantity?.quantity ?? 0),
        workouts: (workouts ?? []).map((w: any) => ({
          id: String(w.uuid),
          start: new Date(w.startDate),
          minutes: Math.round((new Date(w.endDate).getTime() - new Date(w.startDate).getTime()) / 60000),
          outdoor: w.metadata?.HKIndoorWorkout === undefined ? null : !w.metadata.HKIndoorWorkout,
          type: String(w.workoutActivityType ?? 'workout'),
        })),
      };
    }
    if (hc) {
      const timeRangeFilter = { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() };
      const [steps, water, sessions] = await Promise.all([
        hc.aggregateRecord({ recordType: 'Steps', timeRangeFilter }),
        hc.aggregateRecord({ recordType: 'Hydration', timeRangeFilter }),
        hc.readRecords('ExerciseSession', { timeRangeFilter }),
      ]);
      return {
        steps: steps?.COUNT_TOTAL ?? 0,
        waterMl: Math.round((water?.VOLUME_TOTAL?.inMilliliters ?? 0) as number),
        workouts: (sessions?.records ?? []).map((r: any) => ({
          id: String(r.metadata?.id ?? r.startTime),
          start: new Date(r.startTime),
          minutes: Math.round((new Date(r.endTime).getTime() - new Date(r.startTime).getTime()) / 60000),
          outdoor: r.exerciseRoute ? true : null,
          type: String(r.exerciseType ?? 'workout'),
        })),
      };
    }
  } catch (e) {
    console.warn('[health] read failed', e);
  }
  return empty;
}

/** Logs a glass or bottle of water into Health, so it counts everywhere, not only in Okio. */
export async function addWater(ml: number): Promise<boolean> {
  const now = new Date();
  try {
    if (hk) return await hk.saveQuantitySample('HKQuantityTypeIdentifierDietaryWater', 'ml', ml, now, now);
    if (hc) {
      await hc.insertRecords([{ recordType: 'Hydration', volume: { unit: 'milliliters', value: ml }, startTime: now.toISOString(), endTime: new Date(now.getTime() + 1000).toISOString() }]);
      return true;
    }
  } catch (e) {
    console.warn('[health] write failed', e);
  }
  return false;
}
