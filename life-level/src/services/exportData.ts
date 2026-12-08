import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import type { GameState } from '@/core/types';

export async function exportState(state: GameState): Promise<string> {
  const json = JSON.stringify(state, null, 2);
  const name = `lifelevel-export-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    return 'Export heruntergeladen.';
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'LIFE LEVEL Export' });
    return 'Export geteilt.';
  }
  return `Gespeichert unter ${file.uri}`;
}
