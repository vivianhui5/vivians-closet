# Vivian's Closet

My closet, online. Snap a photo of a piece and AI cleans it into a simple front view. Then plan outfits on a calendar, pack suitcases, and see what I wear most.

![Closet](docs/closet.jpg)

![Calendar](docs/calendar.jpg)

![Library](docs/library.jpg)

## Run it

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000. The password is `APP_PASSWORD` (`password` by default).

## Deploy

On Vercel (free): import the repo, add a private **Blob** store and **Neon** under Storage, set `GEMINI_API_KEY` and `APP_PASSWORD`, and redeploy.
