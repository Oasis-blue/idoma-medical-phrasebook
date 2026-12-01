# Contributor authentication safety review — 1 December 2026

## Finding

The public browser bundle previously contained fixed contributor access-code values in its offline/demo fallback contributor list, including an administrator-labelled local entry. Although live mode uses the Supabase `verify_contributor_code` RPC, shipping fixed access codes in public JavaScript creates unnecessary credential exposure and makes local demo authentication look like a real security boundary.

The repository's current SQL schema defines server-side verification and admin RPC checks against active contributor rows. The SQL schema inspected here does not itself insert the browser fallback accounts. This repository review cannot inspect the live Supabase contributor table, so it cannot establish whether any previously exposed fallback code was also reused for a live account.

## Changes made

- Removed fixed access-code values from the browser fallback contributor metadata.
- Removed administrator privilege from all public/demo fallback credit entries.
- Disabled contributor/admin authentication when the app is in offline/demo mode.
- Prevented a browser-stored session from being restored unless the live Supabase client is configured.
- Kept live sign-in routed through the existing `verify_contributor_code` RPC; existing server-side admin RPC checks remain the authority for privileged actions.
- Added automated tests for offline login rejection, stale-session clearing, and server-side verification routing.

## Required operator action

If any active live contributor or administrator account reused one of the old browser fallback codes, treat that code as exposed and rotate it in the Phrasebook Admin Studio. This code change does not rotate database credentials and does not modify the live contributor table.

## Scope and safety

- No Supabase database rows, access codes, phrases, submissions, audio clips, or storage objects were changed.
- No Supabase schema migration is required.
- Offline phrase browsing and public term requests remain available; contributor submissions and audio uploads require the live database and a server-verified contributor session.
- A static-code review is not a substitute for a live authorization test against the deployed Supabase project.
