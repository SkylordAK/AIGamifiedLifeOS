import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { generateSystemVoice } from '../services/aiVoice';
import * as Speech from 'expo-speech';

export interface Stat {
  focus: number;
  discipline: number;
  fitness: number;
  knowledge: number;
  mindfulness: number;
}

export interface UserData {
  id: string;
  name: string;
  level: number;
  xp: number;
  streak_days: number;
  last_active_date: string;
}

interface AppState {
  user: UserData | null;
  stats: Stat | null;
  activeQuests: any[];
  systemMessage: string | null;
  fetchUserData: (userId: string) => Promise<void>;
  completeQuest: (questId: string, xpReward: number, statType: string) => Promise<void>;
  checkAndLevelUp: () => Promise<void>;
  setSystemMessage: (msg: string | null) => void;
  clearState: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  stats: null,
  activeQuests: [],
  systemMessage: null,

  setSystemMessage: (msg) => {
    if (msg) {
      set({ systemMessage: msg });
      
      // Play Audio with extreme parameters for a robotic/system feel
      Speech.speak(msg, {
        language: 'en-GB', // British voices tend to sound more formal/cold on mobile
        pitch: 0.4, // Extremely low pitch creates a distorted, deep, non-human effect
        rate: 0.85, // Slower, methodical pacing
        volume: 1.0,
      });

      // Auto clear text message after 4 seconds
      setTimeout(() => {
        if (get().systemMessage === msg) {
          set({ systemMessage: null });
        }
      }, 4000);
    }
  },

  clearState: () => set({ user: null, stats: null, activeQuests: [], systemMessage: null }),

  fetchUserData: async (userId: string) => {
    try {
      // 1. Fetch User
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
      
      // 2. Fetch Stats
      const { data: statsData } = await supabase
        .from('stats')
        .select('*')
        .eq('user_id', userId)
        .single();

      // 3. Fetch Quests
      const today = new Date().toISOString().split('T')[0];
      const { data: questsData } = await supabase
        .from('user_quests')
        .select('*, quests(*)')
        .eq('user_id', userId)
        .eq('date', today);

      let activeQuests = questsData || [];

      // Assign new quests if none exist for today
      if (activeQuests.length === 0) {
        const { data: allQuests } = await supabase.from('quests').select('*');
        if (allQuests && allQuests.length > 0) {
          // Shuffle and pick 3 random quests
          const shuffled = allQuests.sort(() => 0.5 - Math.random());
          const selectedQuests = shuffled.slice(0, 3);
          
          const inserts = selectedQuests.map(q => ({
            user_id: userId,
            quest_id: q.id,
            date: today,
            completed: false
          }));
          
          await supabase.from('user_quests').insert(inserts);
          
          // Refetch to get the joined data
          const { data: newQuestsData } = await supabase
            .from('user_quests')
            .select('*, quests(*)')
            .eq('user_id', userId)
            .eq('date', today);
            
          activeQuests = newQuestsData || [];
        }
      }

      set({ 
        user: userData || null, 
        stats: statsData || null, 
        activeQuests: activeQuests 
      });

      // Daily Streak Logic Check
      if (userData) {
        const lastActive = userData.last_active_date;
        let newStreak = userData.streak_days;
        
        if (lastActive) {
          const lastDate = new Date(lastActive);
          const currentDate = new Date(today);
          const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

          if (diffDays === 1) {
            newStreak += 1;
            await supabase.from('users').update({ streak_days: newStreak, last_active_date: today }).eq('id', userId);
            set({ user: { ...userData, streak_days: newStreak, last_active_date: today } });
          } else if (diffDays > 1) {
            newStreak = 1;
            await supabase.from('users').update({ streak_days: newStreak, last_active_date: today }).eq('id', userId);
            set({ user: { ...userData, streak_days: newStreak, last_active_date: today } });
            
            generateSystemVoice("You missed yesterday. Streak penalty applied. Streak reset to 1.").then((msg) => {
              get().setSystemMessage(msg);
            });
          }
        } else {
          // First time logging in ever
          await supabase.from('users').update({ streak_days: 1, last_active_date: today }).eq('id', userId);
          set({ user: { ...userData, streak_days: 1, last_active_date: today } });
        }
      }

    } catch (e) {
      console.error(e);
    }
  },

  completeQuest: async (questId: string, xpReward: number, statType: string) => {
    const { user, stats } = get();
    if (!user || !stats) return;

    // 1. Mark Quest Complete
    await supabase.from('user_quests').update({ completed: true }).eq('id', questId);

    // 2. Add XP
    const newXp = user.xp + xpReward;
    
    // 3. Increment Stat
    const currentStatVal = (stats as any)[statType] || 0;
    const newStatVal = currentStatVal + 1;

    await supabase.from('stats').update({ [statType]: newStatVal }).eq('user_id', user.id);
    await supabase.from('users').update({ xp: newXp }).eq('id', user.id);

    // Update Local State
    set({
      user: { ...user, xp: newXp },
      stats: { ...stats, [statType]: newStatVal },
      activeQuests: get().activeQuests.map(q => q.id === questId ? { ...q, completed: true } : q)
    });

    // Fire AI Voice
    generateSystemVoice(`Quest Complete: +${xpReward} XP. +1 ${statType}.`).then((msg) => {
      get().setSystemMessage(msg);
    });

    // Check Level Up
    await get().checkAndLevelUp();
  },

  checkAndLevelUp: async () => {
    const { user } = get();
    if (!user) return;

    const requiredXp = Math.floor(100 * Math.pow(user.level, 1.5));
    if (user.xp >= requiredXp) {
      const newLevel = user.level + 1;
      const overflowXp = user.xp - requiredXp;

      await supabase.from('users').update({ level: newLevel, xp: overflowXp }).eq('id', user.id);
      
      set({ user: { ...user, level: newLevel, xp: overflowXp } });

      generateSystemVoice(`Level Up! You are now Level ${newLevel}.`).then((msg) => {
        get().setSystemMessage(msg);
      });
    }
  }
}));
