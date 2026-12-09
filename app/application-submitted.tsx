  import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, firestore } from '@/config/firebase';
import { readVerificationStatus } from '@/utils/verification';

export default function ApplicationSubmitted() {
  const router = useRouter();

  // Waiting screen reacts live: approved -> dashboard, rejected -> reason + start afresh.
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    return onSnapshot(doc(firestore, 'drivers', uid), (snap) => {
      const status = readVerificationStatus(snap.data());
      if (status === 'approved') router.replace('/dashboard');
      else if (status === 'rejected') router.replace('/application-rejected');
    });
  }, []);

  const handleOK = () => {
    router.push('/dashboard');
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <View style={styles.checkCircle}>
            <Check color="#fff" size={80} strokeWidth={3} />
          </View>
        </View>

        <Text style={styles.title}>Thank you. We will respond within 24 hours.</Text>
        <Text style={styles.subtitle}>
          Please note that applications are processed during working hours
        </Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={handleOK}>
          <Text style={styles.buttonText}>OK</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    marginBottom: 40,
  },
  checkCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#B19CD9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 32,
  },
  subtitle: {
    color: '#999',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  button: {
    backgroundColor: '#B19CD9',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '700',
  },
});

