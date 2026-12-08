import { Share } from 'react-native';

import { t } from '../i18n';

/**
 * Finch-style kindness, without sharing feelings: send someone one calm breath from Okio. Nothing you
 * wrote is included; the message is the same for everyone and carries the link to the app.
 */
export async function sendCalm(name?: string) {
  const from = name?.trim() ? t('calm.from', { name: name.trim() }) : t('calm.someone');
  try {
    await Share.share({ message: t('calm.msg', { from }) });
  } catch {
    // The share sheet was closed: nothing to do.
  }
}
