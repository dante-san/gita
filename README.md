# ଶ୍ରୀମଦ୍‍ ଭଗବଦ୍‍ ଗୀତା — Bhagavad Gita in Odia, Telugu and English

Read any verse of the Bhagavad Gita in **Odia**, **Telugu** or **English**, with word meanings,
translation, commentary and recitation audio. English shows the meaning in place of the verse text;
the same Sanskrit recitation plays in every language. You can also ask a question about the verse and get a short answer
in the same language.

Live site: https://bhagabata-gita.vercel.app/gita/

## How it works

- **One screen, no page scrolling.** The verse sits on top. On phones, translation, word meanings,
  commentary and "Ask AI" are tabs below it. Change verse like turning a page: the card follows
  your finger and springs back if you let go early. On computers the arrow buttons, ← → keys and a
  two-finger sideways swipe on a trackpad turn the page the same way (`src/utils/usePageTurn.js`). On big
  screens all the text sits in one scrolling box and the AI has its own column.
- **Verses** are stored in the app itself (`public/data/<lang>/<chapter>.json`), so the site does not
  call any outside API to show them. No CORS errors, nothing breaks if an outside API goes down.
- **Audio**: the play button fills up from left to right as the verse is recited. Switching language
  keeps it playing from the same spot. "Keep playing" (the button right of play) goes on to the next
  verse by itself, so a whole chapter can be listened to. The share button (left of play) opens the
  phone's share menu, or copies the verse and link on a computer.
- **For people who cannot hear the audio**: while the recitation plays, the line being recited lights
  up and a "reciting" sign with moving bars shows beside the button, so nothing is told by sound alone.
  The A− / A+ buttons make all reading text bigger (remembered for next time).
- **Look**: the header is a small 3D Vrindavan (three.js, `src/three/vrindavan.js`): Sri Mandir of Puri in the Odisha style
  (curved ribbed tower, amalaka disc, Nila Chakra, the saffron flag, stepped pidha halls), simple blocky cows that walk
  and graze, far mountains in mist and above the clouds, drifting clouds and leaves; seen from above at 30° like an
  isometric game; a breeze with gusts moves grass, trees, leaves, flag and clouds together; the mouse moves
  only the sun (and so the shadows) and slides the clouds, kadamba trees, tulsi, flowers, grazing cows, birds, the Yamuna and
  Govardhan hill. The sun rests behind the temple and leans gently towards the mouse (or a finger on the header), so the shadows drift a little; it
  takes the verse's mood colours and becomes a moon in the cosmic mood. The temple stands on a stone
  ghat with broad steps down into the Yamuna, which winds across the meadow in S-bends. A boatman rows an
  old wooden boat along it: where the boat is shows how far you are through the whole Gita (far right at
  1.1, tied up at the ghat at 18.78), and he rows each time you move on. Devotees in saffron robes do
  sankirtan in the meadow (drum, small cymbals, raised arms, "Hare Krishna" floating up), and one does
  aarti at the ghat. The scene is full height at first and shrinks once you scroll the verse's text.
  Under it is a toolbar: the chapter and verse picker, search, read mode, and an "Aa" menu for the
  language and the text size. It loads only after the page
  is ready, separately from the main code, and only on devices that can run it smoothly; others
  (and anyone who asks for less motion or to save data) see the light drawn temple instead. New verses slide in from the side you moved
  to. All motion stops if the device asks for reduced motion.
- **AI answers** come straight from Google Gemini. Only a Gemini API key is needed. The AI only
  answers questions about the Gita and this verse (life questions are answered through the Gita's
  teaching). Anything else, and anything rude or obscene about God or anyone, gets a plain "this is not
  about the Gita" message. Obvious bad words are turned away in the browser without calling the AI.
  If someone writes that they want to hurt themselves, they get a caring message with the free
  Tele-MANAS helpline (14416) instead.
- **Every verse has its own page**, e.g. `/gita/odia/2/47/`. `npm run build` writes all ~2,100 pages
  (`scripts/prerender.mjs`) with their own title, description and share details, so Google can find
  each verse and the text shows before the app has loaded. Old `#/odia/2/47` links still work.
  `npm run cards` (after a build) draws each verse's share picture into `dist/og/` with a real
  browser, so links shared on WhatsApp show the verse in its mood colours. GitHub does this on every
  publish. To get listed on Google faster, add `https://bhagabata-gita.vercel.app/gita/sitemap.xml` in Google Search
  Console.
- **Each verse has a mood** (sorrow, battle, knowledge, peace, devotion, glory, cosmic, letting go)
  and the sky, sun or stars and accents take on its colours. Moods are in `src/constants/moodTags.js`
  (made once with `node scripts/tag-moods.mjs`, free to edit); colours are in `src/constants/moods.js`.
- The page address keeps your place, so links can be shared and the back button
  works. With no verse in the address, the app opens the last verse you read; a first-time visitor
  starts at 2.47, with a link to start from 1.1 instead. The first visit also picks the language from
  the browser's language (Odia if it can't tell). Left and right arrow keys go to the previous and
  next verse.
- The AI chat stays when you move to another verse, with a small heading for each verse's questions.
- **Search** (magnifier button): finds words in the meaning, word meanings and verse text of the
  current language, or jumps straight to a number like `2.47` (Odia/Telugu digits work too). The
  search file `public/data/<lang>/index.json` is made by `scripts/search-index.mjs` on every
  `npm run dev` / `npm run build` and loaded only when search is opened.
- **Share picture**: the share button on a verse, and "Share picture" in the search sheet, share a
  colourful 1080×1350 picture of the verse being read (`src/utils/todayCard.js`, made by
  `src/utils/versePicture.js`) with the verse's link as the caption. Computers that can't share
  pictures save it and copy the link. Each verse always gets the same colours.
  Two picture styles, switched by `SHARE_PICTURE` in `src/constants/site.js`:
  - `"v1"` – **Meaning card**: the meaning alone, large.
  - `"v2"` – **Shloka card** (the default): the shloka above the meaning. Odia and Telugu show it
    in their own script; English shows it in Devanagari, from `public/data/sanskrit.json`, made from
    the Telugu text by `scripts/search-index.mjs`.
- **Verse of the day**: same verse for everyone on a given day, linked under the picture in the
  search sheet. A red dot on the magnifier means today's verse is not seen yet.
- **Read mode** (button with a book in full-screen corners): the whole screen, one verse at a time
  (shloka, then meaning) over a slowly moving background in the chapter's colours. Swipe, arrow keys,
  space or the screen's sides move between verses; Esc closes and the page follows to the last
  verse read. "Listen" plays the recitation (the music goes quiet meanwhile); "Move on by itself"
  turns the page after the recitation, or after about the time it takes to read the verse.
  Behind the verse a faint mandala turns slowly and warm sparks rise. Each chapter has its own
  colours that fit it, set in `src/constants/chapterThemes.js`.
  Code: `src/components/ReadMode.jsx` and `ReadMode.css`, loaded only when opened.
- **Read mode music** (`src/utils/devotionalMusic.js`): made in the browser with the Web Audio API,
  so there is nothing to download and no copyright: a tanpura (Pa–Sa–Sa–low Sa), a soft drone, a
  bansuri-like flute playing slow phrases in raga Bhupali that never repeat exactly, and a temple
  bell now and then. Volume is remembered; the music button turns it off.
- **Saved verses**: the bookmark button on a verse keeps it on this device (no sign-in); the list is
  in the search sheet.
- **Offline**: `public/sw.js` keeps pages and verses you open. "Keep the whole Gita on this phone"
  downloads all 18 chapters of the current language. The site can be installed as an app
  (`public/manifest.webmanifest`, icons in `public/icons/`).
- **Older phones**: the 3D header runs a lighter version on phones and weak computers (30 frames a
  second, sharper-but-cheaper pixels, fewer leaves and grass), stops when scrolled away or the tab
  is hidden, and is skipped on very slow internet or Data Saver. A speed check 5 seconds after
  start (using the middle frame time, so one busy moment doesn't count) steps down to the lighter
  version, and then to the drawn temple, only if the device is clearly too slow twice in a row. Add `?scene=keep` to an address
  to turn this off for testing.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173/gita/
```

## Turn on the AI (just the Gemini key)

1. Make a free key at https://aistudio.google.com/apikey (use a Google Cloud project **without billing**,
   so it can never cost money; the worst case is the daily free limit running out).
2. Put it in `.env.local` (for `npm run dev`) and `.env.production` (for `npm run deploy`):

   ```
   VITE_GEMINI_API_KEY=your-key-here
   ```

   Both files are gitignored, so the key never goes into the repo.

3. **Lock the key to this site.** The key ends up inside the public page, so anyone could copy it. In
   [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), open the key:
   - *Application restrictions* → **Websites** → add `https://dante-san.github.io/*` and
     `http://localhost:5173/*`
   - *API restrictions* → **Restrict key** → only **Generative Language API**

   Use a key made only for this site. Locking a shared key to this website would break it everywhere else.

Without a key the app still works; the AI panel just says "coming soon". To use another model, set
`VITE_GEMINI_MODEL` (default `gemini-flash-lite-latest`, which follows Google's current free Flash-Lite model).

## Publish the site (GitHub Pages, automatic)

The site publishes itself with GitHub Actions (`.github/workflows/deploy.yml`):

- every push to `main`,
- once a day (so fixes made in the admin panel go live),
- or by hand: GitHub → Actions → "Publish site" → Run workflow.

It checks the code, builds every page, makes sure the first download is still small
(`npm run size`), and publishes. Nothing is published from your own computer any more.

One-time setup on GitHub:

1. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → **Variables**: add the `VITE_FIREBASE_*` values
   (see "Turn on Firebase" below). They are public by design, so variables are fine.
3. Until the AI moves to Firebase: **Secrets** → `VITE_GEMINI_API_KEY`.

`vite.config.js` sets `base: "/gita/"` to match the repo name. Change it (and `src/constants/site.js`)
if the repo is renamed.

## Update the verse data

```bash
npm run data
```

Downloads the data again from [naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel)
(MIT) for Odia and Telugu, and from [gita/gita](https://github.com/gita/gita) (public domain) for English.
It checks all verses are there, fixes the audio links, repairs known damage in the English commentary
(missing "qu" letters, "?" where commas belong), and saves it as plain UTF-8. Run one language with
`npm run data -- english` (English needs the Odia files, which give it the audio links).

## Credits

Text, translation, commentary and audio are by Swami Mukundananda, from
[holy-bhagavad-gita.org](https://www.holy-bhagavad-gita.org). Their copyright stays with them. This is a
free, non-commercial reading site. English translation and commentary are by Swami Sivananda, from
the public-domain [gita/gita](https://github.com/gita/gita) data set. The data was collected by
[naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel). See
`public/data/LICENSE-data.txt`.
