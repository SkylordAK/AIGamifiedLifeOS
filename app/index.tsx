import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAppStore } from '../src/store/useAppStore';
import { supabase } from '../src/lib/supabase';

export default function CommandCenter() {
  const user = useAppStore(state => state.user);
  const stats = useAppStore(state => state.stats);
  const activeQuests = useAppStore(state => state.activeQuests);
  const completeQuest = useAppStore(state => state.completeQuest);
  const clearState = useAppStore(state => state.clearState);

  if (!user || !stats) return <View style={styles.container}><Text style={styles.text}>Booting System...</Text></View>;

  const requiredXp = Math.floor(100 * Math.pow(user.level, 1.5));
  const progressPercent = Math.min((user.xp / requiredXp) * 100, 100);

  async function handleSignOut() {
    await supabase.auth.signOut();
    clearState();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      {/* HEADER: LEVEL & XP */}
      <View style={styles.headerRow}>
        <Text style={styles.header}>COMMAND CENTER</Text>
        <Text style={styles.streakText}>🔥 {user.streak_days} DAYS</Text>
      </View>

      <View style={styles.levelCard}>
        <Text style={styles.playerName}>{user.name?.toUpperCase() || 'PLAYER'}</Text>
        <Text style={styles.levelText}>LEVEL {user.level}</Text>
        <Text style={styles.xpText}>{user.xp} / {requiredXp} XP</Text>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      {/* DAILY QUESTS */}
      <Text style={styles.sectionTitle}>DAILY QUESTS</Text>
      {activeQuests.length === 0 && (
        <Text style={styles.emptyText}>No quests assigned.</Text>
      )}
      {activeQuests.map(q => {
        const isCompleted = q.completed;
        return (
          <View key={q.id} style={[styles.questCard, isCompleted && styles.questCardCompleted]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.questTitle, isCompleted && styles.textCompleted]}>{q.quests?.title}</Text>
              <Text style={styles.questReward}>+{q.quests?.xp_reward} XP | {q.quests?.stat_type.toUpperCase()}</Text>
            </View>
            
            {!isCompleted ? (
              <TouchableOpacity 
                style={styles.completeBtn}
                onPress={() => completeQuest(q.id, q.quests?.xp_reward, q.quests?.stat_type)}
              >
                <Text style={styles.completeBtnText}>COMPLETE</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.completedBadge}>
                <Text style={styles.completedBadgeText}>DONE</Text>
              </View>
            )}
          </View>
        );
      })}

      {/* STATS MATRIX */}
      <Text style={[styles.sectionTitle, { marginTop: 20 }]}>PLAYER STATS</Text>
      <View style={styles.statsContainer}>
        {Object.entries(stats).filter(([k]) => k !== 'id' && k !== 'user_id').map(([key, val]) => (
          <View key={key} style={styles.statRow}>
            <Text style={styles.statName}>{key.toUpperCase()}</Text>
            <Text style={styles.statValue}>{val as number}</Text>
          </View>
        ))}
      </View>

      {/* FOOTER */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
        <Text style={styles.logoutText}>SYSTEM LOGOUT</Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 40, marginBottom: 20 },
  header: { color: '#fff', fontSize: 20, fontWeight: 'bold', letterSpacing: 1 },
  streakText: { color: '#ff9800', fontSize: 16, fontWeight: 'bold' },
  text: { color: '#fff', marginTop: 50, textAlign: 'center' },
  levelCard: { backgroundColor: '#222', padding: 20, borderRadius: 12, marginBottom: 30, borderWidth: 1, borderColor: '#333' },
  playerName: { color: '#888', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, marginBottom: 5 },
  levelText: { color: '#4caf50', fontSize: 32, fontWeight: 'bold' },
  xpText: { color: '#888', fontSize: 14, marginTop: 5, marginBottom: 15 },
  progressBarBg: { height: 8, backgroundColor: '#000', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#4caf50' },
  sectionTitle: { color: '#888', fontSize: 14, fontWeight: 'bold', marginBottom: 15, letterSpacing: 1 },
  questCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#222', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#333', borderLeftWidth: 4, borderLeftColor: '#4caf50' },
  questCardCompleted: { opacity: 0.5, borderLeftColor: '#333' },
  questTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  textCompleted: { textDecorationLine: 'line-through', color: '#888' },
  questReward: { color: '#4caf50', fontSize: 12, fontWeight: 'bold' },
  completeBtn: { backgroundColor: '#4caf50', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 4 },
  completeBtnText: { color: '#000', fontWeight: 'bold', fontSize: 12 },
  completedBadge: { paddingHorizontal: 15, paddingVertical: 8 },
  completedBadgeText: { color: '#4caf50', fontWeight: 'bold', fontSize: 12 },
  emptyText: { color: '#888', fontStyle: 'italic', marginBottom: 20 },
  statsContainer: { backgroundColor: '#222', borderRadius: 12, padding: 15, marginBottom: 30, borderWidth: 1, borderColor: '#333' },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#333' },
  statName: { color: '#ccc', fontSize: 16, fontWeight: 'bold' },
  statValue: { color: '#4caf50', fontSize: 18, fontWeight: 'bold' },
  logoutBtn: { marginTop: 10, padding: 15, borderWidth: 1, borderColor: '#ff4444', borderRadius: 8, alignItems: 'center' },
  logoutText: { color: '#ff4444', fontWeight: 'bold', letterSpacing: 1 }
});
