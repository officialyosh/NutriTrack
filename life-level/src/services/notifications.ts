import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const ID = 'daily-reminder';

/** Plant (oder entfernt) die tägliche lokale Erinnerung. Gibt false zurück, wenn keine Berechtigung. */
export async function configureReminder(enabled: boolean, hour: number): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
    if (!enabled) return true;
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: 'LIFE LEVEL', body: 'Deine täglichen Quests warten. Halte deine Serie am Leben! 🔥' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 },
    });
    return true;
  } catch {
    return false;
  }
}
