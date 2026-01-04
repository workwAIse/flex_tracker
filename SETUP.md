# Setup Guide

## Quick Start

### 1. Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Go to SQL Editor and run the migration:
   - Copy the contents of `supabase/migrations/001_initial_schema.sql`
   - Paste and execute in the SQL Editor

3. Create Storage Bucket:
   - Go to Storage in Supabase dashboard
   - Click "New bucket"
   - Name: `videos`
   - Make it **Public** (or configure RLS policies for authenticated access)
   - Click "Create bucket"

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

You can find these in your Supabase project settings under API.

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

### 5. Initial Setup

1. Open http://localhost:3000
2. Sign up for an account
3. Go to `/setup`
4. Upload your flexibility video
5. Configure exercises:
   - Click "Add Exercise" for each exercise
   - Set the name and description
   - Set start and end times (in seconds) for each exercise
   - Click "Save Exercises"

### 6. PWA Icons

PWA icons have been automatically generated! They are located in the `public` folder:
- `icon-192.png` (192x192px)
- `icon-512.png` (512x512px)
- `favicon.ico` (32x32px)

If you want to customize the icons, you can:
1. Replace the generated PNG files with your own designs
2. Or run `npm run generate-icons` to regenerate the default icons

The default icons feature a purple background (#9333ea) with a white "F" letter.

### 7. Push Notifications (Optional)

For push notifications to work, you'll need to:
1. Generate VAPID keys (can use web-push library or online tools)
2. Add `NEXT_PUBLIC_VAPID_PUBLIC_KEY` to `.env.local`
3. Set up a backend endpoint to send push notifications (future enhancement)

## Deployment to Vercel

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

## Testing

Run tests with:
```bash
npm test
```

## Troubleshooting

### Video upload fails
- Check that the `videos` bucket exists in Supabase Storage
- Verify the bucket is public or RLS policies allow authenticated uploads
- Check browser console for specific error messages

### Exercises not saving
- Ensure you're logged in
- Check Supabase RLS policies are correctly set
- Verify the migration was run successfully

### PWA not installing
- Ensure you have HTTPS (required for PWA)
- Check that `manifest.json` is accessible
- Verify service worker is registered (check browser DevTools > Application > Service Workers)

