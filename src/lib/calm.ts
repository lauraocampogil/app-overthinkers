import { Share } from 'react-native';

/**
 * Finch-style kindness, without sharing feelings: send someone one calm breath from Okio. Nothing you
 * wrote is included; the message is the same for everyone and carries the link to the app.
 */
export async function sendCalm(name?: string) {
  const from = name?.trim() ? `${name.trim()} sent you` : 'Someone sent you';
  try {
    await Share.share({
      message: `${from} a calm breath from Okio. Breathe in for 4, hold for 4, out for 6. You're doing better than you think. https://okio.app`,
    });
  } catch {
    // The share sheet was closed: nothing to do.
  }
}
