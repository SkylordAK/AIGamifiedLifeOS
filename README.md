# AIGamifiedLifeOS — Gamified Life Operating System

A React Native / Expo mobile app that turns your daily life into a game. Track habits, complete quests, earn XP, level up, and compete on leaderboards — all backed by Supabase for real-time sync across devices.

![React Native](https://img.shields.io/badge/React_Native-0.74-61DAFB?logo=react) ![Expo](https://img.shields.io/badge/Expo-51-000020?logo=expo) ![Supabase](https://img.shields.io/badge/Supabase-2.x-3ECF8E?logo=supabase) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)

---

## Features

- **Habit tracking** — create daily, weekly, or custom-cadence habits
- **Quest system** — multi-step quests with XP rewards and completion milestones
- **XP + levelling** — earn experience points for every completed task or habit streak
- **Streak tracking** — visual streak counters with freeze protection
- **Leaderboard** — real-time ranking against friends via Supabase
- **Push notifications** — reminder notifications via Expo Notifications
- **Offline support** — local state persists between sessions; syncs on reconnect

---

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go app on your phone, or an Android/iOS emulator
- Supabase project (free tier works)

### Installation

```bash
git clone https://github.com/SkylordAK/AIGamifiedLifeOS.git
cd AIGamifiedLifeOS
npm install
```

### Environment Setup

Create an `app.json` extra block or a `.env` file with your Supabase credentials:

```json
{
  "expo": {
    "extra": {
      "supabaseUrl": "https://your-project.supabase.co",
      "supabaseAnonKey": "your-anon-key"
    }
  }
}
```

> Never hardcode credentials in source files. The app reads them from `Constants.expoConfig.extra` at runtime.

### Run

```bash
# Development (Expo Go)
npx expo start

# Android emulator
npx expo run:android

# iOS simulator (macOS only)
npx expo run:ios
```

---

## Project Structure

```
src/
├── app/              # Expo Router screens
│   ├── (tabs)/       # Tab navigator screens (Home, Quests, Habits, Profile)
│   └── _layout.tsx   # Root layout
├── components/       # Shared UI components
├── hooks/            # Custom React hooks
├── lib/
│   └── supabase.ts   # Supabase client (reads credentials from Expo config)
└── types/            # TypeScript type definitions
```

---

## Supabase Schema

Key tables:

| Table | Purpose |
|-------|---------|
| `users` | Profile, XP total, level, current streak |
| `habits` | Habit definitions with cadence and XP reward |
| `habit_logs` | Completion records per user per day |
| `quests` | Multi-step quest definitions |
| `quest_progress` | Per-user quest completion state |
| `leaderboard` | Materialised view of XP rankings |

---

## Tech Stack

- **React Native** + **Expo** — cross-platform mobile
- **Expo Router** — file-based navigation
- **Supabase** — Postgres database, Auth, real-time subscriptions
- **TypeScript** — end-to-end type safety
- **Expo Notifications** — push reminders

---

## License

MIT
