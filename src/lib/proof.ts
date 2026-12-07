import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Opens the camera for today's proof (camera only: a photo taken now, not one from the gallery).
 * Returns a compressed local URI, or null if the person cancelled or refused the permission.
 * Uploading to Supabase Storage and the AI check come in lib/sync (v2).
 */
export async function takeProof(): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: false });
  if (res.canceled || !res.assets[0]) return null;
  const small = await ImageManipulator.manipulateAsync(res.assets[0].uri, [{ resize: { width: 1080 } }], {
    compress: 0.75,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  return small.uri;
}
