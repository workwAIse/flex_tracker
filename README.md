# Flex Tracker

A mobile-first web application for tracking flexibility routines with video-guided exercises.

## Features

- 📹 **Video-Guided Exercises**: Upload a video and set timeframes for each exercise
- 🎯 **Exercise Flow Control**: Automatic progression through exercises with rest timers
- 📊 **Session Tracking**: Track completed sessions and maintain streaks
- 🔔 **Daily Reminders**: PWA push notifications for daily flexibility reminders
- 📱 **Mobile-First Design**: Optimized for mobile devices with PWA support
- 🔐 **User Authentication**: Secure authentication with Supabase Auth

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **State Management**: Zustand
- **Deployment**: Vercel

## Setup

See [SETUP.md](./SETUP.md) for detailed setup instructions.

### Quick Start

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env.local
# Fill in your Supabase credentials
```

3. **Set up Supabase:**
   - Create a Supabase project
   - Run the SQL migration from `supabase/migrations/001_initial_schema.sql`
   - Create a storage bucket named `videos`

4. **Run development server:**
```bash
npm run dev
```

5. **Initial setup:**
   - Sign up/login
   - Go to `/setup` to upload video and configure exercises

## Usage

### Initial Setup

1. **Sign Up/Login**: Create an account or sign in
2. **Upload Video**: Go to `/setup` and upload your flexibility video
3. **Configure Exercises**: Set start and end times for each exercise in the video
4. **Save Configuration**: Click "Save Exercises" to save your routine

### Starting a Session

1. From the dashboard, click "Start Session"
2. The video player will show the current exercise
3. Exercises will auto-advance when the end time is reached
4. Rest timers appear between exercises (default: 30 seconds)
5. You can manually mark exercises as complete or skip rest periods
6. The session is automatically saved when all exercises are completed

### Tracking Progress

- View your current streak on the dashboard
- See total sessions completed
- Review recent session history
- Track exercise completion over time

## Project Structure

```
flex_tracker/
├── app/                    # Next.js app router pages
│   ├── auth/              # Authentication routes
│   ├── login/             # Login page
│   ├── setup/             # Initial setup page
│   └── page.tsx           # Main dashboard
├── components/            # React components
│   ├── AuthButton.tsx
│   ├── Dashboard.tsx
│   ├── NotificationSetup.tsx
│   └── VideoPlayer.tsx
├── lib/                   # Utilities
│   ├── supabase/         # Supabase client setup
│   ├── store.ts          # Zustand state management
│   └── notifications.ts  # PWA notification utilities
├── supabase/             # Database migrations
│   └── migrations/
├── types/                # TypeScript types
└── public/               # Static assets
```

## Database Schema

- **profiles**: User profiles (extends Supabase auth.users)
- **exercises**: Exercise definitions with timeframes
- **video_config**: Video storage configuration
- **sessions**: Completed flexibility sessions
- **session_exercises**: Individual exercise completions within sessions
- **user_preferences**: User settings (rest time, reminders, etc.)

## Deployment

### Vercel

1. Push your code to GitHub
2. Import the project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

The app will automatically deploy on every push to main.

## Future Enhancements

- [ ] Exercises without video (static exercises)
- [ ] Custom rest time per exercise
- [ ] Exercise notes and personal records
- [ ] Social features (share streaks, challenges)
- [ ] Advanced analytics and progress charts
- [ ] Email reminders as fallback for non-PWA users

## License

MIT
