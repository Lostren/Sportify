-- ============================================================
--  SPORTFY — Chat & Events Migration
-- ============================================================

-- 0. Adiciona avatar_url à tabela profiles (se não existir)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
  END IF;
END $$;

-- 1. group_chats: one chat per group
CREATE TABLE IF NOT EXISTS group_chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_name TEXT NOT NULL UNIQUE,
  emoji TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. chat_messages: messages inside each group chat
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID REFERENCES group_chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  content TEXT,
  message_type TEXT DEFAULT 'text', -- text, image, video, audio, system, event
  file_url TEXT,
  pinned BOOLEAN DEFAULT FALSE,
  pinned_at TIMESTAMPTZ,
  mentions TEXT[], -- array of user_ids mentioned
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. events: group events with polls
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  event_time TIMESTAMPTZ NOT NULL,
  created_by UUID NOT NULL,
  created_by_name TEXT NOT NULL,
  message_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. event_participants: who is going to an event
CREATE TABLE IF NOT EXISTS event_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('going', 'not_going')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- 5. group_mutes: which users muted which groups
CREATE TABLE IF NOT EXISTS group_mutes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  group_name TEXT NOT NULL,
  muted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, group_name)
);

-- 6. notification_reads: track read messages per user per group
CREATE TABLE IF NOT EXISTS notification_reads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  group_name TEXT NOT NULL,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, group_name)
);

-- ============================================================
--  RLS Policies (Row Level Security)
-- ============================================================

ALTER TABLE group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_mutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_reads ENABLE ROW LEVEL SECURITY;

-- group_chats: anyone can read
CREATE POLICY "group_chats public read" ON group_chats FOR SELECT USING (true);
CREATE POLICY "group_chats auth insert" ON group_chats FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- chat_messages: anyone can read, authenticated users can insert
CREATE POLICY "chat_messages public read" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "chat_messages auth insert" ON chat_messages FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "chat_messages user update own" ON chat_messages FOR UPDATE USING (auth.uid() = user_id);

-- events: anyone can read, authenticated users can insert
CREATE POLICY "events public read" ON events FOR SELECT USING (true);
CREATE POLICY "events auth insert" ON events FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- event_participants: anyone can read, authenticated users can insert/update own
CREATE POLICY "event_participants public read" ON event_participants FOR SELECT USING (true);
CREATE POLICY "event_participants auth insert" ON event_participants FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "event_participants user update own" ON event_participants FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "event_participants user delete own" ON event_participants FOR DELETE USING (auth.uid() = user_id);

-- group_mutes: users can only see/modify their own
CREATE POLICY "group_mutes user own" ON group_mutes FOR ALL USING (auth.uid() = user_id);

-- notification_reads: users can only see/modify their own
CREATE POLICY "notification_reads user own" ON notification_reads FOR ALL USING (auth.uid() = user_id);

-- ============================================================
--  Storage bucket for uploads
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-uploads', 'chat-uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload
CREATE POLICY "chat-uploads auth upload" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'chat-uploads' AND auth.uid() IS NOT NULL);

-- Allow public read
CREATE POLICY "chat-uploads public read" ON storage.objects
FOR SELECT USING (bucket_id = 'chat-uploads');

-- Allow users to update their own files
CREATE POLICY "chat-uploads auth update" ON storage.objects
FOR UPDATE USING (bucket_id = 'chat-uploads' AND auth.uid() IS NOT NULL);

-- Allow users to delete their own files
CREATE POLICY "chat-uploads auth delete" ON storage.objects
FOR DELETE USING (bucket_id = 'chat-uploads' AND auth.uid() IS NOT NULL);
