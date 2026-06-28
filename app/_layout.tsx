import { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { useAppStore } from '../src/store/useAppStore';
import { View, Text, StyleSheet } from 'react-native';

export default function RootLayout() {
  const [session, setSession] = useState<any>(null);
  const router = useRouter();
  const fetchUserData = useAppStore(state => state.fetchUserData);
  const systemMessage = useAppStore(state => state.systemMessage);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) fetchUserData(session.user.id);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchUserData(session.user.id);
        router.replace('/');
      } else {
        router.replace('/auth');
      }
    });
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#111' }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
      </Stack>
      {systemMessage && (
        <View style={styles.systemToast}>
          <Text style={styles.systemText}>[SYSTEM] {systemMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  systemToast: {
    position: 'absolute',
    bottom: 80,
    left: 20,
    right: 20,
    backgroundColor: '#000',
    padding: 16,
    borderWidth: 1,
    borderColor: '#4caf50',
    borderRadius: 8,
    zIndex: 999,
  },
  systemText: {
    color: '#4caf50',
    fontFamily: 'monospace',
    fontWeight: 'bold',
  }
});
