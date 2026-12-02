# A Little World of Me ♡

A warm, Pinterest scrapbook-inspired personal website, digital diary, vision board, and private life archive.

## Features

- **Home & Live Life Dashboard**: Hero Polaroid portrait, "Currently becoming..." reflection, daily thought, live database statistics, recent journal pages, upcoming target countdowns, and **Randomly discover me ♡**.
- **About Me**: Editable personal profile with automatic age calculation from birthday and profile photo upload.
- **Education & Career**: Visual education timeline, subjects, skills & programming languages, projects, and certifications.
- **Things I Love**: Scrapbook-style favourites board with custom category creation, descriptions, and photos.
- **Dreams & Goals + Vision Board**: Goal tracker with progress bars, priorities, pending/completed separation, and visual vision board.
- **My Bucket List**: Interactive checklist across 9 life categories with completion percentage, photo references, and keepsake cards.
- **My Memories**: Polaroid gallery and chronological timeline with lightbox viewer and photo uploads.
- **My Faith & Gratitude**: Favourite Bible verses, private prayer journal, gratitude entries, spiritual goals, and lessons learned.
- **Letters to Future Me**: Envelope-inspired time capsules that stay locked on the server until their opening date arrives.
- **My Wishes**: Wishing well and fulfilled-wishes memory archive.
- **Daily Journal**: Private daily diary with interactive calendar navigation, mood tracking, highlights, gratitude, and search.
- **My Achievements**: Certificate/photo archive and chronological timeline.
- **Private & Secure**: Password-hashed owner lock (`scrypt`), server-verified session tokens, protected API routes, and validated image uploads persisted in SQLite (`database.db`).

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Configure `OWNER_PASSWORD` in your environment secrets (see `.env.example`), or simply start the app and create your personal password directly on the first-run welcome screen.

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

## Project Structure

- `server.ts` — Express API server, image upload validation, and Vite/static frontend host.
- `server/auth.ts` — `scrypt` password hashing, session tokens, and route authorization middleware.
- `server/db.ts` — SQLite schema (`node:sqlite`) and initial starter scrapbook content.
- `src/pages/` — Individual scrapbook chapters (`HomePage`, `AboutPage`, `EducationPage`, `FavouritesPage`, `GoalsPage`, `BucketListPage`, `MemoriesPage`, `FaithPage`, `LettersPage`, `WishesPage`, `JournalPage`, `AchievementsPage`).
- `src/components/` — Shared Polaroid frames, modals, confirmation dialogs, login screen, chapter drawer, and Random Me reveal card.
- `uploads/` — Saved user-uploaded photographs (created automatically).
