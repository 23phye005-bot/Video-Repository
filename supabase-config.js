/* ================================================
   PHYSICSVAULT — supabase-config.js

   HOW TO SET UP (FREE — No credit card needed)
   ─────────────────────────────────────────────
   STEP 1 : Go to https://supabase.com → Sign Up
   STEP 2 : New Project → give it a name & password
   STEP 3 : Project Settings → API
            Copy "Project URL" and "anon public" key
   STEP 4 : Paste them below and save this file

   STEP 5 : Create Storage bucket
            Sidebar → Storage → New Bucket
            Name: videos   ✅ Public bucket → Save

   STEP 6 : Create Database table
            Sidebar → SQL Editor → New Query → Run:

   create table videos (
     id           uuid default gen_random_uuid() primary key,
     title        text not null,
     description  text,
     storage_path text not null,
     public_url   text not null,
     filename     text,
     created_at   timestamp with time zone default now()
   );
   alter table videos disable row level security;

   STEP 7 : Open index.html in your browser — done!
================================================ */

var SUPABASE_URL  = 'YOUR_SUPABASE_PROJECT_URL';
var SUPABASE_ANON = 'YOUR_SUPABASE_ANON_KEY';

var supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
var BUCKET   = 'videos';
