import { Alert, Platform } from 'react-native';

export function confirm(title: string, msg: string, onOk: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n${msg}`)) onOk(); return; }
  Alert.alert(title, msg, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: onOk }]);
}
