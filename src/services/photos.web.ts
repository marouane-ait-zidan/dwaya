// Browser preview: the picture is kept inside the preview database as a data URL.
import * as ImagePicker from 'expo-image-picker';

export const photoUri = (name: string) => name;

export async function addPhoto(_from: 'camera' | 'library'): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true });
  return picked.canceled ? null : picked.assets[0].uri;
}
export function deletePhoto(_name: string) {}
export function deleteAllPhotos() {}
