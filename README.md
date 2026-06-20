# Framefinder

A responsive movie discovery app built with Next.js, Tailwind CSS, the TMDB API, and Google Gemini. Browse curated movie lists, search by title as you type, ask AI for personalized picks, preview trailers, and keep favorites between visits.

## Tech stack

- Next.js App Router and React
- Tailwind CSS 4 with a small custom layer for cinematic media and preview animations
- TMDB for movie data, artwork, metadata, and trailer records
- Google Gemini for natural-language recommendations

## Features

- Popular, top-rated, and upcoming movie collections
- Exactly 12 movies per page with manual Previous / Next pagination
- Debounced title search with live results
- Detail modal with overview, genres, runtime, rating, and director
- In-modal YouTube trailer playback when TMDB provides a trailer
- Random featured movie with a muted cinematic trailer background
- Delayed trailer previews when hovering movie posters on desktop
- Gemini-powered recommendations resolved against real TMDB titles
- Favorites saved in `localStorage`
- Loading, error, and empty states
- Responsive layout for mobile, tablet, and desktop
- Server-side API proxy so TMDB credentials are not exposed to the browser

## Run locally

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

3. Add either your TMDB API Read Access Token or v3 API key to `.env.local`. Add `GEMINI_API_KEY` to enable AI Picks.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## API

Movie data and artwork come from [The Movie Database (TMDB)](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

## Deployment

Deploy to Vercel and add the TMDB and Gemini environment variables in Project Settings → Environment Variables. Both secrets stay inside Next.js Route Handlers; no database is required.
