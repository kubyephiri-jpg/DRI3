import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { deleteUser } from 'firebase/auth';
import { deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { auth, firestore } from '@/config/firebase';
import { readVerificationStatus } from '@/utils/verification';

export default function ApplicationRejected() {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    return onSnapshot(doc(firestore, 'drivers', uid), (snap) => {
      const d: any = snap.data();
      if (!d) return;
      const status = readVerificationStatus(d);
      if (status === 'approved') router.replace('/dashboard');
      else if (status !== 'rejected') router.replace('/application-submitted');
      setReason(d.rejectionReason || 'Some of your details or documents could not be verified.');
    });
  }, []);

  // Start afresh: remove the unusable document (rules allow this only for a rejected/unfinished one),
  // remove the sign-in too so the same email can register again, then go to step 1.
  const startAfresh = async () => {
    const user = auth.currentUser;
    if (!user) { router.replace('/'); return; }
    setBusy(true);
    try {
      await deleteDoc(doc(firestore, 'drivers', user.uid));
      try { await deleteUser(user); } catch { try { await auth.signOut(); } catch {} }
      router.replace('/personal-info');
    } catch (e) {
      Alert.alert('Could not restart', 'Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.circle}><X color="#fff" size={80} strokeWidth={3} /></View>
        <Text style={styles.title}>Your application was not approved</Text>
        <Text style={styles.reasonLabel}>Reason</Text>
        <Text style={styles.reason}>{reason}</Text>
      </View>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={startAfresh} disabled={busy}>
          {busy ? <ActivityIndicator color="#000" /> : <Text style={styles.buttonText}>Start afresh</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  circle: { width: 160, height: 160, borderRadius: 80, backgroundColor: '#E5484D', justifyContent: 'center', alignItems: 'center', marginBottom: 36 },
  title: { color: '#fff', fontSize: 24, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  reasonLabel: { color: '#999', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  reason: { color: '#fff', fontSize: 17, textAlign: 'center', lineHeight: 25 },
  footer: { paddingHorizontal: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
  button: { backgroundColor: '#B19CD9', paddingVertical: 18, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#000', fontSize: 18, fontWeight: '700' },
});
