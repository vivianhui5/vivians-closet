# Vivian's Closet

A personal closet. Snap or upload photos of clothes; AI (Google Gemini) removes the background, smooths wrinkles and redraws each piece as a clean front view. Plan outfits and put them on a weekly calendar.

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

## Where things live

- `app/` – pages (closet, review, outfits, calendar) and API routes
- `lib/gemini.ts` – the prompts and Gemini calls
- `data/` – your photos and closet data (not in git)
- `mockups/` – the original design mockups
