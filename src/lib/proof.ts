import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type Photo = { uri: string; base64: string; at: string };

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/**
 * Opens the camera (camera only: a photo taken now, never one from the gallery) and returns a compressed
 * photo with its time. Null if cancelled or refused.
 */
export async function takePhoto(width = 1080): Promise<Photo | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: false });
  if (res.canceled || !res.assets[0]) return null;
  const small = await ImageManipulator.manipulateAsync(res.assets[0].uri, [{ resize: { width } }], {
    compress: 0.72,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  const base64 = small.base64 ?? '';
  return { uri: small.uri, base64, at: hhmm(new Date()) };
}

/** A photo for her avatar or the vision board: camera or library, cropped (square by default). */
export async function pickAvatar(from: 'camera' | 'library', aspect: [number, number] = [1, 1]): Promise<string | null> {
  const perm = from === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.8 };
  const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets[0]) return null;
  const small = await ImageManipulator.manipulateAsync(res.assets[0].uri, [{ resize: { width: aspect[0] === aspect[1] ? 512 : 900 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
  return small.uri;
}
