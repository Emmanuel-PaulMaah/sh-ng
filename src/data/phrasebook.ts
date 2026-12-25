import { ALL_ITEMS } from './course';
import { STORIES } from './stories';
import { CALLS } from './calls';
import { GRAMMAR_LESSONS } from './grammar';

export interface PhrasebookEntry {
  english: string;
  hanzi: string;
}

/**
 * Everyday English sentences with a natural Mandarin equivalent.
 * These are checked before any network request, so common phrases translate
 * instantly and keep working offline. Pinyin is generated at runtime.
 */
const CURATED: Array<[english: string, hanzi: string]> = [
  ['Good morning', '早上好！'],
  ['Good afternoon', '下午好！'],
  ['Good evening', '晚上好！'],
  ['Good night', '晚安。'],
  ['How are you?', '你好吗？'],
  ["I'm fine, thank you.", '我很好，谢谢。'],
  ['Nice to meet you.', '很高兴认识你。'],
  ['Long time no see.', '好久不见。'],
  ['See you tomorrow.', '明天见。'],
  ["How's it going?", '最近怎么样？'],
  ['Thank you very much.', '非常感谢。'],
  ['No problem.', '没问题。'],
  ['Excuse me.', '不好意思。'],
  ['Yes.', '是的。'],
  ['No.', '不是。'],
  ["I don't understand.", '我不懂。'],
  ["I don't know.", '我不知道。'],
  ['Do you speak English?', '你会说英语吗？'],
  ["I can't speak Chinese.", '我不会说中文。'],
  ['Please speak slowly.', '请说慢一点。'],
  ['Please say that again.', '请再说一遍。'],
  ['What does this mean?', '这是什么意思？'],
  ['How do you say this in Chinese?', '这个用中文怎么说？'],
  ['Could you write it down?', '你可以写下来吗？'],
  ['Where is the bathroom?', '洗手间在哪里？'],
  ['Where is the train station?', '火车站在哪里？'],
  ['Where is the airport?', '机场在哪里？'],
  ['Where is the hotel?', '酒店在哪里？'],
  ['Where is the supermarket?', '超市在哪里？'],
  ['Where is the hospital?', '医院在哪里？'],
  ['Where is the nearest hospital?', '最近的医院在哪里？'],
  ['Where is the pharmacy?', '药店在哪里？'],
  ['Where can I buy a ticket?', '我在哪里可以买票？'],
  ['One ticket, please.', '请给我一张票。'],
  ['Please take me to this address.', '请带我去这个地址。'],
  ['Stop here, please.', '请在这里停。'],
  ['How long does it take?', '要多长时间？'],
  ["I'm lost.", '我迷路了。'],
  ['Can you help me?', '你能帮我吗？'],
  ['Please help me.', '请帮帮我。'],
  ['Call the police!', '请叫警察！'],
  ['I need a doctor.', '我需要医生。'],
  ["I don't feel well.", '我不舒服。'],
  ['I lost my passport.', '我的护照丢了。'],
  ['How much is this?', '这个多少钱？'],
  ['How much does it cost?', '这个多少钱？'],
  ['How much?', '多少钱？'],
  ["That's too expensive.", '太贵了。'],
  ['Can you make it cheaper?', '能便宜一点吗？'],
  ['Can I pay by card?', '可以刷卡吗？'],
  ['I would like a cup of tea.', '我要一杯茶。'],
  ['I would like a cup of coffee.', '我要一杯咖啡。'],
  ['I would like to order.', '我要点菜。'],
  ['Can I have the menu?', '请给我菜单。'],
  ['The bill, please.', '买单，谢谢。'],
  ['This is delicious.', '这个很好吃。'],
  ["I'm hungry.", '我饿了。'],
  ["I'm thirsty.", '我渴了。'],
  ["I'm vegetarian.", '我吃素。'],
  ["I don't eat meat.", '我不吃肉。'],
  ['Not too spicy, please.', '不要太辣。'],
  ["I'm allergic to peanuts.", '我对花生过敏。'],
  ['Where are you from?', '你是哪里人？'],
  ["I'm from America.", '我来自美国。'],
  ["I'm a student.", '我是学生。'],
  ['What time is it?', '现在几点？'],
  ['Where do you live?', '你住在哪里？'],
  ["What's your phone number?", '你的电话号码是多少？'],
  ['Wait a moment.', '等一下。'],
  ['No, thanks.', '不用，谢谢。'],
  ["I'm sorry I'm late.", '对不起，我迟到了。'],
  ['Happy birthday!', '生日快乐！'],
  ['Happy New Year!', '新年快乐！'],
  ['I love you.', '我爱你。'],
  ['I like Chinese food.', '我喜欢中国菜。'],
  ['I have a reservation.', '我预订了。'],
  ['Is there Wi-Fi here?', '这里有无线网吗？'],
  ["What's the Wi-Fi password?", '无线网密码是多少？'],
  ["I'm looking for the subway station.", '我在找地铁站。'],
  ['Have a nice day.', '祝你今天愉快。'],
];

const entries: PhrasebookEntry[] = [];
const seen = new Set<string>();

function push(english: string, hanzi: string): void {
  const cleanEnglish = english.replace(/\s+/g, ' ').trim();
  const cleanHanzi = hanzi.replace(/\s+/g, ' ').trim();
  if (!cleanEnglish || !cleanHanzi || !/\p{Script=Han}/u.test(cleanHanzi)) return;
  const key = cleanEnglish.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  entries.push({ english: cleanEnglish, hanzi: cleanHanzi });
}

for (const [english, hanzi] of CURATED) {
  push(english, hanzi);
}

// Mission words and phrases, including slash-separated meanings like "I / me".
for (const item of ALL_ITEMS) {
  for (const meaning of item.meaning.split(/\s*[/;]\s*/)) {
    push(meaning, item.hanzi);
    const withoutNote = meaning.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    if (withoutNote && withoutNote !== meaning) push(withoutNote, item.hanzi);
  }
}

// Story sentences, with the dialogue speaker label stripped from both sides.
const SPEAKER_EN = /^[A-Za-z][A-Za-z .'-]{0,20}:\s*/;
const SPEAKER_ZH = /^[\u3400-\u9fff]{1,4}[：:]\s*/;
for (const story of STORIES) {
  for (const sentence of story.sentences) {
    push(sentence.english.replace(SPEAKER_EN, ''), sentence.hanzi.replace(SPEAKER_ZH, ''));
  }
}

// Call scripts: every tutor line and every accepted learner reply.
for (const call of CALLS) {
  for (const turn of call.turns) {
    push(turn.tutor.english, turn.tutor.hanzi);
    for (const answer of turn.answers) push(answer.english, answer.hanzi);
  }
}

// Grammar examples.
for (const lesson of GRAMMAR_LESSONS) {
  for (const block of lesson.blocks) {
    if (block.type !== 'pattern') continue;
    for (const example of block.examples) push(example.english, example.hanzi);
  }
}

export const PHRASEBOOK: readonly PhrasebookEntry[] = entries;
