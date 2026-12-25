# How to improve shēng

This doc lists the highest-impact changes for the UI, the learning flow, and retention.
It is based on the app as it is now: five missions, spaced review, pinyin lab, call,
stories, grammar lessons, glossary, and progress stored only in `localStorage`.
Keep the core promise: no account, no server, no API keys, honest scoring.

## Where the app is strong

- One clear visual world. The porcelain and cobalt style is distinctive and consistent.
- Practice is active, not passive. Learners listen, trace, speak, and recall.
- Feedback is honest. Unsupported speech recognition falls back to record-and-compare.
- Content is linked. Mission words, stories, calls, grammar, and glossary share vocabulary.
- Everything works offline after load. There are no runtime network calls.

## The five biggest gaps

1. **Today asks the learner to choose.** There are five cards and two or more valid next
   actions. A beginner does not know if review, a mission, Tone Gym, or a story is best.
2. **Progress is fragile.** Clearing the browser erases everything. There is no backup,
   no export, and no warning until the reset button is pressed.
3. **Learning stops at the session edge.** Missed words wait ten minutes. Missed call and
   story lines do not enter review. Grammar and glossary do not feed practice.
4. **Navigation is too flat.** Eight items compete on desktop, and eight small taps fit
   on the mobile bottom bar. "Practice", "reference", and "course" are mixed together.
5. **There is no light daily habit loop.** Streaks exist, but nothing makes a two-minute
   return easy, visible, or rewarding on a day when the learner is short on time.

## Do these first (P0)

### 1. Turn Today into a daily plan

Make one primary action, sized to the time the learner has.

- Replace the card grid as the first thing seen with a short "Today's plan" block:
  review due words, then one new mission or one short practice.
- Show the real total: "About 5 minutes: 6 review words, then a new mission."
- Keep one primary button. Secondary links go below the plan, not beside it.
- When nothing is due, offer one three-minute option: Tone Gym, one story line, or
  review of weak words.
- Use calm wording for streaks. Offer a rest-day rule or a one-day grace so a missed day
  does not erase weeks of work.

Why: it removes decision cost and makes the first screen a promise, not a menu.

Measure: share of Today visits that start an activity; same-day return after review.

Files: `src/pages/TodayPage.tsx`, `src/pages/ReviewPage.tsx`.

### 2. Make progress safe and portable

- Add "Export progress" and "Import progress" as a JSON file in the sidebar and mobile
  header or settings area. Use the existing progress shape and validate on import.
- Ask once after the first completed lesson whether to save a backup file.
- Add a "Install app" prompt for supported browsers so the app opens like a phone app.
- Show what is stored locally in plain words before destructive actions.

Why: lost progress is the fastest way to lose a learner. A backup file costs no server
and removes the biggest single point of failure.

Measure: export rate after first mission; reset requests; returning users with intact data.

### 3. Add a two-minute first win

The first visit should produce one spoken and understood word before any course choice.

- Introduce one word: hear it, see the pinyin and meaning, say it, trace it once.
- End with a clear "You can say 你好" moment and one button: "Continue to Today".
- Run a short microphone check only when speech is used, with a clear fallback path.
- Do not ask for an account, a goal, or a level before the first win.

Why: early success predicts return. A micro-lesson also gives a natural place to explain
the tone colors and the score rules.

Measure: first-visit completion; time to first completed activity; D1 return.

Files: new `src/pages/OnboardingPage.tsx`, route in `src/App.tsx`, first-run flag in
`src/lib/progress.ts`.

### 4. Resume sessions and save partial work

- Save the current step and answers for missions and reviews, and restore them after a
  reload or app close.
- Show "Continue where you left off" on Today and on the mission list.
- Save words already met in a mission even if the learner leaves early, or state clearly
  that nothing is saved. Prefer saving.

Why: mobile browsers reload pages. Losing a five-minute session is a strong quit signal.

Measure: session completion rate; reload abandonment rate.

Files: `src/pages/SessionPage.tsx`, `src/lib/progress.ts`,
`src/lib/ProgressContext.tsx`.

### 5. Simplify navigation

Group the eight destinations by purpose instead of presenting them as a flat list.

- Learn: Missions, Grammar, Pinyin lab.
- Practice: Review, Call, Stories.
- Word bank: Glossary.
- Mobile bottom bar: Today, Learn, Review, Words, More. Put Call, Stories, Grammar, and
  Pinyin lab under More, and keep the due badge visible.
- Show a short description on each hub page so the groups are understandable.

Why: a new learner cannot tell why "Glossary" sits beside "Review". Hubs make the app
feel smaller and still keep every feature one or two taps away.

Measure: tab visits per session; glossary and grammar discovery; mis-tap rate if tested.

Files: `src/components/Shell.tsx`, `src/styles/shell.css`, `src/App.tsx`.

## Make the learning flow stronger (P1)

### 6. Close the loop after a miss

- Bring missed call turns and story sentences into review, or offer "Add these 3 words
  to review" on the result screen.
- In a review session, show a missed word once more before the summary if it can be done
  quickly, and explain the difference between the chosen answer and the right one.
- Make the next review time concrete and local: "Back tomorrow at 9:00" rather than
  only "in 1 day".

Why: retrieval right after a mistake is the strongest part of the current loop, and the
call and story paths currently end without it.

Measure: share of missed items recalled correctly at the next review; call and story
replay rate.

Files: `src/lib/progress.ts`, `src/pages/SessionPage.tsx`, call and story result screens.

### 7. Make review choose the right skill

- Separate recognition from production. Listening and meaning questions build
  recognition; speaking and tracing build production. Label each review step so the
  learner knows what is being trained.
- Add a small "weak words" view based on lapses, not only a due date.
- Let learners shorten an overdue batch without guilt: "Do 8 now, 14 later".
- Add one short hint path for a miss: show the first sound or pinyin before the answer.

Why: the current schedule mixes four quiz types by position. Clear labels and weak-word
focus make progress feel personal and reduce guessing.

Measure: review accuracy by skill type; lapses per word after two weeks.

Files: `src/lib/session.ts`, `src/pages/ReviewPage.tsx`.

### 8. Turn grammar into doing, not only reading

- Keep the short lessons, then add one small production step to each: build a sentence
  from word chips, choose the right particle, or fix one wrong sentence.
- Show which mission words a pattern uses, with a link back to that mission.
- Put a "Try it" prompt at the end that goes to a relevant call, story, or review set.
- Group lessons by what the learner can do: greet, ask a question, order food, talk
  about time and place.

Why: reading a table builds familiarity; producing a sentence builds usable grammar.
The current quiz checks recall, not sentence building.

Measure: grammar lesson completion; sentence-builder first-try rate; use of linked
missions after each lesson.

Files: `src/data/grammar.ts`, `src/pages/GrammarLessonPage.tsx`, `src/pages/GrammarPage.tsx`.

### 9. Make the glossary a personal deck

- Let learners bookmark cards, then revise bookmarked cards, due words, or weak words.
- Add a self-rating action after the flip: "Still learning" and "I know this". Feed only
  "Still learning" into the weak set, not the whole SRS schedule, to avoid double work.
- Show a small example sentence on the back where one exists.
- Link every word back to where it came from: mission, story, or call.
- Keep search and category filters. Add keyboard support for flip, shuffle, and next card.

Why: 104 cards are a reference, not yet a study tool. Personal decks give a reason to
return and make the glossary reinforce mission learning.

Measure: cards bookmarked; repeat flip-card sessions; share of glossary cards opened
from a mission or story.

Files: `src/pages/GlossaryPage.tsx`, `src/data/glossary.ts`.

### 10. Reduce friction in speaking

- Before the first scored line, show a short mic check and explain the 75%/80% pass rule.
- On a miss, show the model line, the heard text, and which characters were missed, then
  make Retry the primary action. Keep Continue as secondary.
- Add a visible "Record and compare" option at all times, not only as a fallback.
- Never show a total score without the next action that will improve it.

Why: speech recognition error feels like a verdict. Framing it as "not caught clearly"
and giving a single retry path keeps learners speaking instead of quitting.

Measure: retry rate after a miss; share of call and story sessions completed; self-rated
versus scored use.

Files: `src/pages/CallPage.tsx`, `src/pages/StoryReaderPage.tsx`,
`src/components/SpeechScore.tsx`.

## Retain without dark patterns (P1 to P2)

### 11. Build a gentle return habit

- Add a weekly recap: words met, best recall, one weak word to revisit, one next step.
- Add a "review forecast" strip showing the next three days, so the learner can plan.
- Reward return with a clear next step and a fresh fact, not with loss threats.
- Keep the streak, but add a "repair" option after one missed day that asks for one
  short review instead of punishing the learner.
- Add optional browser reminders only if the app is installed and the learner turns them
  on. Explain that reminders work only when the browser allows them.

Measure: D7 and D30 return; review completion on due days; streak repair use; reminder
opt-in and opt-out.

### 12. Add a light "My progress" page

- Show words known by skill: read, hear, write, speak.
- Show a simple timeline of missions, stories, calls, and grammar lessons.
- Show review accuracy over time without grades or rankings.
- Keep all of it local. If aggregate analytics are ever wanted, use opt-in, privacy-first
  event counts and say so in plain words.

Why: learners stay when they can see change. A progress page also replaces vague scores
with useful evidence.

Measure: repeat visits to the progress page; correlation with next-day return.

Files: new `src/pages/ProgressPage.tsx`, reuse `src/lib/progress.ts`.

### 13. Grow content along the same path

- Expand missions only after the first five keep a learner for a week. Then add the next
  useful situations: directions, family, shopping, weather, travel.
- Reuse each mission's words in a story, a call, and grammar examples. One vocabulary set
  should serve every mode.
- Add short "can do" statements at the end of each mission and story so progress has
  meaning beyond a percentage.

Measure: mission completion by mission index; demand for new content via search terms
and glossary misses.

## UI and UX polish (P1 to P2)

- **Visual hierarchy.** One primary button per screen block. Use the large cobalt button
  only for the single most likely next action. Secondary actions stay quiet.
- **Text and tone.** Prefer short, concrete sentences. Replace “met” with “learned” where
  it reads as jargon. Avoid "memory", "algorithm", or "SRS" in the interface.
- **Onboarding to tone colors.** Show the five tone colors once, near audio, and keep the
  legend available from the pinyin lab. Do not rely on color alone; keep the tone number
  or mark as a fallback.
- **Mobile ergonomics.** Keep primary actions above the fold. Avoid fixed bottom bars
  covering controls. Check 320 px and large-text settings. Tap targets should be at least
  44 px where possible.
- **Motion.** Keep reduced-motion support. Use motion for cause and effect (card flip,
  progress fill, answer reveal), not for decoration.
- **Feedback.** Answer states should use text, icon, and color together. Add a short
  "why" line for wrong answers when a useful explanation exists.
- **Accessibility.** Test keyboard order through flip cards, quizzes, and dialogs. Add a
  visible focus style. Label icon-only buttons and announce score results politely.
- **Empty, loading, and error states.** Every page should say what to do when there is
  no data and what happened when audio or speech is unavailable.
- **Performance.** Keep the main mission path light. Load grammar, glossary, stories, and
  heavy character data only on their routes or on demand, and verify the production
  bundle stays small on slow mobile networks.

## What not to add

- No login wall, paywall, or forced sign-up. The no-account promise is a strength.
- No fake conversational AI. Keep the call honest: scripted turns and real scoring.
- No public leaderboards, loss-framed streaks, or guilt copy.
- No new nav item for each feature. Add features to a hub or to an existing flow instead.
- No aggressive notifications. Reminders must be optional and explainable.

## How to know it worked

Track these locally first. If remote measurement is added later, make it opt-in and
store no audio, no text typed by the learner, and no personal details.

| Question | Simple signal |
| --- | --- |
| Do new learners finish one useful thing? | Share who complete the first win on day 0 |
| Do they come back? | D1, D7, D30 return rate |
| Do they finish sessions? | Mission and review completion rate |
| Do they remember? | Next-review accuracy; lapses per word after two weeks |
| Does review feel manageable? | Due words cleared within 24 hours |
| Do they speak? | Share of speaking rounds completed; retry rate after a miss |
| Do they find reference content? | Grammar, story, and glossary visits from mission pages |

## Suggested order

1. Today plan, session resume, and export/import. These are small and protect the core loop.
2. Two-minute first win and navigation groups. These reduce first-visit friction.
3. Post-miss loop, review skill labels, and speaking retry flow.
4. Grammar production step and personal glossary deck.
5. Progress page, weekly recap, and reminder options.
6. More content, only if the first five missions retain learners for a week.
