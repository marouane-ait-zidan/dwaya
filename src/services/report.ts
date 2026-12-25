import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/** Creates the PDF on the phone and opens the share sheet. Older reports are removed first. */
export async function shareReport(html: string, day: string): Promise<void> {
  for (const f of Paths.cache.list()) if (f instanceof File && f.name.startsWith('Dwaya-')) f.delete();
  const { uri } = await Print.printToFileAsync({ html });
  const file = new File(Paths.cache, `Dwaya-${day}.pdf`);
  const printed = new File(uri);
  await printed.copy(file);
  printed.delete();
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
