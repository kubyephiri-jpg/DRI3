import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';
import type { DriverNotification } from '@/hooks/useDriverNotifications';

function when(ms: number) {
  if (!ms) return '';
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export default function NotificationsPanel({ visible, items, onClose, onOpened, onOpenPanel, onReply, popup, onClosePopup }: {
  visible: boolean; items: DriverNotification[]; onClose: () => void; onOpened: () => void; onOpenPanel: () => void;
  onReply: (id: string, text: string) => Promise<void>;
  popup: DriverNotification | null; onClosePopup: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  // Opening the bell OR the Settings card both land here, and both clear the badges.
  useEffect(() => { if (visible) onOpened(); }, [visible]); // eslint-disable-line

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.screen}>
          <View style={styles.header}>
            <Text style={styles.title}>Notifications</Text>
            <TouchableOpacity onPress={onClose} style={styles.close}><X color="#10131A" size={22} /></TouchableOpacity>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.list}>
              {items.length === 0 ? <Text style={styles.empty}>No notifications yet.</Text> : null}
              {items.map((n) => (
                <View key={n.id} style={styles.card}>
                  <Text style={styles.cTitle}>{n.title}</Text>
                  <Text style={styles.cBody}>{n.body}</Text>
                  <Text style={styles.cTime}>{when(n.createdAtMs)}</Text>
                  {n.reply ? (
                    <View style={styles.replied}><Text style={styles.repliedLbl}>Your reply</Text><Text style={styles.cBody}>{n.reply.text}</Text></View>
                  ) : n.replyAllowed ? (
                    <View style={styles.replyBox}>
                      <TextInput style={styles.input} placeholder="Reply once to Aletwende…" placeholderTextColor="#9AA0AC" multiline value={drafts[n.id] || ''} onChangeText={(t) => setDrafts((p) => ({ ...p, [n.id]: t }))} maxLength={500} />
                      <TouchableOpacity
                        style={[styles.send, !(drafts[n.id] || '').trim() && { opacity: 0.4 }]}
                        disabled={!(drafts[n.id] || '').trim() || busy === n.id}
                        onPress={async () => { setBusy(n.id); try { await onReply(n.id, drafts[n.id]); } catch {} setBusy(null); }}>
                        <Text style={styles.sendTxt}>{busy === n.id ? 'Sending…' : 'Send (only once)'}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal visible={!!popup && !visible} transparent animationType="fade" onRequestClose={onClosePopup}>
        <View style={styles.pop}>
          <View style={styles.popCard}>
            <Text style={styles.popKicker}>A message from Aletwende</Text>
            <Text style={styles.cTitle}>{popup?.title}</Text>
            <Text style={styles.cBody} numberOfLines={6}>{popup?.body}</Text>
            <TouchableOpacity style={styles.send} onPress={() => { onClosePopup(); onOpenPanel(); }}>
              <Text style={styles.sendTxt}>Open</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClosePopup} style={{ paddingTop: 12, alignItems: 'center' }}><Text style={{ color: '#727987' }}>Later</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F5F8' },
  header: { paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingHorizontal: 20, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700', color: '#10131A' },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F1F5', alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 12, paddingBottom: 40 },
  empty: { textAlign: 'center', color: '#727987', marginTop: 60, fontSize: 15 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cTitle: { fontSize: 16, fontWeight: '700', color: '#10131A', marginBottom: 4 },
  cBody: { fontSize: 14, color: '#303643', lineHeight: 20 },
  cTime: { fontSize: 11, color: '#9AA0AC', marginTop: 8 },
  replied: { marginTop: 12, padding: 10, borderRadius: 10, backgroundColor: '#EEF3FF' },
  repliedLbl: { fontSize: 11, color: '#2675F5', fontWeight: '700', marginBottom: 2 },
  replyBox: { marginTop: 12 },
  input: { minHeight: 70, borderWidth: 1, borderColor: '#DADDE5', borderRadius: 10, padding: 10, fontSize: 14, color: '#10131A', textAlignVertical: 'top' },
  send: { marginTop: 10, backgroundColor: '#2675F5', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  sendTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  pop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  popCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  popKicker: { fontSize: 12, fontWeight: '700', color: '#2675F5', letterSpacing: 0.5, marginBottom: 8, textTransform: 'uppercase' },
});
