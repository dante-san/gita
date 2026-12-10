# ଶ୍ରୀମଦ୍‍ ଭଗବଦ୍‍ ଗୀତା — Bhagavad Gita in Odia and Telugu

Read any verse of the Bhagavad Gita in **Odia** or **Telugu**, with word meanings, translation,
commentary and recitation audio. You can also ask a question about the verse and get a short answer
in the same language.

Live site: https://dante-san.github.io/gita/

## How it works

- **Verses** are stored in the app itself (`public/data/<lang>/<chapter>.json`), so the site does not
  call any outside API to show them. GitHub Pages serves them like any other file, which means
  there are no CORS errors and nothing breaks if an outside API goes down.
- **AI answers** come from a small Cloudflare Worker (`worker/`) that keeps the Gemini API key secret.
  Without it, the app still works and the Ask panel says "coming soon".
- The page address keeps your place, e.g. `#/odia/2/47` or `#/telugu/18/78`, so you can share links
  and the back button works. Left and right arrow keys go to the previous and next verse.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173/gita/
```

## Deploy the site (GitHub Pages)

```bash
npm run deploy       # builds and pushes dist/ to the gh-pages branch
```

`vite.config.js` sets `base: "/gita/"` to match the repo name. Change it if the repo is renamed.

## AI worker (optional)

1. Get a free Gemini API key at https://aistudio.google.com/apikey
2. Set up the worker:

   ```bash
   cd worker
   npm install
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY
   npm run deploy      # prints a URL like https://gita-ai.<you>.workers.dev
   ```

3. Put that URL in `.env.production` as `VITE_AI_URL=...`, then run `npm run deploy` again for the site.

For local testing, create `worker/.dev.vars`:

```
GEMINI_API_KEY=your-key
DATA_BASE_URL=http://localhost:5173/gita/data
```

Then run `npm run dev` in `worker/` and set `VITE_AI_URL=http://localhost:8787` in `.env`.

Settings in `worker/wrangler.toml`:

| Setting | What it does |
| --- | --- |
| `ALLOWED_ORIGINS` | Sites allowed to call the worker. Requests from other sites get a 403. |
| `DATA_BASE_URL` | Where the worker reads verse text from (your live site). |
| `GEMINI_MODEL` | Model name. `gemini-flash-lite-latest` follows Google's current free Flash-Lite model. |
| `AI_LIMITER` | Each visitor can ask 10 questions a minute. |

The worker reads the verse text itself and never trusts text sent by the browser.

## Update the verse data

```bash
npm run data
```

This downloads the data again from
[naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel) (MIT), checks that all
700 verses are there, and saves it as plain UTF-8.

## Credits

Text, translation and commentary are by Swami Mukundananda, from
[holy-bhagavad-gita.org](https://www.holy-bhagavad-gita.org). Their copyright stays with them. This is a free,
non-commercial reading site. The data was collected by
[naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel). See
`public/data/LICENSE-data.txt`.
