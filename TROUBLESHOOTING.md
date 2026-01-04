# Troubleshooting Guide

## Storage Bucket Issues

### "Bucket not found" Error

If you're getting a "Bucket not found" error when uploading videos, try these steps:

#### Option 1: Create Bucket via Supabase Dashboard (Recommended)

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Storage** in the left sidebar
4. Click **New Bucket**
5. Enter bucket name: `videos`
6. Make it **Public** (toggle the switch)
7. Click **Create Bucket**

#### Option 2: Verify Bucket Exists via SQL

Run this in the Supabase SQL Editor:

```sql
SELECT id, name, public FROM storage.buckets WHERE name = 'videos';
```

If the bucket exists, you should see a row with `id='videos'` and `public=true`.

#### Option 3: Check Environment Variables

Make sure your `.env.local` file has the correct values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

You can find these in:
- Supabase Dashboard → Project Settings → API

#### Option 4: Check Storage Policies

The bucket needs proper policies. Run this in SQL Editor:

```sql
-- Check existing policies
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'storage' 
  AND tablename = 'objects' 
  AND policyname LIKE '%videos%';
```

If no policies exist, create them:

```sql
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload videos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'videos');

-- Allow public to read
CREATE POLICY "Public can read videos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'videos');
```

## Database Schema Not Visible

If you don't see the database schema in Supabase:

1. **Check you're in the right project** - Make sure you're looking at the correct Supabase project
2. **Check Table Editor** - Go to **Table Editor** in the left sidebar to see all tables
3. **Check SQL Editor** - Run this query to see all tables:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

You should see:
- `profiles`
- `exercises`
- `video_config`
- `sessions`
- `session_exercises`
- `user_preferences`

## Common Issues

### Authentication Errors

- Make sure you're logged in
- Check that your session hasn't expired
- Try logging out and back in

### Video Upload Fails

- Check file size (should be under 50MB by default)
- Check file format (MP4, WebM, QuickTime, AVI are supported)
- Check browser console for detailed error messages

### Exercises Not Saving

- Ensure you're logged in
- Check that the `exercises` table has the `user_id` column
- Verify RLS policies are set correctly

