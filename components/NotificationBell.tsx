import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bell } from 'lucide-react-native';

export default function NotificationBell({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.btn} onPress={onPress} accessibilityLabel="Notifications" activeOpacity={0.8}>
      <Bell color="#10131A" size={22} />
      {count > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text></View> : null}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  btn: { position: 'absolute', top: 48, right: 16, zIndex: 30, elevation: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#fff' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
