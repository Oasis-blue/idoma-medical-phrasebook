# Idoma Medical Phrasebook & Clinical Communication Tool

Clinical history-taking and bedside communication guide for medical students and health workers, grounded in the **Idoma Medical Phrasebook** by **Alex Sunday Okoh** (Federal University of Health Sciences, Otukpo — FUHSO).

## Important Tone & Clinical Disclaimer
Idoma is a tonal language where pitch patterns can change meaning, and written spelling alone cannot capture tone. Treat entries as a clinical communication aid and verify pronunciation and clinical register aloud with native speakers and clinical reviewers—especially entries marked unconfirmed or missing.

## Repository Structure
- `index.html` — Main app shell, tabs, Listen Mode response cards, submission/audio forms, and Admin view
- `css/styles.css` — Layout and high-contrast Bedside Mode styles
- `js/config.js` — Supabase project URL and `anon` public key
- `js/db.js` — Supabase/RPC client; bundled seed data supports public phrase browsing, but contributor/admin authentication and protected writes require a live Supabase connection
- `js/audio-matcher.js` — Microphone recording and candidate best-match comparison for Listen Mode
- `js/app.js` — Phrase Finder, search/filters, Practice Mode, credits, moderation UI, and Admin controls
- `data/seed-phrases.json` — Structured starter entries from the phrasebook draft (including syllables, phonetic hints, tone notes, and verification statuses)
- `supabase/schema.sql` — PostgreSQL tables, `idoma-audio` storage bucket, RLS policies, and RPC functions for access codes, daily limits, duplicate/variation checks, and admin moderation

## Quick Setup

1. Push the repository to GitHub and enable **GitHub Pages**.
2. In **Supabase SQL Editor**, run `supabase/schema.sql`. The schema creates the tables, policies and RPCs; it intentionally does **not** insert default contributors or access codes.
3. In `js/config.js`, set the Supabase **Project URL** and **anon public key**. The anon key is intended for browser use; never put a service-role key in the client or repository.
4. Create the first administrator directly in Supabase SQL Editor using a unique, high-entropy access code. Keep that code private and do not commit it to source control. For example:

   ```sql
   insert into public.contributors
     (full_name, role_title, access_code, is_admin, show_in_credits, is_active)
   values
     ('Phrasebook Administrator', 'Administrator', '<REPLACE_WITH_A_PRIVATE_RANDOM_CODE>', true, false, true);
   ```

5. Sign in through the app with that privately provisioned administrator code. Use Admin Studio to create and manage contributor accounts; do not use a hard-coded or shared default code.

### Authentication and offline behaviour

- Public phrase browsing can use the bundled seed data when the live database is unavailable.
- Contributor/admin sign-in is disabled without a live Supabase connection and server-side code verification.
- Protected contributor actions, moderation and audio uploads require a valid active account verified by the Supabase RPCs.
- Local/demo contributor records do not grant authentication or administrator privileges. There is no built-in default admin access code.

## Future AI Integration Path
Because phrases, syllables, tone notes, and approved audio clips are stored in structured PostgreSQL tables (`phrases`, `audio_clips`), future AI features (such as clinical symptom clustering, study question generation, or reference audio matching) can query verified records directly rather than relying on unverified free-text guesswork.

Acoustic Speech Recognition (Fine-Tuned Whisper / Wav2Vec2): Every approved audio clip your contributors record in idoma-audio—paired with its verified text and dialect tag—is a labeled speech dataset. Once you accumulate 200–500+ verified clips across Otukpo, Enone, Agatu, and Otukpa speakers, you can fine-tune a small speech model (like whisper-small or Meta's MMS — Massively Multilingual Speech, which already covers 1,100+ languages) to recognize patient responses far more accurately than raw DTW spectral matching.
