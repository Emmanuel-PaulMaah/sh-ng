export type ActivitySpec =
  | { type: 'learn'; item: string }
  | { type: 'listen'; item: string }
  | { type: 'read'; item: string }
  | { type: 'pinyin'; item: string; options: [string, string, string, string] }
  | { type: 'write'; char: string }
  | { type: 'speak'; item: string };

export type ItemKind = 'word' | 'phrase' | 'number';

export interface WordItem {
  id: string;
  hanzi: string;
  /** Syllables separated by spaces; punctuation may trail the last syllable. */
  pinyin: string;
  meaning: string;
  literal?: string;
  note: string;
  kind: ItemKind;
}

export interface CharacterInfo {
  char: string;
  pinyin: string;
  gloss: string;
  /** Item that uses this character, so the writing step can show it in context. */
  wordId: string;
  note: string;
}

export interface Mission {
  id: string;
  number: number;
  numeral: string;
  title: string;
  titlePinyin: string;
  english: string;
  promise: string;
  /** A plain "can do" statement shown at the end of the mission. */
  canDo: string;
  items: WordItem[];
  script: ActivitySpec[];
}

export const CHARACTER_INFO: Record<string, CharacterInfo> = {
  你: {
    char: '你',
    pinyin: 'nǐ',
    gloss: 'you',
    wordId: 'nihao',
    note: '亻 (person) on the left + 尔. Seven strokes, starting with the short left-falling stroke.',
  },
  好: {
    char: '好',
    pinyin: 'hǎo',
    gloss: 'good',
    wordId: 'nihao',
    note: '女 (woman) + 子 (child). Six strokes: finish the left side before starting the right.',
  },
  我: {
    char: '我',
    pinyin: 'wǒ',
    gloss: 'I / me',
    wordId: 'wo',
    note: 'Seven strokes. One of the most useful characters you will write: I, me, or my.',
  },
  叫: {
    char: '叫',
    pinyin: 'jiào',
    gloss: 'to be called',
    wordId: 'jiao',
    note: '口 (mouth) on the left + 丩. What you do with your mouth: call out.',
  },
  名: {
    char: '名',
    pinyin: 'míng',
    gloss: 'name',
    wordId: 'mingzi',
    note: '夕 (evening) above 口 (mouth). Six strokes, top half first.',
  },
  一: {
    char: '一',
    pinyin: 'yī',
    gloss: 'one',
    wordId: 'yi',
    note: 'One stroke. In handwriting it rises very slightly from left to right.',
  },
  三: {
    char: '三',
    pinyin: 'sān',
    gloss: 'three',
    wordId: 'san',
    note: 'Three horizontal strokes. The middle one is the shortest.',
  },
  十: {
    char: '十',
    pinyin: 'shí',
    gloss: 'ten',
    wordId: 'shiten',
    note: 'Two strokes: horizontal first, then vertical.',
  },
  要: {
    char: '要',
    pinyin: 'yào',
    gloss: 'to want',
    wordId: 'yao',
    note: '覀 on top + 女 (woman) below. Nine strokes; take the top half first.',
  },
  茶: {
    char: '茶',
    pinyin: 'chá',
    gloss: 'tea',
    wordId: 'cha',
    note: '艹 (grass) on top, 人 in the middle, 木 (tree) below: tea comes from leaves.',
  },
  水: {
    char: '水',
    pinyin: 'shuǐ',
    gloss: 'water',
    wordId: 'shui',
    note: 'Four strokes. It began as a drawing of a flowing stream.',
  },
  吃: {
    char: '吃',
    pinyin: 'chī',
    gloss: 'to eat',
    wordId: 'chi',
    note: '口 (mouth) on the left + 乞. Eating starts with the mouth.',
  },
  米: {
    char: '米',
    pinyin: 'mǐ',
    gloss: 'rice',
    wordId: 'mifan',
    note: 'Six strokes. It looks like grains scattered around a cross.',
  },
};

const helloItems: WordItem[] = [
  {
    id: 'nihao',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    meaning: 'hello',
    literal: 'you + good',
    note: 'Two third tones in a row: the first changes to second. Say ní hǎo, but write nǐ hǎo.',
    kind: 'phrase',
  },
  {
    id: 'xiexie',
    hanzi: '谢谢',
    pinyin: 'xiè xie',
    meaning: 'thank you',
    literal: 'thank + thank',
    note: 'The second xie is neutral and light: xiè xie.',
    kind: 'phrase',
  },
  {
    id: 'zaijian',
    hanzi: '再见',
    pinyin: 'zài jiàn',
    meaning: 'goodbye',
    literal: 'again + see',
    note: 'Literally “see you again.”',
    kind: 'phrase',
  },
  {
    id: 'qing',
    hanzi: '请',
    pinyin: 'qǐng',
    meaning: 'please',
    note: 'Also means “go ahead” when inviting someone to do something.',
    kind: 'word',
  },
  {
    id: 'duibuqi',
    hanzi: '对不起',
    pinyin: 'duì bu qǐ',
    meaning: 'sorry',
    literal: 'cannot face (you)',
    note: 'A real apology. The middle syllable bu is neutral.',
    kind: 'phrase',
  },
  {
    id: 'meiguanxi',
    hanzi: '没关系',
    pinyin: 'méi guān xi',
    meaning: "it's okay",
    literal: 'no connection',
    note: 'The usual reply to 对不起. The final xi is neutral.',
    kind: 'phrase',
  },
  {
    id: 'bukeqi',
    hanzi: '不客气',
    pinyin: 'bú kè qi',
    meaning: "you're welcome",
    literal: 'not polite',
    note: 'Literally “don’t be polite.” 不 is bù, but changes to bú before the fourth tone kè. The final qi is neutral.',
    kind: 'phrase',
  },
];

const nameItems: WordItem[] = [
  {
    id: 'wo',
    hanzi: '我',
    pinyin: 'wǒ',
    meaning: 'I / me',
    note: 'Used for “I,” “me,” and “my.”',
    kind: 'word',
  },
  {
    id: 'ni',
    hanzi: '你',
    pinyin: 'nǐ',
    meaning: 'you',
    note: 'The general, friendly “you.” 您 nín is a more formal option.',
    kind: 'word',
  },
  {
    id: 'jiao',
    hanzi: '叫',
    pinyin: 'jiào',
    meaning: 'to be called',
    note: 'The same word also means “to call” or “to shout.”',
    kind: 'word',
  },
  {
    id: 'shenme',
    hanzi: '什么',
    pinyin: 'shén me',
    meaning: 'what',
    note: '“What?” The me is neutral and quick.',
    kind: 'word',
  },
  {
    id: 'mingzi',
    hanzi: '名字',
    pinyin: 'míng zi',
    meaning: 'name',
    literal: 'given name + written character',
    note: '子 is neutral here: míng zi.',
    kind: 'word',
  },
  {
    id: 'shi',
    hanzi: '是',
    pinyin: 'shì',
    meaning: 'to be',
    note: 'Links two nouns: A 是 B means “A is B.”',
    kind: 'word',
  },
  {
    id: 'meiguoren',
    hanzi: '美国人',
    pinyin: 'Měi guó rén',
    meaning: 'American (person)',
    literal: 'America + person',
    note: '国 guó means country; 人 rén means person.',
    kind: 'phrase',
  },
  {
    id: 'zhongguoren',
    hanzi: '中国人',
    pinyin: 'Zhōng guó rén',
    meaning: 'Chinese (person)',
    literal: 'China + person',
    note: '中国 Zhōngguó is literally “middle country.”',
    kind: 'phrase',
  },
  {
    id: 'ni-jiao-shenme-mingzi',
    hanzi: '你叫什么名字？',
    pinyin: 'nǐ jiào shén me míng zi?',
    meaning: "What's your name?",
    literal: 'you called what name',
    note: 'The most natural way to ask. The question mark is Chinese ？ in writing.',
    kind: 'phrase',
  },
  {
    id: 'wo-jiao-xiaoming',
    hanzi: '我叫小明。',
    pinyin: 'wǒ jiào Xiǎo Míng.',
    meaning: 'My name is Xiaoming.',
    literal: 'I am-called Little Bright',
    note: 'Swap 小明 for your own name. 小 xiǎo (little) often starts friendly nicknames.',
    kind: 'phrase',
  },
  {
    id: 'wo-shi-meiguoren',
    hanzi: '我是美国人。',
    pinyin: 'wǒ shì Měi guó rén.',
    meaning: "I'm American.",
    literal: 'I am America-person',
    note: 'To say you are Chinese: 我是中国人。 The pattern is 我是 + person.',
    kind: 'phrase',
  },
];

const numberItems: WordItem[] = [
  { id: 'yi', hanzi: '一', pinyin: 'yī', meaning: 'one', note: 'Before a fourth tone, 一 is pronounced yí (一个 yí ge). Before tones 1–3, it is yì (一杯 yì bēi).', kind: 'number' },
  { id: 'er', hanzi: '二', pinyin: 'èr', meaning: 'two', note: 'Start with a rhotic “er” — like “are” with the tongue curled, no English r at the front.', kind: 'number' },
  { id: 'san', hanzi: '三', pinyin: 'sān', meaning: 'three', note: 'High, flat, and long: sān.', kind: 'number' },
  { id: 'si', hanzi: '四', pinyin: 'sì', meaning: 'four', note: 'The vowel is a buzzy i, not “ee.” In China, four is often avoided because 四 sì sounds like 死 sǐ “to die.”', kind: 'number' },
  { id: 'wu', hanzi: '五', pinyin: 'wǔ', meaning: 'five', note: 'Start low, dip lower, then rise: wǔ.', kind: 'number' },
  { id: 'liu', hanzi: '六', pinyin: 'liù', meaning: 'six', note: 'The tone mark sits on the u: liù.', kind: 'number' },
  { id: 'qi', hanzi: '七', pinyin: 'qī', meaning: 'seven', note: 'q is a soft “ch” with the lips spread — never English “k.”', kind: 'number' },
  { id: 'ba', hanzi: '八', pinyin: 'bā', meaning: 'eight', note: 'Eight is a lucky number: 八 sounds like 发 fā “to prosper.”', kind: 'number' },
  { id: 'jiu', hanzi: '九', pinyin: 'jiǔ', meaning: 'nine', note: 'Low and dipping, then rising: jiǔ.', kind: 'number' },
  { id: 'shiten', hanzi: '十', pinyin: 'shí', meaning: 'ten', note: 'sh is a curled-tongue sh, not English “s.”', kind: 'number' },
  {
    id: 'duoshaoqian',
    hanzi: '多少钱',
    pinyin: 'duō shao qián',
    meaning: 'how much (money)?',
    literal: 'how much + money',
    note: 'shao is neutral here. 钱 qián means money.',
    kind: 'phrase',
  },
  {
    id: 'kuai',
    hanzi: '块',
    pinyin: 'kuài',
    meaning: 'yuan (colloquial)',
    note: 'In mainland China, prices are usually said in 块 kuài rather than 元 yuán.',
    kind: 'word',
  },
];

const cafeItems: WordItem[] = [
  {
    id: 'yao',
    hanzi: '要',
    pinyin: 'yào',
    meaning: 'to want',
    note: '我要… wǒ yào… is the simplest way to ask for something: “I want…”',
    kind: 'word',
  },
  {
    id: 'zhege',
    hanzi: '这个',
    pinyin: 'zhè ge',
    meaning: 'this one',
    literal: 'this + general measure word',
    note: '个 ge is the most common measure word. Here it is neutral: zhè ge.',
    kind: 'word',
  },
  {
    id: 'kafei',
    hanzi: '咖啡',
    pinyin: 'kā fēi',
    meaning: 'coffee',
    note: 'Both syllables are first tone: high and flat.',
    kind: 'word',
  },
  {
    id: 'cha',
    hanzi: '茶',
    pinyin: 'chá',
    meaning: 'tea',
    note: 'The same character appears in 奶茶 nǎi chá (milk tea) and 茶杯 chá bēi (teacup).',
    kind: 'word',
  },
  {
    id: 'shui',
    hanzi: '水',
    pinyin: 'shuǐ',
    meaning: 'water',
    note: 'Low and dipping. You will see 水 on menus and on bottles.',
    kind: 'word',
  },
  {
    id: 'yibei',
    hanzi: '一杯',
    pinyin: 'yì bēi',
    meaning: 'one cup',
    literal: 'one + cup (measure word)',
    note: '杯 bēi is the measure word for cups and glasses. 一 yī becomes yì before a first tone like bēi.',
    kind: 'phrase',
  },
  {
    id: 'wo-yao-zhege',
    hanzi: '我要这个。',
    pinyin: 'wǒ yào zhè ge.',
    meaning: "I'd like this one.",
    literal: 'I want this one',
    note: 'Point and say it. 那个 nà ge means “that one.”',
    kind: 'phrase',
  },
  {
    id: 'wo-yao-yi-bei-cha',
    hanzi: '我要一杯茶。',
    pinyin: 'wǒ yào yì bēi chá.',
    meaning: "I'd like a cup of tea.",
    literal: 'I want one cup tea',
    note: 'Swap 茶 chá for 咖啡 kā fēi and you have ordered a coffee.',
    kind: 'phrase',
  },
];

const foodItems: WordItem[] = [
  {
    id: 'chi',
    hanzi: '吃',
    pinyin: 'chī',
    meaning: 'to eat',
    note: 'Curled-tongue ch and a high, flat tone: chī.',
    kind: 'word',
  },
  {
    id: 'he',
    hanzi: '喝',
    pinyin: 'hē',
    meaning: 'to drink',
    note: 'Chinese uses 喝 for drinks and 吃 for food. You 喝茶 but 吃饭.',
    kind: 'word',
  },
  {
    id: 'mifan',
    hanzi: '米饭',
    pinyin: 'mǐ fàn',
    meaning: 'cooked rice',
    literal: 'husked rice + cooked food',
    note: '米饭 is the bowl of steamed rice you eat; 米 mǐ on its own means raw rice grains.',
    kind: 'word',
  },
  {
    id: 'miantiao',
    hanzi: '面条',
    pinyin: 'miàn tiáo',
    meaning: 'noodles',
    literal: 'flour + strip',
    note: '条 tiáo is a measure word for long, thin things — including noodles.',
    kind: 'word',
  },
  {
    id: 'haochi',
    hanzi: '好吃',
    pinyin: 'hǎo chī',
    meaning: 'delicious',
    literal: 'good + eat',
    note: '好吃 is the all-purpose compliment for food.',
    kind: 'word',
  },
  {
    id: 'hen',
    hanzi: '很',
    pinyin: 'hěn',
    meaning: 'very',
    note: '很 often just links a subject to an adjective: 很好吃 is simply “delicious.”',
    kind: 'word',
  },
  {
    id: 'hen-haochi',
    hanzi: '很好吃。',
    pinyin: 'hěn hǎo chī.',
    meaning: "It's delicious.",
    literal: 'very good to eat',
    note: '很 hěn + 好 hǎo: the first syllable rises to second tone before another third tone, so it sounds like hén hǎo chī. 好 stays low.',
    kind: 'phrase',
  },
  {
    id: 'wo-he-cha',
    hanzi: '我喝茶。',
    pinyin: 'wǒ hē chá.',
    meaning: 'I drink tea.',
    literal: 'I drink tea',
    note: 'Swap 茶 for 咖啡 kā fēi: 我喝咖啡 wǒ hē kā fēi.',
    kind: 'phrase',
  },
  {
    id: 'wo-yao-mifan',
    hanzi: '我要米饭。',
    pinyin: 'wǒ yào mǐ fàn.',
    meaning: "I'd like rice.",
    literal: 'I want cooked rice',
    note: 'Use the same pattern for noodles: 我要面条 wǒ yào miàn tiáo.',
    kind: 'phrase',
  },
];

export const MISSIONS: Mission[] = [
  {
    id: 'hello',
    number: 1,
    numeral: '一',
    title: '你好',
    titlePinyin: 'nǐ hǎo',
    english: 'First hellos',
    promise: 'Greet someone, say thanks, and part politely.',
    canDo: 'You can greet someone, say thanks, and say goodbye politely.',
    items: helloItems,
    script: [
      { type: 'learn', item: 'nihao' },
      { type: 'learn', item: 'xiexie' },
      { type: 'learn', item: 'zaijian' },
      { type: 'listen', item: 'nihao' },
      { type: 'write', char: '你' },
      { type: 'learn', item: 'qing' },
      { type: 'learn', item: 'duibuqi' },
      { type: 'learn', item: 'meiguanxi' },
      { type: 'learn', item: 'bukeqi' },
      { type: 'pinyin', item: 'xiexie', options: ['xiè xie', 'xiě xie', 'xiè jiě', 'xiē xie'] },
      { type: 'write', char: '好' },
      { type: 'listen', item: 'duibuqi' },
      { type: 'pinyin', item: 'bukeqi', options: ['bú kè qi', 'bù kè qi', 'bú kě qi', 'bú kè qì'] },
      { type: 'read', item: 'zaijian' },
      { type: 'speak', item: 'nihao' },
      { type: 'speak', item: 'xiexie' },
    ],
  },
  {
    id: 'name',
    number: 2,
    numeral: '二',
    title: '我叫…',
    titlePinyin: 'wǒ jiào…',
    english: 'Names & you',
    promise: "Say your name, ask theirs, and say where you're from.",
    canDo: 'You can give your name, ask for someone else’s, and say where you are from.',
    items: nameItems,
    script: [
      { type: 'learn', item: 'wo' },
      { type: 'learn', item: 'ni' },
      { type: 'learn', item: 'jiao' },
      { type: 'learn', item: 'shenme' },
      { type: 'learn', item: 'mingzi' },
      { type: 'learn', item: 'shi' },
      { type: 'write', char: '我' },
      { type: 'listen', item: 'mingzi' },
      { type: 'learn', item: 'meiguoren' },
      { type: 'learn', item: 'zhongguoren' },
      { type: 'write', char: '叫' },
      { type: 'learn', item: 'ni-jiao-shenme-mingzi' },
      { type: 'pinyin', item: 'ni-jiao-shenme-mingzi', options: ['nǐ jiào shén me míng zi', 'nǐ jiāo shén me míng zi', 'nǐ jiào shén me míng zì', 'nǐ jiào shěn me míng zi'] },
      { type: 'learn', item: 'wo-jiao-xiaoming' },
      { type: 'learn', item: 'wo-shi-meiguoren' },
      { type: 'read', item: 'meiguoren' },
      { type: 'write', char: '名' },
      { type: 'pinyin', item: 'wo-jiao-xiaoming', options: ['wǒ jiào Xiǎo Míng', 'wǒ jiào Xiāo Míng', 'wǒ jiāo Xiǎo Míng', 'wǒ jiào Xiǎo Mǐn'] },
      { type: 'speak', item: 'ni-jiao-shenme-mingzi' },
      { type: 'speak', item: 'wo-jiao-xiaoming' },
      { type: 'listen', item: 'wo-shi-meiguoren' },
    ],
  },
  {
    id: 'numbers',
    number: 3,
    numeral: '三',
    title: '一二三',
    titlePinyin: 'yī èr sān',
    english: 'Count to ten',
    promise: 'Count from one to ten and ask what something costs.',
    canDo: 'You can count from one to ten and ask how much something costs.',
    items: numberItems,
    script: [
      { type: 'learn', item: 'yi' },
      { type: 'learn', item: 'er' },
      { type: 'learn', item: 'san' },
      { type: 'learn', item: 'si' },
      { type: 'learn', item: 'wu' },
      { type: 'learn', item: 'liu' },
      { type: 'write', char: '一' },
      { type: 'listen', item: 'san' },
      { type: 'learn', item: 'qi' },
      { type: 'learn', item: 'ba' },
      { type: 'learn', item: 'jiu' },
      { type: 'learn', item: 'shiten' },
      { type: 'write', char: '十' },
      { type: 'learn', item: 'duoshaoqian' },
      { type: 'learn', item: 'kuai' },
      { type: 'write', char: '三' },
      { type: 'pinyin', item: 'duoshaoqian', options: ['duō shao qián', 'duō shǎo qián', 'duó shao qián', 'duō shao qiǎn'] },
      { type: 'listen', item: 'duoshaoqian' },
      { type: 'pinyin', item: 'shiten', options: ['shí', 'shǐ', 'shì', 'sī'] },
      { type: 'read', item: 'kuai' },
      { type: 'speak', item: 'duoshaoqian' },
    ],
  },
  {
    id: 'cafe',
    number: 4,
    numeral: '四',
    title: '我要这个',
    titlePinyin: 'wǒ yào zhè ge',
    english: 'Order at a café',
    promise: 'Order a drink, say “this one,” and be understood.',
    canDo: 'You can order a drink, say “this one,” and ask for a cup of tea.',
    items: cafeItems,
    script: [
      { type: 'learn', item: 'yao' },
      { type: 'learn', item: 'zhege' },
      { type: 'learn', item: 'kafei' },
      { type: 'learn', item: 'cha' },
      { type: 'write', char: '要' },
      { type: 'pinyin', item: 'kafei', options: ['kā fēi', 'kǎ fēi', 'gā fēi', 'kā fěi'] },
      { type: 'listen', item: 'cha' },
      { type: 'learn', item: 'shui' },
      { type: 'learn', item: 'yibei' },
      { type: 'write', char: '茶' },
      { type: 'pinyin', item: 'yao', options: ['yào', 'yáo', 'yǎo', 'yāo'] },
      { type: 'learn', item: 'wo-yao-zhege' },
      { type: 'learn', item: 'wo-yao-yi-bei-cha' },
      { type: 'write', char: '水' },
      { type: 'read', item: 'wo-yao-zhege' },
      { type: 'pinyin', item: 'wo-yao-yi-bei-cha', options: ['wǒ yào yì bēi chá', 'wǒ yào yī bēi chá', 'wǒ yāo yì bēi chá', 'wǒ yào yì běi chá'] },
      { type: 'speak', item: 'wo-yao-zhege' },
      { type: 'speak', item: 'wo-yao-yi-bei-cha' },
    ],
  },
  {
    id: 'food',
    number: 5,
    numeral: '五',
    title: '好吃',
    titlePinyin: 'hǎo chī',
    english: 'Eat & drink',
    promise: "Talk about food, order rice or noodles, and say it's delicious.",
    canDo: 'You can order rice or noodles and say what you like to eat and drink.',
    items: foodItems,
    script: [
      { type: 'learn', item: 'chi' },
      { type: 'learn', item: 'he' },
      { type: 'learn', item: 'mifan' },
      { type: 'learn', item: 'miantiao' },
      { type: 'write', char: '吃' },
      { type: 'pinyin', item: 'mifan', options: ['mǐ fàn', 'mǐ fǎn', 'mì fàn', 'mǐ fàng'] },
      { type: 'listen', item: 'miantiao' },
      { type: 'learn', item: 'haochi' },
      { type: 'learn', item: 'hen' },
      { type: 'learn', item: 'hen-haochi' },
      { type: 'learn', item: 'wo-he-cha' },
      { type: 'learn', item: 'wo-yao-mifan' },
      { type: 'pinyin', item: 'haochi', options: ['hǎo chī', 'hào chī', 'hǎo chǐ', 'háo chī'] },
      { type: 'read', item: 'wo-he-cha' },
      { type: 'write', char: '米' },
      { type: 'pinyin', item: 'wo-he-cha', options: ['wǒ hē chá', 'wǒ hè chá', 'wǒ hē zhá', 'wǒ hē cā'] },
      { type: 'write', char: '好' },
      { type: 'listen', item: 'hen-haochi' },
      { type: 'speak', item: 'hen-haochi' },
      { type: 'speak', item: 'wo-yao-mifan' },
    ],
  },
];

export const ALL_ITEMS: WordItem[] = MISSIONS.flatMap((mission) => mission.items);

export const ITEM_BY_ID: Record<string, WordItem> = Object.fromEntries(
  ALL_ITEMS.map((item) => [item.id, item]),
);

export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(
  MISSIONS.map((mission) => [mission.id, mission]),
);

export function itemsForMission(mission: Mission): WordItem[] {
  return mission.items;
}

export function getItem(id: string): WordItem {
  const item = ITEM_BY_ID[id];
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}

export function getMission(id: string): Mission {
  const mission = MISSION_BY_ID[id];
  if (!mission) throw new Error(`Unknown mission: ${id}`);
  return mission;
}

export function estimateMinutes(mission: Mission): number {
  return Math.max(4, Math.round(mission.script.length * 0.3));
}

export function countActivities(mission: Mission) {
  const counts = { learn: 0, quiz: 0, write: 0, speak: 0 };
  for (const spec of mission.script) {
    if (spec.type === 'learn') counts.learn += 1;
    else if (spec.type === 'write') counts.write += 1;
    else if (spec.type === 'speak') counts.speak += 1;
    else counts.quiz += 1;
  }
  return counts;
}
