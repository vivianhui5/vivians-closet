# Vivian's Closet

A personal closet. Snap or upload photos of clothes; AI (Google Gemini) removes the background, smooths wrinkles and redraws each piece as a clean front view. Plan outfits, pack suitcases, put outfits on a weekly calendar, and see what you wear most.

## Run it

Needs Node 20+.

```bash
npm install
cp .env.example .env.local   # then add your Gemini key
npm run dev
```

Open http://localhost:3000 and log in (password: `password`, or whatever `APP_PASSWORD` is set to).

## Settings (`.env.local`)

| | |
|---|---|
| `GEMINI_API_KEY` | From https://aistudio.google.com/apikey (billing must be on, ~3–4¢ per photo) |
| `APP_PASSWORD` | Login password, `password` by default |
| `GEMINI_IMAGE_MODEL` | `gemini-nano-banana-3` by default; `gemini-3-pro-image` for higher quality |
| `DATA_DIR` | Local only: where photos and data are kept, `./data` by default |
| `BLOB_STORE_ID` | Set automatically on Vercel when you connect a private Blob store: photos go there (`BLOB_READ_WRITE_TOKEN` works too) |
| `DATABASE_URL` | Set automatically on Vercel when you connect Neon: closet data goes there |

Without the last two, everything is kept in `data/` on your computer.

## Deploy on Vercel (free)

1. vercel.com → **Add New → Project** → import this GitHub repo → **Deploy** (Hobby plan).
2. In the project: **Storage → Create → Blob**, access **Private** → connect it to the project.
3. **Storage → Create → Neon (Postgres)**, free plan → connect it to the project.
4. **Settings → Environment Variables:** add `GEMINI_API_KEY` and `APP_PASSWORD`.
5. **Deployments → Redeploy** so it picks up the new settings.

Every push to `main` redeploys. Free limits that matter: 1 GB of photos (~0.4 MB per piece, so ~2,500 pieces) and 10 GB of photo viewing a month. Photos are private: they're only served through the app, behind the login.

## Where things live

- `app/` – pages (closet, review, outfits, packing, calendar, stats) and API routes
- `lib/gemini.ts` – the prompts and Gemini calls
- `data/` – your photos and closet data (not in git)
- `mockups/` – the original design mockups
