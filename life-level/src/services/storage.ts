// Speicher-Adapter. Standard: AsyncStorage (iOS: native Dateien, Web: localStorage).
// Ein späterer SQLite- oder Cloud-Adapter muss nur dieses Interface erfüllen.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

export const storage: StateStorage = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
};
