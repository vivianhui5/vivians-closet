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
| `DATA_DIR` | Where photos and data are kept, `./data` by default |

## Deploy on Render

The app keeps photos and data on disk and polishes photos in the background, so it needs an always-on server with a disk (Render's Starter plan or higher, not the free plan).

1. On render.com: **New → Web Service**, connect this GitHub repo.
2. **Build command:** `npm install && npm run build` · **Start command:** `npm start`
3. **Instance type:** Starter.
4. **Disks → Add disk:** mount path `/var/data`, size 5 GB.
5. **Environment:** `GEMINI_API_KEY` = your key, `APP_PASSWORD` = your password, `DATA_DIR` = `/var/data`.
6. Deploy. Every push to `main` redeploys; the disk keeps your closet.

Cost: about $7/month for the server plus $0.25/GB/month for the disk (1,000 pieces ≈ 3–6 GB ≈ $1–2), and Gemini at ~3–4¢ per photo when you add it.

## Where things live

- `app/` – pages (closet, review, outfits, packing, calendar, stats) and API routes
- `lib/gemini.ts` – the prompts and Gemini calls
- `data/` – your photos and closet data (not in git)
- `mockups/` – the original design mockups
