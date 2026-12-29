<div align="center">

# ଶ୍ରୀମଦ୍‍ ଭଗବଦ୍‍ ଗୀତା · Bhagavad Gita

**Read, hear and ask about every verse of the Bhagavad Gita in Odia, Telugu and English.**

[**Open the site → bhagabata-gita.vercel.app/gita**](https://bhagabata-gita.vercel.app/gita/)

Free · No sign-in · No ads · Works offline · Can be added to the home screen like an app

</div>

![The site on a computer: a small 3D temple and river at the top, the verse in the middle, the AI helper on the right](docs/screenshots/desktop-odia.jpg)

---

## Contents

- [Why this site](#why-this-site)
- [A walk through the site](#a-walk-through-the-site)
  - [Three languages, same verse](#1-three-languages-same-verse)
  - [One verse at a time](#2-one-verse-at-a-time)
  - [Listen, and see the line being recited](#3-listen-and-see-the-line-being-recited)
  - [The 3D header](#4-the-3d-header)
  - [Ask a question about the verse](#5-ask-a-question-about-the-verse)
  - [Search, verse of the day and saved verses](#6-search-verse-of-the-day-and-saved-verses)
  - [Share a verse as a picture](#7-share-a-verse-as-a-picture)
  - [Read mode](#8-read-mode)
  - [Language and text size](#9-language-and-text-size)
- [Built for cheap phones and slow internet](#built-for-cheap-phones-and-slow-internet)
- [How it is built](#how-it-is-built)
- [Run it on your computer](#run-it-on-your-computer)
- [Turn on the AI](#turn-on-the-ai)
- [Publish the site](#publish-the-site)
- [Update the verse data](#update-the-verse-data)
- [Credits](#credits)

---

## Why this site

Most Gita sites are in English or Hindi. Many people in Odisha and Andhra/Telangana read best in
their own script, and many older readers want to **hear** the shloka, not only read it. This site
puts all 700 verses in **Odia**, **Telugu** and **English** with:

- the shloka in the reader's own script,
- the meaning, word-by-word meanings and the commentary,
- the Sanskrit recitation, with the line being recited lit up,
- a small AI helper that explains the verse in simple words, in the same language.

Everything is kept on one calm screen, so it feels like reading a book, not using a website.

---

## A walk through the site

### 1. Three languages, same verse

<table>
<tr>
<td align="center"><img src="docs/screenshots/phone-odia.jpg" width="250" alt="Verse 2.47 in Odia"><br><b>Odia</b></td>
<td align="center"><img src="docs/screenshots/phone-telugu.jpg" width="250" alt="Verse 2.47 in Telugu"><br><b>Telugu</b></td>
<td align="center"><img src="docs/screenshots/phone-english.jpg" width="250" alt="Verse 2.47 in English"><br><b>English</b></td>
</tr>
</table>

**What it is:** The same verse (here Chapter 2, Verse 47) in each language. All buttons, labels and
numbers switch too, so Odia shows Odia digits (୨.୪୭) and Telugu shows Telugu digits.

**Why it is like this:**
- Odia and Telugu show the **shloka in their own script**, because most readers there cannot read
  Devanagari.
- English shows the **meaning in place of the shloka**. English readers mostly want the meaning
  first; the Sanskrit recitation still plays the same.
- The first visit picks the language from the phone's language. After that the site remembers it.
- A first-time visitor lands on **2.47**, the best-known verse, with a "Start from the first verse"
  link right under it for anyone who wants to begin at 1.1.

### 2. One verse at a time

<table>
<tr>
<td align="center"><img src="docs/screenshots/phone-word-meanings.jpg" width="260" alt="Word meanings tab on a phone"><br><b>Word meanings</b></td>
<td align="center"><img src="docs/screenshots/phone-commentary.jpg" width="260" alt="Commentary tab on a phone"><br><b>Commentary</b></td>
</tr>
</table>

**What it is:** The verse card sits on top. Under it, tabs for **Meaning**, **Word meanings**,
**Commentary** and **Ask AI**.

**Why it is like this:**
- On a phone, a long page of meaning + word meanings + commentary is hard to find your way in.
  Tabs keep each part one tap away, and the tabs stay pinned at the top while you scroll.
- **Change verse like turning a page:** swipe the card left or right. It follows your finger and
  springs back if you let go early. On a computer the arrow buttons, the ← → keys and a two-finger
  sideways swipe on a trackpad do the same.
- On a big screen there is room for everything, so all the text sits in one column and the AI
  gets its own column on the right (see the first picture).
- **Every verse has its own address**, for example `/gita/odia/2/47/`. You can share it, bookmark it,
  and the browser's back button works. With no verse in the address, the site opens the last verse
  you read.

### 3. Listen, and see the line being recited

![The verse card while the recitation plays: the first line is lit up and a "reciting" sign with moving bars shows on the left](docs/screenshots/audio-playing.jpg)

**What it is:** The big red **Listen** button plays the Sanskrit recitation of the verse. The button
fills from left to right as it plays. The line being recited lights up.

**Why it is like this:**
- **For people who cannot hear the audio**, nothing is told by sound alone: the lit-up line and the
  "reciting" sign with moving bars show what is playing.
- **Keep playing** (the button to the right) goes on to the next verse by itself, so you can listen
  to a whole chapter while doing other things.
- Switching language keeps the audio playing from the same spot.
- The **share** and **bookmark** buttons sit next to Listen so the three things people do most with
  a verse are in one row.

### 4. The 3D header

![The 3D header: Sri Mandir of Puri on a stone ghat, a winding river, palms, cows, deer and peacocks](docs/screenshots/scene-header.jpg)

<img src="docs/screenshots/scene-temple.jpg" alt="Close-up of the temple, the ghat steps and devotees doing sankirtan" width="100%">

**What it is:** A small living Vrindavan drawn with three.js: **Sri Mandir of Puri** in the Odisha
style (curved ribbed tower, Nila Chakra, saffron flag) on a stone ghat, the **Yamuna** winding
across a meadow, cows grazing, deer, peacocks, egrets, lotus beds and floating diyas, and devotees
doing sankirtan in the meadow. A breeze moves the grass, trees, flag and clouds together.

**Why it is there:**
- **It shows how far you are in the Gita.** A boatman rows a small boat along the river. At 1.1 the
  boat is far to the right; at 18.78 it is tied up at the temple ghat. Each time you move to the
  next verse, he rows a little.
- **It shows the verse's mood.** Each verse has a mood (sorrow, battle, knowledge, peace, devotion,
  glory, cosmic, letting go), and the sky, sun and accents take on its colours. In the cosmic
  verses of Chapter 11 the sun becomes a moon:

![The same scene at night for the cosmic mood of Chapter 11](docs/screenshots/scene-cosmic.jpg)

- Moving the mouse (or a finger on the header) gently moves the sun, so the shadows drift.
- The scene is a slim strip that **keeps one height while you read**, so nothing in it jumps when you
  scroll.
- It loads **after** the page is ready, in its own file, and only on devices that can run it
  smoothly. Others, and anyone who asks for less motion or to save data, see a light drawn temple
  instead. All motion stops if the phone asks for reduced motion.

### 5. Ask a question about the verse

![The AI helper explaining verse 2.47 in simple words, next to the word meanings](docs/screenshots/ask-ai.jpg)

**What it is:** Type a question, or tap one of the ready-made ones ("How can I follow this in daily
life?", "Explain this in simple words", "What can I learn from this?"). The answer comes in the
same language you are reading.

**Why it is like this:**
- The AI **only answers about the Gita and this verse**. Life questions are answered through the
  Gita's teaching. Anything else, and anything rude about God or anyone, gets a plain "this is not
  about the Gita" message. Obvious bad words are turned away in the browser without calling the AI.
- If someone writes that they want to hurt themselves, they get a caring message with the free
  **Tele-MANAS helpline (14416)** instead of an AI answer.
- A small line under each answer says the AI can make mistakes, and to read the verse and
  commentary too.
- The chat stays when you move to another verse, with a small heading for each verse's questions.

### 6. Search, verse of the day and saved verses

<table>
<tr>
<td align="center"><img src="docs/screenshots/phone-search-sheet.jpg" width="260" alt="Search sheet with this verse's picture, verse of the day and saved verses"><br><b>The search sheet</b></td>
<td align="center"><img src="docs/screenshots/phone-search-results.jpg" width="260" alt="Search results for the word anger"><br><b>Searching "anger"</b></td>
</tr>
</table>

**What it is:** The magnifier button opens one sheet with everything for finding verses:

- **Search** finds words in the meaning, word meanings and verse text of the current language, or
  jumps straight to a number like `2.47` (Odia and Telugu digits work too).
- **Verse of the day** is the same verse for everyone on a given day. A red dot on the magnifier
  means you have not seen today's verse yet.
- **Saved verses**: the bookmark button on a verse keeps it here. It is kept on this device, so
  there is no sign-in.
- **Keep the whole Gita on this phone** downloads all 18 chapters of the current language, and the
  code and fonts for read mode, search and sharing, so the site works with no internet. After a new
  version is published, the next visit online stores its files too.

**Why it is like this:** People often come looking for a verse about a feeling ("anger", "fear",
"duty") rather than a number. Putting search, today's verse and saved verses in one place means one
button to remember.

### 7. Share a verse as a picture

<img src="docs/screenshots/share-picture.jpg" width="360" alt="The share picture for verse 2.47 in Odia: the shloka above the meaning, in the verse's colours">

**What it is:** The share button makes a colourful 1080 × 1350 picture of the verse being read,
with the shloka above the meaning, and shares it with the verse's link. On a computer that cannot
share pictures, it saves the picture and copies the link.

**Why it is there:** Most verses are shared on WhatsApp. A picture in the reader's own script is
read right there in the chat, and the link brings people back to the full verse. Each verse always
gets the same colours. Links shared on WhatsApp also show their own preview picture of the verse.

### 8. Read mode

![Read mode: the shloka and its meaning on a dark, warm background with a faint turning mandala](docs/screenshots/read-mode.jpg)

**What it is:** The button with a book in full-screen corners opens **read mode**: the whole
screen, one verse at a time (shloka, then meaning), over a slowly moving background in the
chapter's colours. A faint mandala turns slowly and warm sparks rise behind the verse.

**Why it is there:** For quiet reading, like a daily path (paath), with nothing else on the screen.

- Swipe, arrow keys, space, or tap the sides of the screen to move between verses. Esc closes it,
  and the page follows to the last verse you read.
- **Listen** plays the recitation. **Move on by itself** turns the page after the recitation, or
  after about the time it takes to read the verse.
- **Soft devotional music** plays in the background: a tanpura drone, a bansuri-like flute playing
  slow phrases in raga Bhupali, and a temple bell now and then. It is made live in the browser, so
  there is nothing to download and no copyright. It goes quiet while the recitation plays.

### 9. Language and text size

<img src="docs/screenshots/text-menu.jpg" width="300" alt="The Aa menu with the language buttons and A− / A+ text size buttons">

**What it is:** The **Aa** button opens one small menu for the language and the text size.

**Why it is like this:** Many readers are older and need bigger letters. **A− / A+** makes all the
reading text bigger or smaller, and the site remembers it for next time. Putting language and size
together keeps the toolbar to three quiet buttons.

---

## Built for cheap phones and slow internet

- **Verses are kept inside the site** (`public/data/<lang>/<chapter>.json`), so showing a verse
  needs no outside service. Nothing breaks if another site goes down.
- **Every verse has its own ready-made page.** `npm run build` writes all ~2,100 pages
  (700 verses × 3 languages) with their own title and description, so Google can find each verse
  and the text shows before the app has even loaded.
- **Offline:** the site keeps the pages and verses you open, and can keep the whole Gita on the
  phone. It can be added to the home screen like an app.
- **The 3D header goes easy on weak phones:** a lighter version on phones (30 frames a second,
  fewer leaves and grass), stops when scrolled away or the tab is hidden, and is skipped on very
  slow internet or Data Saver. A speed check after 5 seconds steps down to the lighter version, and
  then to the drawn temple, only if the phone is clearly too slow twice in a row. Add `?scene=keep`
  to an address to turn this off for testing.
- **Size check:** `npm run size` fails the build if the first download grows too big.

---

## How it is built

| Part | What is used |
| --- | --- |
| App | React 19, Vite 7, Tailwind CSS 4 |
| 3D header | three.js (`src/three/vrindavan.js`) |
| Fonts | Noto Sans Oriya, Noto Sans Telugu, Baloo, Literata, Crimson Pro, Tiro Devanagari Sanskrit (all bundled, no font CDN) |
| AI | Google Gemini (`gemini-flash-lite-latest` by default) |
| Share pictures | drawn in the browser (`src/utils/versePicture.js`); link previews drawn at build time with Playwright (`scripts/share-cards.mjs`) |
| Read mode music | Web Audio API, made live (`src/utils/devotionalMusic.js`) |
| Offline | service worker (`public/sw.js`) and web app manifest |
| Hosting | Vercel (`vercel.json`), site served under `/gita/` |

### Where things live

```
src/
  components/     VerseCard, VerseTabs, VersePicker, FindSheet (search), AskAi, ReadMode, Header, Vrindavan
  three/          vrindavan.js – the 3D header scene
  constants/
    i18n.js       every word on screen, in Odia, Telugu and English
    moods.js      colours for each mood
    moodTags.js   which mood each verse has (free to edit)
    chapterThemes.js  colours for read mode, per chapter
    site.js       site address and which share picture style to use
  utils/          audio, page turning, search, sharing, offline, AI calls
public/
  data/<lang>/    the verses, one file per chapter, plus the search index
  sw.js           offline support
scripts/
  fetch-data.mjs  downloads and cleans the verse data
  prerender.mjs   writes a ready-made page for every verse
  offline-files.mjs lists the files to keep on the phone for reading offline
  search-index.mjs builds the search files
  share-cards.mjs draws the link preview picture for every verse
  check-size.mjs  makes sure the first download stays small
```

### Share picture styles

Two styles, switched by `SHARE_PICTURE` in `src/constants/site.js`:

- `"v1"` – **Meaning card**: the meaning alone, large.
- `"v2"` – **Shloka card** (the default, shown above): the shloka above the meaning. English shows
  the shloka in Devanagari, from `public/data/sanskrit.json`.

---

## Run it on your computer

```bash
npm install
npm run dev          # http://localhost:5173/gita/
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | builds the site and writes a page for every verse into `dist/` |
| `npm run cards` | after a build, draws the link preview picture for every verse into `dist/og/` |
| `npm run size` | checks the first download is still small |
| `npm run lint` | checks the code |
| `npm run data` | downloads the verse data again (see below) |

---

## Turn on the AI

Only a Gemini API key is needed. Without one, the site still works and the AI panel just says
"coming soon".

1. Make a free key at https://aistudio.google.com/apikey. Use a Google Cloud project **without
   billing**, so it can never cost money; the worst case is the daily free limit running out.
2. Put it in `.env.local` (for `npm run dev`) and `.env.production` (for builds):

   ```
   VITE_GEMINI_API_KEY=your-key-here
   ```

   Both files are ignored by git, so the key never goes into the repo.
3. **Lock the key to this site.** The key ends up inside the public page, so anyone could copy it.
   In [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), open
   the key:
   - *Application restrictions* → **Websites** → add `https://bhagabata-gita.vercel.app/*` and
     `http://localhost:5173/*`
   - *API restrictions* → **Restrict key** → only **Generative Language API**

   Use a key made only for this site.

To use another model, set `VITE_GEMINI_MODEL`.

---

## Publish the site

The live site is on **Vercel**, which publishes every push to `main`. `vercel.json` builds with
`scripts/vercel-build.sh` (the site, then the link preview pictures), serves `dist/` under `/gita/`,
and sends `/` to `/gita/`. The Ask AI key is in the Vercel project's settings, as
`VITE_GEMINI_API_KEY`. If the address changes, update `SITE_ORIGIN` in
`src/constants/site.js` and `base` in `vite.config.js`.

A GitHub Actions workflow (`.github/workflows/check.yml`) checks the code, the build and the download
size on every pull request and every push to `main`. It publishes nothing.

To get listed on Google faster, add `https://bhagabata-gita.vercel.app/gita/sitemap.xml` in Google
Search Console.

---

## Update the verse data

```bash
npm run data
```

Downloads the data again from [naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel)
(MIT) for Odia and Telugu, and from [gita/gita](https://github.com/gita/gita) (public domain) for
English. It checks all verses are there, fixes the audio links, repairs known damage in the English
commentary, and saves it as plain UTF-8. Run one language with `npm run data -- english` (English
needs the Odia files, which give it the audio links).

Verse moods are in `src/constants/moodTags.js` (made once with `node scripts/tag-moods.mjs`, free to
edit).

---

## Credits

- Odia and Telugu text, translation, commentary and audio are by **Swami Mukundananda**, from
  [holy-bhagavad-gita.org](https://www.holy-bhagavad-gita.org). Their copyright stays with them.
- English translation and commentary are by **Swami Sivananda**, from the public-domain
  [gita/gita](https://github.com/gita/gita) data set.
- The data was collected by [naveennamani/gita-api-vercel](https://github.com/naveennamani/gita-api-vercel).

This is a free, non-commercial reading site. See `public/data/LICENSE-data.txt`.

<div align="center">

ॐ ଶାନ୍ତିଃ ଶାନ୍ତିଃ ଶାନ୍ତିଃ

</div>
