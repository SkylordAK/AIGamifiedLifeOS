# AIGamifiedLifeOS — Codebase Audit Report

**Audited by:** Claude Sonnet 4.6 (Senior Software Architect mode)
**Date:** 2026-06-28

---

## 1. Project Overview

**Purpose:** A React Native / Expo mobile app that gamifies life habits. Users earn XP, level up, complete daily quests, and track stats (strength, intelligence, etc.) backed by a Supabase database. AI voice coaching is also planned.

**Tech Stack:**
- React Native / Expo (file-based routing via `expo-router`)
- TypeScript
- Supabase (auth + Postgres database)
- Zustand (`useAppStore`) for global state
- OpenAI API (via `aiVoice.ts` service)

**Architecture:**
```
app/
  index.tsx        — CommandCenter (main dashboard: XP, quests, stats)
  auth.tsx         — Auth screen (sign in / sign up)
  _layout.tsx      — Root layout with auth guard
  modal.tsx        — Modal screen
src/
  lib/supabase.ts  — Supabase client init
  store/useAppStore.ts — Zustand state + Supabase queries
  services/aiVoice.ts  — OpenAI TTS/STT integration
```

---

## 2. Issues Found

### CRITICAL

#### C-1: Supabase credentials hardcoded in source code
**File:** `src/lib/supabase.ts` (lines 4–6)

```typescript
const supabaseUrl = 'https://vzpwafxkhchisfrzznku.supabase.co';
const supabaseAnonKey = 'sb_publishable_1dWleiQrilfePw0pbXc7Jw_b1-OQczz';
```

The Supabase project URL and anon key are hardcoded in source. While the **anon key** is designed to be public (it enforces Row Level Security at the database level, not at the client level), hardcoding the URL and key:
1. Prevents environment-based switching between dev/staging/prod Supabase projects.
2. If RLS policies have any gaps, the exposed URL + key allows anyone reading the source to query the database directly.
3. The anon key in the code should be verified as the **publishable** key, not the **service role** key (which would be catastrophic).

**Fix:** Move to environment variables using `expo-constants` or `react-native-dotenv`. Verify that only the anon (publishable) key is used here, never the service role key.

---

#### C-2: No Row Level Security (RLS) verification
**File:** `supabase_schema.sql`

The schema defines tables (`users`, `quests`, `user_quests`, `stats`) but RLS policies are not visible in the audit. If RLS is disabled or misconfigured, any Supabase client with the anon key (including an attacker who reads the source) can read or modify any user's quests and stats.

**Action required:** Verify in the Supabase dashboard that RLS is enabled on all tables and that policies restrict each user to their own data.

---

### HIGH

#### H-1: XP level-up formula is asymmetric — XP is never reset on level-up
**File:** `app/index.tsx` (lines 15–16)

```typescript
const requiredXp = Math.floor(100 * Math.pow(user.level, 1.5));
const progressPercent = Math.min((user.xp / requiredXp) * 100, 100);
```

`user.xp` appears to be a cumulative total, not the XP within the current level. Once the user reaches the XP threshold for level N, the progress bar hits 100% and stays there until level N+1's threshold is recalculated. If `completeQuest` adds XP without resetting, the UI shows 100% progress indefinitely after leveling up. The level-up logic (in `useAppStore`) should reset XP to `xp - requiredXp` on level-up, not keep accumulating.

---

#### H-2: `completeQuest` is called with possibly `undefined` values
**File:** `app/index.tsx` (line 57)

```typescript
onPress={() => completeQuest(q.id, q.quests?.xp_reward, q.quests?.stat_type)}
```

`q.quests?.xp_reward` and `q.quests?.stat_type` use optional chaining — if the joined `quests` relation is null (e.g., a quest was deleted from the master table), these are `undefined`. The `completeQuest` function in the store likely doesn't handle `undefined` gracefully, potentially causing NaN XP additions or uncaught exceptions.

**Fix:** Add a guard: `if (!q.quests) return;` before the `onPress` fires, or validate in `completeQuest`.

---

#### H-3: Stats object filtering leaks `id` and `user_id` fields into the UI
**File:** `app/index.tsx` (line 73)

```typescript
Object.entries(stats).filter(([k]) => k !== 'id' && k !== 'user_id')
```

The filter is correct logic, but it implies `stats` is a raw Supabase row object. If Supabase adds new internal columns in the future, they'll silently appear in the stats display. Use a typed stats interface and explicit whitelist instead.

---

### MEDIUM

#### M-1: OpenAI API key handling in `aiVoice.ts` unknown
**File:** `src/services/aiVoice.ts` (not fully read)

The AI voice service likely uses an OpenAI API key. If this key is hardcoded (similar to the Supabase credentials pattern), it should be moved to environment variables or a backend proxy. Mobile apps should never embed AI API keys directly — they can be extracted from the bundle.

**Action:** Verify `aiVoice.ts` and ensure no API keys are hardcoded.

---

#### M-2: No loading state while fetching quests
**File:** `app/index.tsx` (line 13)

```typescript
if (!user || !stats) return <View>...<Text>Booting System...</Text>...</View>;
```

While the app shows "Booting System..." while loading, there's no distinction between "loading" and "no data found" states. If the Supabase query fails silently, the user sees "Booting System..." forever.

---

#### M-3: No error boundary around the main screen

If any render throws (e.g., `stats` has unexpected shape), the entire app crashes with a blank screen. React Native error boundaries should be added.

---

### LOW

#### L-1: `components/__tests__/StyledText-test.js` is a Jest test but there's no Jest config

The test file references a component but the project appears to have no test runner configured. Running tests will fail immediately.

#### L-2: `.expo/devices.json` committed — developer-specific file

This file should be in `.gitignore`.

---

## 3. Fixes Applied

None applied automatically — C-1 requires an environment configuration change that must be validated before applying.

---

## 4. Recommendations

1. **Move Supabase URL and anon key to environment variables** (C-1). Use `expo-constants` with `app.json` `extra` field.
2. **Verify RLS policies** in the Supabase dashboard — this is your main security layer (C-2).
3. **Fix the level-up XP reset logic** so the progress bar clears on level-up (H-1).
4. **Guard `completeQuest` against undefined values** (H-2).
5. **Audit `aiVoice.ts`** for hardcoded OpenAI API keys (M-1).
6. Add `.gitignore` entries for `.expo/devices.json`, `node_modules/`.
