-- LevelUp AI - Supabase Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: users (extends auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  level INT DEFAULT 1,
  xp INT DEFAULT 0,
  streak_days INT DEFAULT 0,
  last_active_date DATE
);

-- Table: stats
CREATE TABLE public.stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  focus INT DEFAULT 0,
  discipline INT DEFAULT 0,
  fitness INT DEFAULT 0,
  knowledge INT DEFAULT 0,
  mindfulness INT DEFAULT 0
);

-- Table: quests (Bank of all possible quests)
CREATE TABLE public.quests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  stat_type TEXT NOT NULL,
  xp_reward INT NOT NULL,
  difficulty INT NOT NULL
);

-- Table: user_quests (Assigned quests per user per day)
CREATE TABLE public.user_quests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  quest_id UUID REFERENCES public.quests(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT FALSE,
  date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- Function: create_user_profile
-- Automatically creates a user profile and stats row upon sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, name, level, xp, streak_days, last_active_date)
  VALUES (new.id, new.raw_user_meta_data->>'name', 1, 0, 0, CURRENT_DATE);

  INSERT INTO public.stats (user_id)
  VALUES (new.id);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: on auth.users sign-up
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Seed some default quests
INSERT INTO public.quests (title, stat_type, xp_reward, difficulty) VALUES
('Read for 20 minutes', 'knowledge', 50, 1),
('Complete a 30-minute workout', 'fitness', 100, 2),
('10 minutes of meditation', 'mindfulness', 40, 1),
('Deep work session (90 mins)', 'focus', 150, 3),
('Wake up early (before 7 AM)', 'discipline', 80, 2),
('Drink 2 liters of water', 'fitness', 30, 1),
('Learn a new concept', 'knowledge', 60, 2),
('Avoid social media until noon', 'discipline', 120, 3),
('Journal 3 things you are grateful for', 'mindfulness', 40, 1),
('Complete 1 urgent task immediately', 'focus', 60, 2);

-- Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

-- RLS Policies: users can only see and edit their own data
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own stats" ON public.stats FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own stats" ON public.stats FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view own quests" ON public.user_quests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own quests" ON public.user_quests FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own quests" ON public.user_quests FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone can view quests bank" ON public.quests FOR SELECT USING (true);
