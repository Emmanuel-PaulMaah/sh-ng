import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { CALLS } from '../src/data/calls';
import { MISSIONS } from '../src/data/course';
import { STORIES } from '../src/data/stories';

const BASE = process.env.SMOKE_URL ?? 'http://localhost:5173';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = 'C:/Users/epaul/AppData/Local/Temp/opencode/sheng-smoke';
mkdirSync(SHOTS, { recursive: true });

const problems: string[] = [];
const results: string[] = [];

function note(message: string) {
  results.push(message);
  console.log(`  ✓ ${message}`);
}

function check(condition: boolean, message: string) {
  if (condition) note(message);
  else {
    problems.push(message);
    console.error(`  ✗ ${message}`);
  }
}

const MOCK_SCRIPT = `
(() => {
  window.__spoken = [];
  window.__fakeTranscript = '你好';
  const voices = [{ lang: 'zh-CN', name: 'Mock Xiaoxiao', localService: true, default: true, voiceURI: 'mock' }];
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices() { return voices; },
    addEventListener() {}, removeEventListener() {},
    cancel() {},
    speak(utterance) {
      window.__spoken.push(utterance.text);
      try { utterance.onstart && utterance.onstart({}); } catch {}
      setTimeout(() => { try { utterance.onend && utterance.onend({}); } catch {} }, 110);
    },
    pause() {}, resume() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  class FakeUtterance {
    constructor(text) {
      this.text = text; this.lang = ''; this.rate = 1; this.pitch = 1; this.voice = null;
      this.onstart = null; this.onend = null; this.onerror = null;
    }
  }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });

  class FakeRecognition {
    constructor() {
      this.lang = ''; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1;
      this.onresult = null; this.onerror = null; this.onend = null; this._timers = [];
    }
    start() {
      const text = window.__fakeTranscript || '你好';
      this._timers.push(setTimeout(() => {
        if (!this.onresult) return;
        const interim = { isFinal: false, length: 1, 0: { transcript: text.slice(0, Math.max(1, text.length - 1)) } };
        this.onresult({ resultIndex: 0, results: [interim] });
      }, 80));
      this._timers.push(setTimeout(() => {
        if (!this.onresult) return;
        const final = { isFinal: true, length: 2, 0: { transcript: text }, 1: { transcript: '同名' } };
        this.onresult({ resultIndex: 0, results: [final] });
      }, 300));
    }
    stop() { this._timers.forEach(clearTimeout); setTimeout(() => { if (this.onend) this.onend(); }, 0); }
    abort() { this._timers.forEach(clearTimeout); setTimeout(() => { if (this.onend) this.onend(); }, 0); }
  }
  Object.defineProperty(window, 'SpeechRecognition', { value: FakeRecognition, configurable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: FakeRecognition, configurable: true });
})();
`;

const TONES: Record<string, number> = {
  妈: 1, 八: 1, 衣: 1, 汤: 1,
  麻: 2, 拔: 2, 姨: 2, 糖: 2,
  马: 3, 把: 3, 椅: 3, 躺: 3,
  骂: 4, 爸: 4, 意: 4, 烫: 4,
};
const ORDINAL: Record<number, string> = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth' };

async function waitForReady() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Dev server did not start');
}

async function answerSpeak(page: Page) {
  const hanzi = (await page.locator('.speak-word__hanzi').innerText()).trim();
  await page.evaluate((text) => {
    (window as unknown as { __fakeTranscript: string }).__fakeTranscript = text;
  }, hanzi);
  await page.locator('.mic-btn').click();
  await page.locator('.speak-result--success').waitFor({ timeout: 5000 });
  await page.getByRole('button', { name: /^Continue/ }).click();
}

async function finishWriteBySkip(page: Page) {
  await page.locator('.hanzi-trace__status').filter({ hasText: /Trace stroke/ }).waitFor({ timeout: 20000 });
  await page.getByRole('button', { name: 'Skip writing for now' }).click();
}

/** Draws every stroke of the current character along its median, like a learner would. */
async function finishWriteByTrace(page: Page) {
  const char = (await page.locator('.activity__title .title-hanzi').innerText()).trim();
  await page.locator('.hanzi-trace__status').filter({ hasText: /Trace stroke 1 of/ }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(150);
  const data = JSON.parse(readFileSync(join('public', 'hanzi-data', `${char}.json`), 'utf8')) as {
    medians: number[][][];
  };
  const box = await page.locator('.hanzi-trace__mount svg').boundingBox();
  if (!box) throw new Error('Hanzi writer SVG is not visible');
  const padding = 6;
  const size = box.width;
  const scale = (size - 2 * padding) / 1024;
  const xOffset = padding;
  const yOffset = 124 * scale + padding;
  for (const median of data.medians) {
    const points = median.map(([xc, yc]) => ({
      x: box.x + xc * scale + xOffset,
      y: box.y + (size - yOffset - yc * scale),
    }));
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (let i = 1; i < points.length; i += 1) {
      await page.mouse.move(points[i].x, points[i].y, { steps: 3 });
    }
    await page.mouse.up();
    await page.waitForTimeout(300);
  }
  await page.locator('.hanzi-trace__status').filter({ hasText: `${char} is complete.` }).waitFor({ timeout: 5000 });
  await page.screenshot({ path: join(SHOTS, '07b-write-complete.png'), fullPage: true });
  await page.getByRole('button', { name: /^Continue/ }).click();
}

async function speakToPanel(page: Page, text: string, expect: 'success' | 'wrong') {
  await page.evaluate((t) => {
    (window as unknown as { __fakeTranscript: string }).__fakeTranscript = t;
  }, text);
  await page.locator('.mic-btn').click();
  await page
    .locator(expect === 'success' ? '.speak-result--success' : '.speak-result--wrong')
    .waitFor({ timeout: 6000 });
}

async function speakToCall(page: Page, text: string, expect: 'pass' | 'retry') {
  await page.evaluate((t) => {
    (window as unknown as { __fakeTranscript: string }).__fakeTranscript = t;
  }, text);
  await page.locator('.call-mic').click();
  await page
    .locator(expect === 'pass' ? '.call-verdict.is-pass' : '.call-verdict.is-retry')
    .waitFor({ timeout: 6000 });
}

async function aloudTarget(page: Page): Promise<string> {
  return (await page.locator('.aloud-line__hanzi').innerText()).trim();
}

async function noOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  check(
    metrics.doc <= metrics.client && metrics.body <= metrics.client,
    `${label}: no horizontal overflow at ${metrics.client}px (doc ${metrics.doc}, body ${metrics.body})`,
  );
}

async function run() {
  await waitForReady();
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    // Fake media devices let the self-rated fallback exercise recording honestly.
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript(MOCK_SCRIPT);
  const page = await context.newPage();
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`);
  });

  console.log('First-run onboarding + Today page (desktop)');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.locator('.onboarding__card').waitFor();
  check(await page.locator('.tone-legend').isVisible(), 'First visit opens onboarding with the tone legend');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('heading', { name: 'Today', exact: true }).waitFor();
  check(await page.locator('.daily-plan').isVisible(), 'Today opens with a daily plan');
  check(await page.locator('.mission-hero').isVisible(), 'Today hero renders');
  check((await page.locator('.mission-hero__title').innerText()).includes('你好'), 'Today hero shows mission 1 title 你好');
  await page.locator('.hanzi-demo svg').first().waitFor({ timeout: 10000 });
  check(true, 'HanziWriter stroke demo mounts');
  await page.screenshot({ path: join(SHOTS, '01-today-desktop.png'), fullPage: true });

  console.log('Grouped navigation + Today desk');
  const navLabels = (await page.locator('.sidebar .nav-link .nav-link__label').allInnerTexts()).map((text) => text.trim());
  check(
    navLabels.join('|') === 'Today|Missions|Grammar|Pinyin lab|Review|Call|Stories|Glossary|Translate|Progress|Settings',
    `Sidebar lists destinations in grouped order (${navLabels.join(', ')})`,
  );
  check((await page.locator('.nav-group__label').count()) === 4, 'Sidebar groups learn, practice, word bank, and you');
  check((await page.locator('.desk-grid .tile').count()) === 5, 'Today desk shows five tiles');
  const todayDeskText = (await page.locator('.desk-grid').innerText()).replace(/\s+/g, ' ');
  check(todayDeskText.includes('Call 小满') && todayDeskText.includes('Stories'), 'Today desk includes Call 小满 and Stories tiles');
  check(
    (await page.locator('.sidebar .nav-link', { hasText: 'Call' }).locator('.nav-link__meta').innerText()) === '0/4' &&
      (await page.locator('.sidebar .nav-link', { hasText: 'Stories' }).locator('.nav-link__meta').innerText()) === '0/6',
    'Sidebar shows 0/4 calls and 0/6 stories before starting',
  );

  console.log('Call flow (hello, mixed pass / retry / miss)');
  await page.goto(`${BASE}/#/call`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Call 小满' }).waitFor();
  check((await page.locator('.call-card').count()) === 4, 'Call lobby lists four scenarios');
  check((await page.locator('.call-card').first().innerText()).includes('A first hello'), 'First call card is 你好');
  await page.screenshot({ path: join(SHOTS, '21-call-lobby-desktop.png'), fullPage: true });
  await page.locator('.call-card').first().getByRole('button', { name: /Start call/ }).click();
  await page.locator('.call-ready').waitFor();
  check((await page.locator('.call-ready__saved').innerText()).includes('pass mark 75%'), 'Ready screen states the 75% pass mark');
  await page.screenshot({ path: join(SHOTS, '22-call-ready.png'), fullPage: true });

  await page.evaluate(() => {
    (window as unknown as { __spoken: string[] }).__spoken = [];
  });
  await page.getByRole('button', { name: 'Start call', exact: true }).click();
  await page.locator('.call-live__stage').waitFor();
  check((await page.locator('.call-live__meta').innerText()).includes('1/4'), 'Starting the call opens turn 1 of 4');
  await page.waitForFunction(
    () => (window as unknown as { __spoken: string[] }).__spoken.includes('你好！我叫小满。你叫什么名字？'),
    undefined,
    { timeout: 4000 },
  );
  check(true, 'Tutor line auto-plays after Start call');

  await speakToCall(page, '你好！我叫小明。', 'pass');
  check(
    (await page.locator('.call-verdict .score-dial__value').innerText()).replace(/\s+/g, '') === '100%',
    'Turn 1 shows a 100% dial',
  );
  check(
    (await page.locator('.call-subtitles__hanzi').innerText()).includes('我叫小明'),
    'The written reply appears as a subtitle',
  );
  await page.screenshot({ path: join(SHOTS, '23-call-turn-pass.png'), fullPage: true });
  await page.locator('.call-verdict__actions').getByRole('button', { name: /^Continue/ }).click();
  await page.locator('.call-live__meta').filter({ hasText: '2/4' }).waitFor();

  await speakToCall(page, '不知道', 'retry');
  check(
    (await page.getByRole('button', { name: 'Try again' }).count()) === 1 &&
      (await page.getByRole('button', { name: 'Continue', exact: true }).count()) === 1,
    'A miss offers Try again and Continue',
  );
  check((await page.locator('.call-verdict').innerText()).includes('谢谢你，小满。'), 'Model answer is shown after a miss');
  await page.screenshot({ path: join(SHOTS, '24-call-turn-retry.png'), fullPage: true });
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.locator('.call-mic').waitFor();
  await speakToCall(page, '谢谢你，小满。', 'pass');
  await page.locator('.call-verdict__actions').getByRole('button', { name: /^Continue/ }).click();
  await page.locator('.call-live__meta').filter({ hasText: '3/4' }).waitFor();

  await speakToCall(page, '不知道', 'retry');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.locator('.call-live__meta').filter({ hasText: '4/4' }).waitFor();
  await speakToCall(page, '明天见！', 'pass');
  await page.getByRole('button', { name: 'Finish call' }).click();
  await page.locator('.call-summary').waitFor();

  check((await page.locator('.call-recap__row').count()) === 4, 'Call summary recaps all four turns');
  const callAverage = (await page.locator('.call-summary__score .score-dial__value').innerText()).replace(/\s+/g, '');
  check(callAverage === '50%', `Call summary averages first attempts only (${callAverage})`);
  const callPills = (await page.locator('.call-recap__result .pill').allInnerTexts()).map((text) => text.trim());
  check(
    callPills.filter((text) => text === 'First try clear').length === 2 &&
      callPills.some((text) => text.includes('Passed on retry')) &&
      callPills.some((text) => text.includes('Needs another pass')),
    `Turn outcomes are labelled (${callPills.join(', ')})`,
  );
  check((await page.locator('.weak-sound').count()) > 0, 'Missed first attempts list weak sounds');
  const callStats = (await page.locator('.call-summary__stats').innerText()).replace(/\s+/g, ' ');
  check(
    callStats.includes('Clear on first try 2 / 4') &&
      callStats.includes('Retries 1') &&
      callStats.includes('Self-rated 0'),
    `Call stats add up (${callStats.trim()})`,
  );
  const callStored = await page.evaluate(
    () => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}').calls?.hello,
  );
  check(
    Boolean(callStored) &&
      callStored.bestScore === 50 &&
      callStored.lastScore === 50 &&
      callStored.attempts === 1 &&
      callStored.scoredTurns === 4 &&
      callStored.totalTurns === 4,
    'Call result saved to localStorage (bestScore 50, 4 scored turns)',
  );
  check(
    (await page.locator('.sidebar .nav-link', { hasText: 'Call' }).locator('.nav-link__meta').innerText()) === '1/4',
    'Sidebar call count moves to 1/4',
  );
  await page.screenshot({ path: join(SHOTS, '25-call-summary-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(180);
  await noOverflow(page, 'Call summary');
  await page.screenshot({ path: join(SHOTS, '26-call-summary-320.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: 'Back to calls' }).click();
  await page.locator('.call-card.is-done').waitFor();
  check((await page.locator('.call-card.is-done').count()) === 1, 'Lobby marks the finished call as taken');

  console.log('Stories library + reader');
  await page.goto(`${BASE}/#/stories`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Stories', exact: true }).waitFor();
  check((await page.locator('.story-card').count()) === 6, 'Stories library lists six pieces');
  check((await page.locator('.story-level').count()) === 3, 'Stories are grouped into three levels');
  await page.screenshot({ path: join(SHOTS, '27-stories-desktop.png'), fullPage: true });
  await page.locator('.story-card').first().getByRole('button', { name: 'Read', exact: true }).click();
  await page.locator('.reader-head').waitFor();
  check((await page.locator('.story-line').count()) === 7, 'Reader shows all seven sentences');
  check(
    (await page.locator('.reader-glossary .word-chip').count()) === 6 &&
      (await page.locator('.reader-glossary .glossary-notes li').count()) === 3,
    'Glossary renders chips and usage notes',
  );
  check((await page.locator('.quiz-item').count()) === 2, 'Comprehension check has two questions');
  check(
    (await page.locator('.reader-toolbar .segmented__btn.is-active').innerText()).trim() === 'Read',
    'Reader opens in Read mode',
  );

  const pinyinToggle = page.locator('.reader-toggles .toggle-chip').nth(0);
  const englishToggle = page.locator('.reader-toggles .toggle-chip').nth(1);
  await pinyinToggle.click();
  check(
    (await page.locator('.story-line__pinyin').count()) === 0 && (await pinyinToggle.getAttribute('aria-pressed')) === 'false',
    'Pinyin toggle hides every pinyin line',
  );
  await pinyinToggle.click();
  check((await page.locator('.story-line__pinyin').count()) === 7, 'Pinyin toggle restores pinyin');
  await englishToggle.click();
  check((await page.locator('.story-line__english').count()) === 0, 'English toggle hides translations');
  await englishToggle.click();
  check((await page.locator('.story-line__english').count()) === 7, 'English toggle restores translations');

  const storyLines = [
    '小满：你好！我叫小满。',
    '小满：你叫什么名字？',
    '小明：我叫小明。',
    '小满：你好，小明！',
    '小明：你好，小满！',
    '小满：再见，小明！',
    '小明：再见，小满！',
  ];
  await page.evaluate(() => {
    (window as unknown as { __spoken: string[] }).__spoken = [];
  });
  await page.getByRole('button', { name: 'Listen to the whole story' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.story-line.is-playing').length > 0, undefined, {
    polling: 16,
    timeout: 2500,
  });
  check(true, 'Whole-story playback lights the current line');
  await page.screenshot({ path: join(SHOTS, '28-story-reader-playing.png'), fullPage: true });
  await page.waitForFunction(
    (count) => {
      const spoken = (window as unknown as { __spoken: string[] }).__spoken;
      return spoken.length >= count && document.querySelectorAll('.story-line.is-playing').length === 0;
    },
    storyLines.length,
    { timeout: 9000 },
  );
  const spokenStory = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.slice());
  check(
    storyLines.every((line, index) => spokenStory[index] === line),
    'Whole-story playback speaks every line in order',
  );
  await page.screenshot({ path: join(SHOTS, '29-story-reader-desktop.png'), fullPage: true });

  await page.evaluate(() => {
    (window as unknown as { __spoken: string[] }).__spoken = [];
  });
  await page.locator('.story-line').nth(2).locator('.story-line__play').click();
  await page.waitForFunction(
    () => {
      const spoken = (window as unknown as { __spoken: string[] }).__spoken;
      return spoken[spoken.length - 1] === '小明：我叫小明。';
    },
    undefined,
    { timeout: 2500 },
  );
  check(true, 'Single line plays on tap with dialogue kept intact in Read mode');

  const byeChip = page.locator('.reader-glossary .word-chip', { hasText: '再见' });
  await byeChip.click();
  await page.waitForFunction(
    () => {
      const spoken = (window as unknown as { __spoken: string[] }).__spoken;
      return spoken[spoken.length - 1] === '再见';
    },
    undefined,
    { timeout: 2500 },
  );
  check(true, 'Glossary chip plays its word');
  await byeChip.click();
  await page.waitForTimeout(160);

  const q1 = page.locator('.quiz-item').nth(0);
  await q1.locator('.quiz-option', { hasText: '小满' }).click();
  check(
    (await q1.locator('.quiz-item__feedback.is-wrong').innerText()).includes('Not this one.'),
    'Wrong quiz answer is marked and explained',
  );
  await page.locator('.story-quiz').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, '30-story-quiz-wrong.png'), fullPage: false });
  await q1.locator('.quiz-option', { hasText: '小明' }).click();
  check(
    (await q1.locator('.quiz-item__feedback.is-correct').innerText()).includes('Correct.'),
    'Correct quiz answer is confirmed',
  );
  const q2 = page.locator('.quiz-item').nth(1);
  await q2.locator('.quiz-option', { hasText: '你叫什么名字？' }).click();
  check((await q2.locator('.quiz-item__feedback.is-correct').count()) === 1, 'Second quiz answer is confirmed');
  check(
    (await page.locator('.story-quiz .section-meta').innerText()).trim() === '2 of 2 answered',
    'Quiz counter reaches 2 of 2',
  );
  await page.screenshot({ path: join(SHOTS, '31-story-quiz-done.png'), fullPage: true });

  console.log('Story read-aloud flow');
  await page.locator('.story-quiz__foot').getByRole('button', { name: 'Read it aloud' }).click();
  await page.locator('.aloud-card').waitFor();
  check(
    (await page.locator('.aloud-progress__count').innerText()).trim() === 'Sentence 1 of 7',
    'Read aloud starts at sentence 1 of 7',
  );
  check((await aloudTarget(page)) === '你好！我叫小满。', 'Speaker label is stripped from the read-aloud target');
  check(
    (await page.locator('.aloud-speaker').innerText()).replace(/\s+/g, ' ').trim() === '小满 says',
    'Speaker is shown separately above the line',
  );
  await speakToPanel(page, '你好！我叫小满。', 'success');
  check((await page.locator('.aloud-panel .speech-score .score-char').count()) === 6, 'Sentence 1 scores its six characters');
  await page.screenshot({ path: join(SHOTS, '32-story-aloud-pass.png'), fullPage: true });
  await page.getByRole('button', { name: 'Next sentence' }).click();
  await page.locator('.aloud-progress__count').filter({ hasText: 'Sentence 2 of 7' }).waitFor();

  await speakToPanel(page, '不知道', 'wrong');
  check((await page.locator('.aloud-panel.call-panel--retry').count()) === 1, 'A missed sentence opens the retry panel');
  check(
    (await page.getByRole('button', { name: 'Try again' }).count()) === 1 &&
      (await page.getByRole('button', { name: 'Continue anyway' }).count()) === 1,
    'Read-aloud retry panel offers Try again and Continue anyway',
  );
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.locator('.mic-btn').waitFor();
  await speakToPanel(page, await aloudTarget(page), 'success');
  const firstReadNote = (await page.locator('.call-retry-note').innerText()).replace(/\s+/g, ' ');
  // The mock recognizer always returns 同名 as its second alternative, so this
  // miss scores 17% (名字 matches 名) rather than 0 for sentence 2.
  check(firstReadNote.includes('first read (17%)'), `Retry keeps the first-read score visible (${firstReadNote.trim()})`);
  await page.getByRole('button', { name: 'Next sentence' }).click();
  await page.locator('.aloud-progress__count').filter({ hasText: 'Sentence 3 of 7' }).waitFor();

  await speakToPanel(page, '不知道', 'wrong');
  await page.getByRole('button', { name: 'Continue anyway' }).click();
  await page.locator('.aloud-progress__count').filter({ hasText: 'Sentence 4 of 7' }).waitFor();

  for (let sentenceNo = 4; sentenceNo <= 7; sentenceNo += 1) {
    await speakToPanel(page, await aloudTarget(page), 'success');
    if (sentenceNo === 7) {
      await page.screenshot({ path: join(SHOTS, '33-story-aloud-last.png'), fullPage: true });
      await page.getByRole('button', { name: 'Finish and see results' }).click();
    } else {
      await page.getByRole('button', { name: 'Next sentence' }).click();
      await page.locator('.aloud-progress__count').filter({ hasText: `Sentence ${sentenceNo + 1} of 7` }).waitFor();
    }
  }
  await page.locator('.aloud-summary .call-summary').waitFor();

  check((await page.locator('.aloud-summary .call-recap__row').count()) === 7, 'Read-aloud summary recaps every sentence');
  const storyAverage = (await page.locator('.aloud-summary .call-summary__score .score-dial__value').innerText()).replace(
    /\s+/g,
    '',
  );
  // First reads: 100, 17, 25, 100, 100, 100, 100 -> 542 / 7 = 77.
  check(storyAverage === '77%', `Read-aloud summary averages first reads (${storyAverage})`);
  const aloudStats = (await page.locator('.aloud-summary .call-summary__stats').innerText()).replace(/\s+/g, ' ');
  check(
    aloudStats.includes('Sentences cleared 6 / 7') &&
      aloudStats.includes('Clear on first read 5 / 7') &&
      aloudStats.includes('Retries 1') &&
      aloudStats.includes('Self-rated 0'),
    `Read-aloud stats add up (${aloudStats.trim()})`,
  );
  const aloudPills = (await page.locator('.aloud-summary .call-recap__result .pill').allInnerTexts()).map((text) =>
    text.trim(),
  );
  check(
    aloudPills.filter((text) => text === 'First read clear').length === 5 &&
      aloudPills.some((text) => text.includes('Passed on retry')) &&
      aloudPills.some((text) => text.includes('Needs another read')),
    `First-read outcomes are labelled (${aloudPills.join(', ')})`,
  );
  check((await page.locator('.aloud-summary .weak-sound').count()) > 0, 'Read-aloud summary lists weak sounds from first reads');
  const storyStored = await page.evaluate(
    () => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}').stories?.['hello-xiaoming'],
  );
  check(
    Boolean(storyStored) &&
      storyStored.bestScore === 77 &&
      storyStored.lastScore === 77 &&
      storyStored.attempts === 1 &&
      storyStored.scoredSentences === 7 &&
      storyStored.totalSentences === 7,
    'Story result saved to localStorage (bestScore 77, 7 scored sentences)',
  );
  check(
    (await page.locator('.sidebar .nav-link', { hasText: 'Stories' }).locator('.nav-link__meta').innerText()) === '1/6',
    'Sidebar story count moves to 1/6',
  );
  await page.screenshot({ path: join(SHOTS, '34-story-summary-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(180);
  await noOverflow(page, 'Story read-aloud summary');
  await page.screenshot({ path: join(SHOTS, '35-story-summary-320.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(120);

  await page.getByRole('button', { name: 'Read again' }).click();
  await page.locator('.aloud-card').waitFor();
  check(
    (await page.locator('.aloud-progress__count').innerText()).trim() === 'Sentence 1 of 7' &&
      (await page.locator('.aloud-panel').count()) === 0,
    'Read again resets the sentence loop',
  );

  await page.goto(`${BASE}/#/stories/xiaoman-day?mode=aloud`, { waitUntil: 'networkidle' });
  await page.locator('.aloud-card').waitFor();
  check(
    (await page.locator('.reader-toolbar .segmented__btn.is-active').innerText()).trim() === 'Read aloud',
    '?mode=aloud opens the reader directly in Read aloud mode',
  );

  await page.goto(`${BASE}/#/stories`, { waitUntil: 'networkidle' });
  await page.locator('.story-meter').waitFor();
  check(
    (await page.locator('.story-meter__value').innerText()).replace(/\s+/g, ' ').trim() === '1 of 6',
    'Stories meter shows 1 of 6 after finishing',
  );
  check(
    (await page.locator('.story-card.is-done').count()) === 1 &&
      (await page.locator('.story-card.is-done').innerText()).includes('best first-read average 77%'),
    'Finished story card shows its best first-read average',
  );
  await page.screenshot({ path: join(SHOTS, '36-stories-after.png'), fullPage: true });

  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' });
  await page.locator('.desk-grid').waitFor();
  const callTile = (await page.locator('.desk-grid .tile', { hasText: 'Call 小满' }).innerText()).replace(/\s+/g, ' ');
  check(
    callTile.includes('50%') && callTile.includes('best first-try average') && callTile.includes('Open the call studio'),
    'Today call tile shows the saved 50% best average',
  );
  const storyTile = (await page.locator('.desk-grid .tile', { hasText: 'Stories' }).innerText()).replace(/\s+/g, ' ');
  check(
    storyTile.includes('1 of 6 stories read aloud') && storyTile.includes('Best first-read average: 77%'),
    'Today stories tile shows 1 of 6 and the 77% best average',
  );
  await page.screenshot({ path: join(SHOTS, '37-today-after.png'), fullPage: true });

  console.log('Missions index + detail');
  await page.locator('.sidebar .nav-link', { hasText: 'Missions' }).click();
  await page.getByRole('heading', { name: `${MISSIONS.length} missions` }).waitFor();
  check((await page.locator('.mission-list > li').count()) === MISSIONS.length, 'All mission cards render');
  await page.screenshot({ path: join(SHOTS, '02-missions-desktop.png'), fullPage: true });
  await page.getByRole('link', { name: /你好/ }).first().click();
  await page.getByRole('heading', { name: /你好/ }).waitFor();
  check((await page.locator('.word-row').count()) === 7, 'Mission detail lists 7 words');
  await page.screenshot({ path: join(SHOTS, '03-detail-desktop.png'), fullPage: true });

  console.log('Mission 1 session');
  await page.getByRole('button', { name: /Begin mission/ }).click();
  await page.getByRole('heading', { name: 'Listen. Then repeat.' }).waitFor();
  check(page.url().includes('#/session/mission/hello'), 'Session route opens');

  const helloPlan: Array<{ kind: string; answer?: string }> = [
    { kind: 'learn' },
    { kind: 'learn' },
    { kind: 'learn' },
    { kind: 'listen', answer: 'hello' },
    { kind: 'write' },
    { kind: 'learn' },
    { kind: 'learn' },
    { kind: 'learn' },
    { kind: 'learn' },
    { kind: 'pinyin', answer: 'xiè xie' },
    { kind: 'write' },
    { kind: 'listen', answer: 'sorry' },
    { kind: 'pinyin', answer: 'bú kè qi' },
    { kind: 'read', answer: 'goodbye' },
    { kind: 'speak' },
    { kind: 'speak' },
  ];

  for (let i = 0; i < helloPlan.length; i += 1) {
    const step = helloPlan[i];
    if (i === 0) await page.screenshot({ path: join(SHOTS, '04-learn-step.png'), fullPage: true });
    if (i === 13) await page.screenshot({ path: join(SHOTS, '05-read-step.png'), fullPage: true });
    if (step.kind === 'learn') {
      await page.getByRole('button', { name: /^Next/ }).click();
    } else if (step.kind === 'listen' || step.kind === 'read' || step.kind === 'pinyin') {
      await page.locator('.option', { hasText: step.answer ?? '' }).first().click();
      await page.locator('.feedback').waitFor();
      const head = await page.locator('.feedback__head').innerText();
      check(head.includes('Correct'), `Step ${i + 1} ${step.kind} answers correctly`);
      if (i === 12) await page.screenshot({ path: join(SHOTS, '06-feedback-step.png'), fullPage: true });
      await page.locator('.feedback__actions button:last-child').click();
    } else if (step.kind === 'write') {
      if (i === 4) {
        await page.screenshot({ path: join(SHOTS, '07-write-step.png'), fullPage: true });
        await finishWriteByTrace(page);
        check(true, 'Traced 你 stroke by stroke and continued');
      } else {
        await finishWriteBySkip(page);
      }
    } else if (step.kind === 'speak') {
      if (i === 14) {
        await page.evaluate(() => {
          (window as unknown as { __fakeTranscript: string }).__fakeTranscript = '你好';
        });
        await page.locator('.mic-btn').click();
        await page.locator('.mic-live').waitFor({ timeout: 2000 });
        await page.screenshot({ path: join(SHOTS, '08-speak-listening.png'), fullPage: true });
        await page.locator('.speak-result--success').waitFor({ timeout: 5000 });
        check(true, 'Mocked speech recognition returns success');
        await page.getByRole('button', { name: /^Continue/ }).click();
      } else {
        await answerSpeak(page);
      }
    }
  }

  await page.getByRole('heading', { name: 'Mission complete.' }).waitFor({ timeout: 8000 });
  check(true, 'Mission summary appears');
  check((await page.locator('.summary__skipped').innerText()).includes('You skipped 1 step'), 'Summary notes the skipped write step');
  check(
    (await page.locator('.summary-stat', { hasText: 'Characters written' }).innerText()).replace(/\s+/g, ' ').includes('1 / 2'),
    'Summary counts the traced character as written (1 / 2)',
  );
  await page.screenshot({ path: join(SHOTS, '09-mission-summary.png'), fullPage: true });

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}'));
  check(Boolean(stored.completed?.hello), 'Mission completion saved to localStorage');
  check(Object.keys(stored.records ?? {}).length === 7, 'Seven words entered the review queue');
  check(Boolean(stored.activity), 'Activity recorded for streak');

  await page.getByRole('button', { name: /Back to Today/ }).click();
  await page.getByRole('heading', { name: 'Today', exact: true }).waitFor();
  check((await page.locator('.mission-hero__title').innerText()).includes('我叫'), 'Today now points to mission 2');

  console.log('Review flow (make records due)');
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}');
    for (const record of Object.values(data.records ?? {}) as Array<{ dueAt: number }>) {
      record.dueAt = Date.now() - 60000;
    }
    localStorage.setItem('sheng-progress-v1', JSON.stringify(data));
  });
  await page.goto(`${BASE}/#/review`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Review', exact: true }).waitFor();
  check((await page.locator('.due-chip').count()) === 7, 'Review page lists 7 due chips');
  await page.screenshot({ path: join(SHOTS, '10-review-desktop.png'), fullPage: true });

  await page.getByRole('button', { name: /Review 7 words/ }).click();
  await page.locator('.session-bar__count').waitFor();
  let reviewGuard = 0;
  let speakReviewed = 0;
  while ((await page.locator('.summary').count()) === 0 && reviewGuard < 12) {
    reviewGuard += 1;
    if ((await page.locator('.activity--speak').count()) > 0) {
      await answerSpeak(page);
      speakReviewed += 1;
    } else {
      await page.locator('.options .option').first().click();
      await page.locator('.feedback').waitFor();
      await page.locator('.feedback__actions button:last-child').click();
    }
    await page.waitForTimeout(120);
  }
  await page.locator('.summary').waitFor({ timeout: 5000 });
  check(true, `Review session completed (${reviewGuard} steps, ${speakReviewed} spoken)`);
  check((await page.locator('.summary__title').innerText()).length > 3, 'Review summary renders title');
  await page.screenshot({ path: join(SHOTS, '11-review-summary.png'), fullPage: true });
  const afterReview = await page.evaluate(() => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}'));
  const allRecorded = Object.values(afterReview.records ?? {}) as Array<{ level: number; dueAt: number }>;
  check(allRecorded.every((r) => r.dueAt > Date.now()), 'Every reviewed word moved into the future');
  check(Object.keys(afterReview.records ?? {}).length === 7, 'No words were lost in review');

  await page.goto(`${BASE}/#/review`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Review', exact: true }).waitFor();
  check((await page.locator('.review-empty').count()) === 1, 'Review page shows empty/caught-up state when nothing is due');
  check((await page.locator('.schedule-row').count()) === 7, 'Schedule lists 7 learned words');

  console.log('Pinyin lab + Tone Gym');
  await page.goto(`${BASE}/#/pinyin?focus=tone-gym`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'The sound of Mandarin' }).waitFor();
  await page.waitForTimeout(300);
  const gymTop = await page.locator('#tone-gym').evaluate((el) => el.getBoundingClientRect().top);
  check(gymTop >= 0 && gymTop < 550, `focus=tone-gym scrolls the gym into view (top=${Math.round(gymTop)})`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(SHOTS, '12-pinyin-top.png'), fullPage: false });
  await page.locator('#tones').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, '13-pinyin-tones.png'), fullPage: false });
  await page.locator('#sounds').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, '14-pinyin-sounds.png'), fullPage: false });
  await page.locator('#tone-gym').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, '15-tone-gym-idle.png'), fullPage: false });

  await page.getByRole('button', { name: 'Start ten rounds' }).click();
  let gymScore = 0;
  for (let round = 0; round < 10; round += 1) {
    await page.waitForFunction((min) => {
      const spoken = (window as unknown as { __spoken: string[] }).__spoken;
      return spoken.length > min;
    }, round, { timeout: 4000 });
    const spokenText = await page.evaluate(() => {
      const spoken = (window as unknown as { __spoken: string[] }).__spoken;
      return spoken[spoken.length - 1];
    });
    const tone = TONES[spokenText];
    if (!tone) throw new Error(`Unexpected gym syllable: ${spokenText}`);
    const isLast = round === 9;
    // Deliberately miss every fourth round so the result is not a perfect run.
    const chosen = round % 4 === 3 ? ((tone % 4) + 1) : tone;
    if (chosen === tone) gymScore += 1;
    await page.getByRole('button', { name: new RegExp(`^${ORDINAL[chosen]} tone`) }).click();
    if (round === 0) {
      await page.waitForTimeout(120);
      await page.screenshot({ path: join(SHOTS, '16-tone-gym-playing.png'), fullPage: false });
    }
    await page.getByRole('button', { name: isLast ? 'See my score' : 'Next sound' }).click();
  }
  await page.locator('.gym--done').waitFor();
  const shownScore = await page.locator('.gym__done-number').innerText();
  check(Number(shownScore) === gymScore, `Tone Gym reports the actual score (${shownScore}/10)`);
  const bestAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}').toneGymBest);
  check(bestAfter === gymScore, 'Tone Gym best is saved to localStorage');
  await page.screenshot({ path: join(SHOTS, '17-tone-gym-done.png'), fullPage: false });

  console.log('Translator (offline phrasebook + mocked online translation)');
  await page.goto(`${BASE}/#/translate`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Say it in Mandarin' }).waitFor();
  check((await page.locator('.translate-idle').count()) === 1, 'Translator starts with idle guidance');

  await page.locator('.translate-example', { hasText: 'Where is the train station?' }).click();
  await page.locator('.translate-result--done').waitFor({ timeout: 5000 });
  const firstHanzi = (await page.locator('.translate-result__hanzi').innerText()).trim();
  const firstPinyin = (await page.locator('.translate-result__pinyin').innerText()).replace(/\s+/g, ' ').trim();
  check(firstHanzi === '火车站在哪里？', `Phrasebook example translates to characters (${firstHanzi})`);
  check(firstPinyin.includes('huǒ chē zhàn'), `Translator shows tone-marked pinyin (${firstPinyin})`);
  check(
    (await page.locator('.translate-result__head .pill').innerText()).includes('Phrasebook'),
    'Phrasebook result is labelled offline',
  );
  const spokenBefore = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length);
  await page.locator('.translate-result__actions .speak-btn--solid').click();
  await page.waitForFunction(
    (min) => (window as unknown as { __spoken: string[] }).__spoken.length > min,
    spokenBefore,
    { timeout: 3000 },
  );
  const spokenPhrase = await page.evaluate(() => {
    const spoken = (window as unknown as { __spoken: string[] }).__spoken;
    return spoken[spoken.length - 1];
  });
  check(spokenPhrase === firstHanzi, 'Hear it sends the Chinese sentence to the Mandarin voice');
  await page.evaluate((text) => {
    (window as unknown as { __fakeTranscript: string }).__fakeTranscript = text;
  }, firstHanzi);
  await page.getByRole('button', { name: 'Say it', exact: true }).click();
  await page.locator('.translate-say__panel .speech-score').waitFor({ timeout: 5000 });
  const sayScore = (await page.locator('.translate-say__panel .score-dial__value').innerText()).replace(/\s+/g, '');
  check(sayScore === '100%', `Say it repeats the phrase and shows a score (${sayScore})`);
  check(
    (await page.locator('.translate-say__panel .score-chars .score-char').count()) === 6,
    'Say it shows character-by-character feedback',
  );
  check(
    (await page.locator('.translate-recent .translate-recent__item').count()) === 1,
    'Recent translations keep the phrasebook result',
  );
  await page.screenshot({ path: join(SHOTS, '51-translate-phrasebook.png'), fullPage: true });

  // Mock the online endpoint so the network path is tested without depending on the live service.
  const mockTranslateRoute = async (route: import('playwright-core').Route) => {
    const url = route.request().url();
    if (url.includes('translate.googleapis.com')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify([[['我的手机没电了。', 'My phone is out of battery.', null, null, 3]], null, 'en']),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify(['我的手机没电了。']),
      });
    }
  };
  await page.route('**/translate_a/**', mockTranslateRoute);
  await page.locator('#translate-input').fill('My phone is out of battery.');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await page.locator('.translate-result--done .pill', { hasText: 'Google' }).waitFor({ timeout: 5000 });
  const onlineHanzi = (await page.locator('.translate-result__hanzi').innerText()).trim();
  const onlinePinyin = (await page.locator('.translate-result__pinyin').innerText()).replace(/\s+/g, ' ');
  check(
    onlineHanzi === '我的手机没电了。' && onlinePinyin.includes('wǒ de shǒu jī'),
    'Online translation path renders mocked characters and pinyin',
  );
  check((await page.locator('.translate-recent__item').count()) === 2, 'Recent list updates after online translation');
  await page.screenshot({ path: join(SHOTS, '52-translate-result.png'), fullPage: true });
  await page.unroute('**/translate_a/**', mockTranslateRoute);

  // Saved translations come from localStorage, so a failing network route must not matter.
  await page.route('**/translate_a/**', (route) =>
    route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.translate-recent__item', { hasText: 'My phone is out of battery.' }).click();
  await page.locator('.translate-result--done').waitFor({ timeout: 5000 });
  check(
    (await page.locator('.translate-result__hanzi').innerText()).trim() === '我的手机没电了。',
    'Saved translation is remembered after reload without the network',
  );
  await page.unroute('**/translate_a/**');

  console.log('Self-rated fallback (no speech recognition)');
  const fallbackContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await fallbackContext.addInitScript(`
    (() => {
      Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true });
    })();
  `);
  const fbPage = await fallbackContext.newPage();
  const fbErrors: string[] = [];
  fbPage.on('pageerror', (error) => fbErrors.push(`pageerror: ${error.message}`));
  await fbPage.goto(`${BASE}/#/stories/xiaoman-day?mode=aloud`, { waitUntil: 'networkidle' });
  await fbPage.locator('.aloud-card').waitFor();
  check(
    (await fbPage.locator('.read-mic--fallback').count()) === 1,
    'Read-aloud shows the record-and-compare fallback without recognition',
  );
  check(
    (await fbPage.locator('.read-mic--fallback').innerText()).includes('Live scoring is not available in this browser'),
    'Fallback explains why live scoring is unavailable',
  );
  await fbPage.screenshot({ path: join(SHOTS, '45-fallback-aloud.png'), fullPage: true });
  const fallbackSentences = 6;
  for (let index = 0; index < fallbackSentences; index += 1) {
    await fbPage.locator('.read-mic--fallback .mic-btn').click();
    // Recording stops by itself after 8 s; stop it right away so the test stays quick.
    const stopBtn = fbPage.locator('.read-mic--fallback .recorder .mic-btn.is-listening');
    await stopBtn
      .waitFor({ timeout: 5000 })
      .then(() => stopBtn.click())
      .catch(() => undefined);
    await fbPage
      .locator('.read-mic--fallback .recorder--review')
      .waitFor({ timeout: 8000 })
      .catch(() => undefined);
    if ((await fbPage.locator('.read-mic--fallback .recorder--review').count()) > 0) {
      if (index === 0) await fbPage.screenshot({ path: join(SHOTS, '46-fallback-review.png'), fullPage: true });
      await fbPage.locator('.read-mic--fallback').getByRole('button', { name: 'Sounds right' }).click();
    } else {
      // No microphone at all: the error panel still offers the honest self-rating path.
      await fbPage.getByRole('button', { name: 'I practiced aloud' }).click();
    }
    await fbPage.locator('.aloud-panel .speak-result--success').waitFor({ timeout: 5000 });
    if (index === 0) {
      check(
        (await fbPage.locator('.aloud-panel .speak-result--success').innerText()).includes('self-rated'),
        'Accepted fallback sentence is marked practiced, not scored',
      );
      await fbPage.screenshot({ path: join(SHOTS, '47-fallback-selfrated.png'), fullPage: true });
    }
    const last = index === fallbackSentences - 1;
    await fbPage.getByRole('button', { name: last ? 'Finish and see results' : 'Next sentence' }).click();
    if (!last) {
      await fbPage.locator('.aloud-progress__count').filter({ hasText: `Sentence ${index + 2} of ${fallbackSentences}` }).waitFor();
    }
  }
  await fbPage.locator('.aloud-summary .call-summary').waitFor();
  check(
    (await fbPage.locator('.aloud-summary .call-summary__selfrated').count()) === 1 &&
      (await fbPage.locator('.aloud-summary .score-dial').count()) === 0,
    'All-self-rated summary shows no fabricated score',
  );
  const fbStats = (await fbPage.locator('.aloud-summary .call-summary__stats').innerText()).replace(/\s+/g, ' ');
  check(
    fbStats.includes('Sentences cleared 6 / 6') && fbStats.includes('Self-rated 6'),
    `Self-rated stats count practiced sentences (${fbStats.trim()})`,
  );
  const fbStored = await fbPage.evaluate(
    () => JSON.parse(localStorage.getItem('sheng-progress-v1') ?? '{}').stories?.['xiaoman-day'],
  );
  check(
    Boolean(fbStored) && fbStored.bestScore === null && fbStored.lastScore === null && fbStored.attempts === 1,
    'Self-rated story saved with a null score',
  );
  await fbPage.screenshot({ path: join(SHOTS, '48-fallback-summary.png'), fullPage: true });
  check(fbErrors.length === 0, `Fallback flow has no page errors${fbErrors.length ? `: ${fbErrors.join(' | ')}` : ''}`);
  await fallbackContext.close();

  console.log('Every call and story opens');
  for (const scenario of CALLS) {
    await page.goto(`${BASE}/#/call/${scenario.id}`, { waitUntil: 'networkidle' });
    await page.locator('.call-ready').waitFor();
    const readyTitle = (await page.locator('.call-ready__hanzi').innerText()).trim();
    await page.getByRole('button', { name: 'Start call', exact: true }).click();
    await page.locator('.call-live__stage').waitFor();
    const turnNo = (await page.locator('.call-live__meta').innerText()).trim();
    const firstLine = (await page.locator('.call-subtitles__hanzi').innerText()).trim();
    check(
      readyTitle === scenario.title && turnNo.includes('1/4') && firstLine === scenario.turns[0].tutor.hanzi,
      `Call ${scenario.id} opens ready, then on ${scenario.title} turn 1 of 4`,
    );
  }
  for (const story of STORIES) {
    await page.goto(`${BASE}/#/stories/${story.id}`, { waitUntil: 'networkidle' });
    await page.locator('.reader-head').waitFor();
    const heading = (await page.locator('.reader-title').innerText()).replace(/\s+/g, ' ');
    const lines = await page.locator('.story-line').count();
    const glossary = await page.locator('.reader-glossary .word-chip').count();
    const quiz = await page.locator('.quiz-item').count();
    check(
      heading.includes(story.title) &&
        lines === story.sentences.length &&
        glossary === story.glossary.length &&
        quiz === story.questions.length,
      `Story ${story.id} opens with ${lines} lines, ${glossary} glossary words, ${quiz} questions`,
    );
  }

  console.log('Edge states');
  await page.goto(`${BASE}/#/missions/does-not-exist`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /isn’t here|isn't here/ }).waitFor();
  check(true, 'Unknown mission shows friendly not-found card');
  await page.goto(`${BASE}/#/session/mission/does-not-exist`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /isn’t here|isn't here/ }).waitFor();
  check((await page.locator('.sidebar').count()) === 0, 'Session focus mode hides the shell');
  await page.goto(`${BASE}/#/nope`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /isn’t here|isn't here/ }).waitFor();
  check(true, 'Unknown route shows 404 card');
  await page.goto(`${BASE}/#/call/does-not-exist`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /isn’t on the line|isn't on the line/ }).waitFor();
  check(true, 'Unknown call shows friendly not-found card');
  await page.goto(`${BASE}/#/stories/does-not-exist`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /isn’t on the shelf|isn't on the shelf/ }).waitFor();
  check(true, 'Unknown story shows friendly not-found card');
  await page.goto(`${BASE}/#/session/review`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Nothing is due right now.' }).waitFor();
  check(true, 'Empty review session explains the schedule');

  console.log('Mobile viewport');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Today', exact: true }).waitFor();
  check(await page.locator('.mobile-header').isVisible(), 'Mobile header visible');
  check(await page.locator('.mobile-nav').isVisible(), 'Mobile bottom nav visible');
  check(!(await page.locator('.sidebar').isVisible()), 'Desktop sidebar hidden on mobile');
  const mobileLabels = (await page.locator('.mobile-nav__link').allInnerTexts()).map((text) => text.trim());
  check(
    mobileLabels.join('|') === 'Today|Learn|Review|Words|More',
    `Mobile nav shows five tabs (${mobileLabels.join(', ')})`,
  );
  await page.screenshot({ path: join(SHOTS, '18-today-mobile.png'), fullPage: true });
  await page.goto(`${BASE}/#/pinyin`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'The sound of Mandarin' }).waitFor();
  await page.screenshot({ path: join(SHOTS, '19-pinyin-mobile.png'), fullPage: true });
  await page.goto(`${BASE}/#/missions`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: `${MISSIONS.length} missions` }).waitFor();
  await page.screenshot({ path: join(SHOTS, '20-missions-mobile.png'), fullPage: true });

  console.log('320px layouts');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${BASE}/#/today`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Today', exact: true }).waitFor();
  await page.waitForTimeout(150);
  const navMetrics = await page.locator('.mobile-nav').evaluate((el) => ({
    scroll: el.scrollWidth,
    client: el.clientWidth,
  }));
  check(navMetrics.scroll <= navMetrics.client, `Five-tab mobile nav fits at 320px (${navMetrics.scroll}/${navMetrics.client})`);
  const linkMetrics = await page.locator('.mobile-nav__link').evaluateAll((els) =>
    els.map((el) => ({ scroll: el.scrollWidth, client: el.clientWidth, text: (el.textContent ?? '').trim() })),
  );
  check(
    linkMetrics.every((entry) => entry.scroll <= entry.client + 1),
    `Mobile tab labels fit their columns at 320px (${linkMetrics.map((entry) => `${entry.text}:${entry.scroll}/${entry.client}`).join(', ')})`,
  );
  await noOverflow(page, 'Today at 320');
  await page.screenshot({ path: join(SHOTS, '38-today-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/translate`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Say it in Mandarin' }).waitFor();
  await page.locator('.translate-example').first().click();
  await page.locator('.translate-result--done').waitFor({ timeout: 5000 });
  await page.waitForTimeout(150);
  await noOverflow(page, 'Translator at 320');
  await page.screenshot({ path: join(SHOTS, '53-translate-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/call`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Call 小满' }).waitFor();
  await page.waitForTimeout(150);
  await noOverflow(page, 'Call lobby at 320');
  await page.screenshot({ path: join(SHOTS, '39-call-lobby-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/call/hello`, { waitUntil: 'networkidle' });
  await page.locator('.call-ready').waitFor();
  await noOverflow(page, 'Call ready screen at 320');
  await page.screenshot({ path: join(SHOTS, '40-call-ready-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/call/teahouse`, { waitUntil: 'networkidle' });
  await page.locator('.call-ready').waitFor();
  await page.getByRole('button', { name: 'Start call', exact: true }).click();
  await page.locator('.call-live__stage').waitFor();
  await page.waitForTimeout(180);
  await noOverflow(page, 'Call room at 320');
  await page.screenshot({ path: join(SHOTS, '41-call-room-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/stories`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Stories', exact: true }).waitFor();
  await page.waitForTimeout(150);
  await noOverflow(page, 'Stories library at 320');
  await page.screenshot({ path: join(SHOTS, '42-stories-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/stories/xiaoman-day`, { waitUntil: 'networkidle' });
  await page.locator('.reader-head').waitFor();
  await page.waitForTimeout(150);
  await noOverflow(page, 'Story reader at 320');
  await page.screenshot({ path: join(SHOTS, '43-story-reader-320.png'), fullPage: true });

  await page.goto(`${BASE}/#/stories/xiaoman-day?mode=aloud`, { waitUntil: 'networkidle' });
  await page.locator('.aloud-card').waitFor();
  await page.waitForTimeout(150);
  await noOverflow(page, 'Story read-aloud at 320');
  await page.screenshot({ path: join(SHOTS, '44-story-aloud-320.png'), fullPage: true });

  check(consoleErrors.length === 0, `No console or page errors${consoleErrors.length ? `: ${consoleErrors.slice(0, 4).join(' | ')}` : ''}`);

  await browser.close();

  console.log(`\n${results.length - problems.length}/${results.length} checks passed.`);
  if (problems.length) {
    console.error('Failed checks:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
