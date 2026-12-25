import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const folder = () => new Directory(Paths.document, 'photos');

export const photoUri = (name: string) => new File(folder(), name).uri;

/** Takes or picks a picture and copies it into the app's private storage. Returns null when cancelled. */
export async function addPhoto(from: 'camera' | 'library'): Promise<string | null> {
  if (from === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error('camera permission refused');
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, exif: false };
  const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.canceled ? null : picked.assets[0];
  if (!asset) return null;
  if (!folder().exists) folder().create({ intermediates: true });
  const name = `${Crypto.randomUUID()}.jpg`;
  await new File(asset.uri).copy(new File(folder(), name));
  return name;
}

export function deletePhoto(name: string) {
  const file = new File(folder(), name);
  if (file.exists) file.delete();
}

export function deleteAllPhotos() {
  if (folder().exists) folder().delete();
}
