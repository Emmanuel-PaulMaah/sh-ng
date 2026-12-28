# shēng 声

**Mandarin, from the first sound.**

A compact, free web app for learning Mandarin Chinese from English: pinyin and tones,
stroke-order character writing, pronunciation feedback, everyday-concept missions,
a scripted speaking call with an illustrated tutor, graded stories you can read
or read aloud, and an English-to-Mandarin translator that shows characters, pinyin,
and speaks the result. No accounts, no server, and no tracking. An optional Gemini or Groq
API key can be saved in the browser to add AI translations with word breakdowns and tips.
Progress lives in your browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # tsc --noEmit && vite build  -> dist/
npm run preview    # serve dist/ locally
```

Quality checks:

```bash
npm run validate   # checks course data, pinyin, steps, characters
npm run test:smoke # end-to-end Playwright smoke test (needs `npm run dev` running and Chrome installed)
npm run fetch-assets # re-download Hanzi stroke data + font subsets if content changes
```

## What's inside

- **First two minutes** — a new learner starts with one word: hear 你好, say it (or record and compare),
  then trace 你 once. The first win takes about two minutes and can be skipped.
- **One daily plan on Today** — Today shows a single recommended plan with a real time estimate:
  review words that are ready, then the next mission. It also shows a three-day review forecast,
  a resume card for an unfinished session, and an optional rest-day streak repair.
- **8 missions, 77 words, 163 steps** — `hello` (你好), `name` (我叫…), `numbers` (一二三),
  `cafe` (我要这个), `food` (好吃), `directions` (在哪里？), `family` (我的家人), and
  `shopping` (买水果). Each takes about five to seven minutes and ends with a plain
  "can do" statement.
- **Step types** — learn cards, listen quizzes, pinyin quizzes, read-aloud recall, stroke-order
  tracing, and speech practice.
- **Writing** — `hanzi-writer` on a 米字格 grid. First watch the character drawn, then trace
  each stroke in order; wrong strokes show a red hint. Stroke data is bundled locally for
  all 138 characters used by the app (course, stories, calls, and glossary).
- **Pronunciation** — browser speech synthesis (`zh-CN`) for modelling; optional speech
  recognition for live feedback. After you speak, the app shows what it heard (Hanzi and
  pinyin), marks each character as clear, same sound, tone differs, close, different, or
  missing, and lists up to three things to change, with the target pinyin and heard pinyin.
  Mission speak steps clear only when every character has the right sound and tone, with no
  extra syllables. Speaking is available in missions, call turns, story read-aloud, the
  translator, review speaking rounds, and the full-screen glossary deck. Where recognition is
  unavailable (not Chrome/Edge, or not a secure context such as `http://localhost` or HTTPS),
  the app falls back to recording yourself on the same device and continuing honestly with
  self-assessment.
- **Review** — words met in a mission return on a spaced schedule (10 min, 1 day, 3 days,
  7 days, 14 days, 30 days). A missed word resets to ten minutes. Up to 8 words per review.
  A speaking round lets you say learned words aloud and get the same per-character feedback.
- **Pinyin lab** — five tones with pitch contours and audio, the tricky sound families
  (j/q/x, z/c/s, zh/ch/sh, etc.), spelling rules, and a ten-round **Tone Gym** ear quiz.
- **Call 小满** — four scripted role-plays (你好, 在茶馆, 在饭店, 新朋友), four learner turns
  each. You play 小明 against an illustrated, browser-voiced tutor. Each turn is scored on
  what speech recognition heard; a turn clears at 75%. Missed turns show the model answer
  and let you retry or continue, and the first scored attempt per turn is what counts
  toward the call's first-try average. 小满 is an illustration with prewritten lines —
  she is not a live person or an AI conversation partner.
- **Stories** — six graded pieces in three levels (three everyday dialogues and three short
  passages, 6–8 sentences each). Read mode has pinyin and English toggles,
  whole-piece or single-line playback, tappable glossary chips with usage notes, and two
  quick comprehension questions. Read-aloud mode goes sentence by sentence, strips the
  dialogue speaker label from the line you read, and scores at 80% per sentence, with
  retry, continue-anyway, a per-character report, and a first-read average minus any
  self-rated sentences. Read-aloud results are saved per story, and missed lines can be
  added to the word-review queue from the summary.
- **Grammar lessons** — seven short lessons on how Mandarin sentences are built: word
  order, 是, 的, questions (吗 and question words), time and place words, adjectives with
  很 and 不, and measure words. Lessons are grouped by what you can do, and each one adds a
  sentence builder, audio examples, small tables, common-slip notes, two quick checks, and
  links back to the missions and a call or story where the pattern is used.
- **Translator** — type an English sentence and get Chinese characters, tone-coloured pinyin,
  and Mandarin audio (normal and slow playback), with a copy button. Press **Say it** to repeat
  the phrase into the microphone and get the same character-by-character pronunciation score
  used in missions and stories. Without speech recognition, it offers record-and-compare.
  Sentences from the course and a curated everyday phrasebook resolve offline from the built-in
  index; anything else goes to a saved Gemini or Groq key (natural spoken Mandarin, word-by-word
  breakdown, and a short tip) or falls back to Google Translate while online (no key or account).
  Recent translations are saved in `localStorage` and can be replayed with one tap.
- **Optional AI tutor** — add a free Gemini and/or Groq API key in More → Settings. Keys live
  only in `localStorage` on this device; pick which provider to try first. The other provider is
  the fallback. With no key, every feature works as before. AI adds: translator breakdowns and
  tips; an audio tone check from the same recording on every mic attempt (lesson speak step,
  translate say-it, read-aloud, call turns, and the record-and-compare fallback) when a Gemini
  key is saved; extra tips after weak-sound
  drills; feedback on your own grammar sentences; and three fresh example sentences per grammar
  lesson. See `docs/ai-teaching-plan.md` for the full teaching plan and status.
- **Weak sounds drills** — in the Pinyin Lab, six-round listening drills on tones and tricky
  consonant pairs (zh/z, ch/c, sh/s, j/q, x/q, n/l) chosen from the buckets you miss most.
  Results are saved in `progress.drillRecords`; the engine works offline.
- **Glossary** — a flip-card dictionary of every character, word, and phrase from the
  missions, stories, and call scripts. Search by Chinese, pinyin, or English; filter by
  characters, words, or phrases; choose a deck (all, bookmarked, still learning, known);
  shuffle the deck; flip one card or all of them; tap the speaker on any card to hear it.
  Cards show an example sentence and links back to their source, and support keyboard use
  (F flip, arrow keys for next card, S shuffle). **Full-screen deck** opens the current
  selection as a stacked card deck: swipe up from the bottom to move to the next card, swipe
  down to go back, tap or press Flip to turn the card over, trace each character on the
  front, hear the word, or press Say it for scored speaking feedback. Keyboard: up/down or
  arrows to move, Space or F to flip, Escape to close.
- **Save, resume, and backup** — an unfinished mission or review saves its place and the
  words you already met. Reload or return from Today to continue. Progress can be exported
  and imported as a JSON file, and the app can be installed on supported browsers.
- **Progress** — a local progress page with the weekly recap, a four-day review forecast,
  words by skill (heard, read, written, spoken), weak words, and a timeline of finished
  missions, grammar lessons, stories, and calls.
- **Reminders and streak repair** — optional reminders show when the app is open or next
  opened (there is no server for push messages while it is closed). One missed day can be
  repaired with a rest-day repair instead of resetting a streak.
- **How scoring works** — `scoreSpeech` aligns what the browser recognized against the
  target line character by character, using toneless pinyin to tell apart a tone slip
  (same syllable, different tone), a close sound, a different sound, and a missing
  character. `isSpeechClear` decides whether a mission word passed: every character must
  match by sound and tone, with no extra syllables. Tones are inferred from the characters
  and pinyin, not pitch-tracked, and background noise or a soft microphone can drop a
  character. Nothing is faked: without Chrome/Edge recognition you can record and compare,
  then mark the turn or sentence as practiced, and it is left out of the averages.
- **Design** — cobalt-and-white porcelain calligraphy desk; tone colors are consistent
  throughout and introduced in onboarding; navigation is grouped on desktop and reduced to
  five tabs on mobile (Today, Learn, Review, Words, More); reduced-motion support;
  responsive down to 320 px.

## Stack

Vite, React 19, TypeScript, `hanzi-writer`, `pinyin-pro`, `lucide-react`,
`@fontsource` (Newsreader, IBM Plex Sans, IBM Plex Mono), and a locally hosted
Noto Serif SC subset. All assets are served from the app itself; the only runtime
network request is the translator's online fallback for sentences outside its phrasebook.

## Files

- `src/data/course.ts` — missions, items, characters (single source of truth)
- `src/data/calls.ts` — four call scenarios and their accepted answers
- `src/data/stories.ts` — six graded stories, glossaries, and comprehension questions
- `src/data/grammar.ts` — seven grammar lessons, examples, tables, and quick checks
- `src/data/glossary.ts` — flip-card glossary built from mission, story, and call words
- `src/data/phrasebook.ts` — offline English-to-Mandarin phrasebook for the translator
- `src/lib/` — routing, progress/SRS, session planning, speech helpers, the shared
  pinyin/character speech scorer (`pronunciation.ts`, with weak-sound aggregation), and the
  translator (`translate.ts`: normalization, pinyin formatting, online fallback, saved list)
- `src/pages/` — Onboarding, Today, Learn, More, Progress, Missions, Mission detail,
  Session, Review, Pinyin lab, Translate, Call, Stories, the story reader, Grammar, the
  grammar lesson reader, and Glossary
- `src/components/` — step components, `HanziTrace`, `TraceChar`, `GlossaryDeck`, `ToneGym`,
  `PinyinText`, `XiaomanAvatar`, `ReadAloudMic`, `SpeechScore`, `FallbackRecorder`,
  `TranslateSay`, `BackupControls`, `RemindersPanel`, `InstallButton`, and the shell
- `src/styles/` — tokens/base, shell, pages, session, review, practice, pinyin lab, the
  speaking-studio / reading-room styles (`room.css`), reference (`reference.css`), the
  translator desk (`translate.css`), and the improvement pass (`improve.css`), plus
  `public/manifest.webmanifest` and `public/sw.js` for install and offline shell support
- `scripts/` — `validate-course.ts`, `fetch-assets.ts`, `smoke.ts`

## Notes

- Progress is saved only in this browser under `localStorage` key `sheng-progress-v1`.
  Clearing site data or switching browsers starts fresh unless you import a backup.
  Besides mission records it keeps `calls`, `stories`, `grammar`, glossary bookmarks and
  self-ratings, the saved unfinished session, skill counts, streak repairs, and reminder
  settings. Older progress files are read tolerantly — missing sections simply mean “not
  started yet”.
- Export a backup from the sidebar or More before clearing site data. Importing replaces
  the progress in the current browser.
- The reminder toggle is optional and honest: the app has no server, so reminders appear
  only when the app is open or next opened. Browser permission may block system
  notifications; an in-app reminder still shows.
- Grammar and other non-core pages load on demand, so the first mission path stays light.
- Live speech scoring relies on the browser's Web Speech API. Use current Chrome or Edge on
  `localhost` or HTTPS. Speech synthesis voices vary by operating system. Call turns pass
  at 75%; story sentences pass at 80%. The scorer grades the characters the browser heard
  (tone inferred from pinyin, not measured), so treat a miss as “not caught clearly” rather
  than a verdict on your accent.
- Translator history and cached translations live under `localStorage` key `sheng-translator-v1`.
  The built-in phrasebook covers course lines, everyday travel/restaurant phrases, and short
  basics without a network connection. Other sentences go to Google's public translation
  endpoint; if you are offline or it is unreachable, the page shows an error and keeps the
  phrasebook working. Machine translation is a study aid — check anything important with a
  native speaker.
- `npm run test:smoke` needs `npm run dev` running on port 5173 and local Chrome. It walks
  the whole app with mocked Mandarin speech recognition and synthesis, including the call
  flow (pass, retry, continue-anyway), the story reader (playback, toggles, quiz), the
  read-aloud flow, the record-and-compare self-rating fallback, local-storage persistence,
  and 320 px overflow checks. It takes its screenshots in
  `C:/Users/epaul/AppData/Local/Temp/opencode/sheng-smoke/`.
- `validate-course.ts` checks missions, missions' pinyin, calls (4 scenarios, 16 turns), and
  stories (6 pieces, 42 sentences, glossaries, quiz keys) and prints 24 expected warnings:
  23 neutral-tone spellings that intentionally follow standard spoken pronunciation (e.g.
  `xiè xie`, `duì bu qǐ`, `bù kè qi`, `zuǒ bian`, `bà ba`) rather than the library's citation
  tone, plus one cross-mission character reference in the food mission. These are kept on
  purpose.
