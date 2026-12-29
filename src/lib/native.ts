import { Capacitor } from '@capacitor/core';

/** True inside the Android app from Google Play, where Orcanizer's files are part of the app itself; false on the website. */
export const NATIVE = Capacitor.isNativePlatform();

/** Save a text file from inside the Android app, where a browser download isn't available. It goes to the phone's Documents.
 *  If the phone doesn't allow that (Android 10 and older), the share sheet opens instead, so the user can pick a place.
 *  Says where it went, or null if it wasn't saved. */
export async function saveFile(name: string, text: string): Promise<'documents' | 'shared' | null> {
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  const file = { path: name, data: text, encoding: Encoding.UTF8, recursive: true };
  try {
    await Filesystem.writeFile({ ...file, directory: Directory.Documents });
    return 'documents';
  } catch { /* not allowed here: ask the user where instead */ }
  try {
    const { Share } = await import('@capacitor/share');
    const { uri } = await Filesystem.writeFile({ ...file, directory: Directory.Cache });
    await Share.share({ files: [uri] });
    return 'shared';
  } catch { return null; }
}

/** The phone's Back button inside the Android app: closes the open sheet or goes a step back, and from a main screen leaves the app. */
export async function listenForBack() {
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', ({ canGoBack }) => { if (canGoBack) history.back(); else void App.minimizeApp(); });
}
