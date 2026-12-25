export interface CallWord {
  hanzi: string;
  pinyin: string;
  english: string;
}

export interface CallTurn {
  id: string;
  /** What Xiaoman says. */
  tutor: CallWord;
  /** English instruction telling the learner what to do. */
  cue: string;
  /** Acceptable spoken replies. The first one is the model line. */
  answers: CallWord[];
  /** Words the learner can tap for audio and a definition before answering. */
  words: CallWord[];
}

export interface CallScenario {
  id: string;
  /** Chinese numeral shown in the lobby seal. */
  numeral: string;
  title: string;
  titlePinyin: string;
  titleEnglish: string;
  level: 'First words' | 'Everyday' | 'Stretch';
  focus: string;
  blurb: string;
  goal: string;
  roles: string;
  minutes: number;
  turns: CallTurn[];
}

export const CALLS: CallScenario[] = [
  {
    id: 'hello',
    numeral: '一',
    title: '你好',
    titlePinyin: 'nǐ hǎo',
    titleEnglish: 'A first hello',
    level: 'First words',
    focus: 'Greetings & names',
    blurb: 'Meet Xiaoman, give your name, and part politely. Every line comes from your first two missions.',
    goal: 'Greet Xiaoman, tell her your name, thank her for tea, and say goodbye.',
    roles: 'You play 小明. Xiaoman is your host.',
    minutes: 2,
    turns: [
      {
        id: 'hello-1',
        tutor: {
          hanzi: '你好！我叫小满。你叫什么名字？',
          pinyin: 'nǐ hǎo! wǒ jiào Xiǎo Mǎn. nǐ jiào shén me míng zi?',
          english: 'Hello! I’m Xiaoman. What’s your name?',
        },
        cue: 'Say hello and tell her your name is Xiaoming.',
        answers: [
          { hanzi: '你好！我叫小明。', pinyin: 'nǐ hǎo! wǒ jiào Xiǎo Míng.', english: 'Hello! My name is Xiaoming.' },
          { hanzi: '你好，我叫小明。', pinyin: 'nǐ hǎo, wǒ jiào Xiǎo Míng.', english: 'Hello, my name is Xiaoming.' },
          { hanzi: '我叫小明。', pinyin: 'wǒ jiào Xiǎo Míng.', english: 'My name is Xiaoming.' },
        ],
        words: [
          { hanzi: '你好', pinyin: 'nǐ hǎo', english: 'hello' },
          { hanzi: '我', pinyin: 'wǒ', english: 'I' },
          { hanzi: '叫', pinyin: 'jiào', english: 'to be called' },
          { hanzi: '小明', pinyin: 'Xiǎo Míng', english: 'Xiaoming' },
        ],
      },
      {
        id: 'hello-2',
        tutor: { hanzi: '请喝茶。', pinyin: 'qǐng hē chá.', english: 'Please have some tea.' },
        cue: 'Thank her.',
        answers: [
          { hanzi: '谢谢你，小满。', pinyin: 'xiè xie nǐ, Xiǎo Mǎn.', english: 'Thank you, Xiaoman.' },
          { hanzi: '谢谢你。', pinyin: 'xiè xie nǐ.', english: 'Thank you.' },
          { hanzi: '谢谢！', pinyin: 'xiè xie!', english: 'Thanks!' },
        ],
        words: [
          { hanzi: '谢谢', pinyin: 'xiè xie', english: 'thank you' },
          { hanzi: '你', pinyin: 'nǐ', english: 'you' },
          { hanzi: '请', pinyin: 'qǐng', english: 'please, go ahead' },
        ],
      },
      {
        id: 'hello-3',
        tutor: { hanzi: '对不起，我要走了。', pinyin: 'duì bu qǐ, wǒ yào zǒu le.', english: 'I’m sorry, I have to go now.' },
        cue: 'Tell her it’s okay, and say goodbye.',
        answers: [
          { hanzi: '没关系。再见！', pinyin: 'méi guān xi. zài jiàn!', english: 'It’s okay. Goodbye!' },
          { hanzi: '没关系，再见！', pinyin: 'méi guān xi, zài jiàn!', english: 'It’s okay, goodbye!' },
        ],
        words: [
          { hanzi: '没关系', pinyin: 'méi guān xi', english: 'it’s okay' },
          { hanzi: '再见', pinyin: 'zài jiàn', english: 'goodbye' },
          { hanzi: '对不起', pinyin: 'duì bu qǐ', english: 'sorry' },
        ],
      },
      {
        id: 'hello-4',
        tutor: { hanzi: '再见！明天见。', pinyin: 'zài jiàn! míng tiān jiàn.', english: 'Goodbye! See you tomorrow.' },
        cue: 'Say goodbye and “see you tomorrow.”',
        answers: [
          { hanzi: '明天见！', pinyin: 'míng tiān jiàn!', english: 'See you tomorrow!' },
          { hanzi: '再见！明天见！', pinyin: 'zài jiàn! míng tiān jiàn!', english: 'Goodbye! See you tomorrow!' },
          { hanzi: '再见！', pinyin: 'zài jiàn!', english: 'Goodbye!' },
        ],
        words: [
          { hanzi: '明天见', pinyin: 'míng tiān jiàn', english: 'see you tomorrow' },
          { hanzi: '明天', pinyin: 'míng tiān', english: 'tomorrow' },
          { hanzi: '再见', pinyin: 'zài jiàn', english: 'goodbye' },
        ],
      },
    ],
  },
  {
    id: 'teahouse',
    numeral: '二',
    title: '在茶馆',
    titlePinyin: 'zài chá guǎn',
    titleEnglish: 'At the teahouse',
    level: 'Everyday',
    focus: 'Ordering & paying',
    blurb: 'Order tea and a snack, ask the price, and settle up. A whole teahouse visit in four replies.',
    goal: 'Order a cup of tea and a snack, ask the total, and thank Xiaoman as you leave.',
    roles: 'You are the customer. Xiaoman runs the teahouse.',
    minutes: 3,
    turns: [
      {
        id: 'teahouse-1',
        tutor: { hanzi: '你好！你要什么？', pinyin: 'nǐ hǎo! nǐ yào shén me?', english: 'Hello! What would you like?' },
        cue: 'Order a cup of tea.',
        answers: [
          { hanzi: '我要一杯茶。', pinyin: 'wǒ yào yì bēi chá.', english: 'I’d like a cup of tea.' },
          { hanzi: '我要茶。', pinyin: 'wǒ yào chá.', english: 'I’d like tea.' },
        ],
        words: [
          { hanzi: '我要', pinyin: 'wǒ yào', english: 'I want' },
          { hanzi: '一杯', pinyin: 'yì bēi', english: 'one cup' },
          { hanzi: '茶', pinyin: 'chá', english: 'tea' },
        ],
      },
      {
        id: 'teahouse-2',
        tutor: { hanzi: '好的。你要点心吗？', pinyin: 'hǎo de. nǐ yào diǎn xīn ma?', english: 'All right. Would you like a snack?' },
        cue: 'Point to a snack: say you’d like this one.',
        answers: [{ hanzi: '我要这个。', pinyin: 'wǒ yào zhè ge.', english: 'I’d like this one.' }],
        words: [
          { hanzi: '这个', pinyin: 'zhè ge', english: 'this one' },
          { hanzi: '点心', pinyin: 'diǎn xīn', english: 'snack, pastry' },
          { hanzi: '吗', pinyin: 'ma', english: 'question particle' },
        ],
      },
      {
        id: 'teahouse-3',
        tutor: { hanzi: '好，一杯茶，一个点心。', pinyin: 'hǎo, yì bēi chá, yí ge diǎn xīn.', english: 'Good — one tea and one snack.' },
        cue: 'Ask how much it costs altogether.',
        answers: [
          { hanzi: '一共多少钱？', pinyin: 'yí gòng duō shao qián?', english: 'How much is it altogether?' },
          { hanzi: '多少钱？', pinyin: 'duō shao qián?', english: 'How much is it?' },
        ],
        words: [
          { hanzi: '一共', pinyin: 'yí gòng', english: 'in total' },
          { hanzi: '多少钱', pinyin: 'duō shao qián', english: 'how much (money)' },
        ],
      },
      {
        id: 'teahouse-4',
        tutor: { hanzi: '一共十五块。谢谢你！', pinyin: 'yí gòng shí wǔ kuài. xiè xie nǐ!', english: 'Fifteen yuan altogether. Thank you!' },
        cue: 'Thank her and say goodbye.',
        answers: [
          { hanzi: '谢谢你，再见！', pinyin: 'xiè xie nǐ, zài jiàn!', english: 'Thank you, goodbye!' },
          { hanzi: '谢谢，再见！', pinyin: 'xiè xie, zài jiàn!', english: 'Thanks, goodbye!' },
        ],
        words: [
          { hanzi: '谢谢', pinyin: 'xiè xie', english: 'thank you' },
          { hanzi: '再见', pinyin: 'zài jiàn', english: 'goodbye' },
          { hanzi: '十五', pinyin: 'shí wǔ', english: 'fifteen' },
          { hanzi: '块', pinyin: 'kuài', english: 'yuan (colloquial)' },
        ],
      },
    ],
  },
  {
    id: 'restaurant',
    numeral: '三',
    title: '在饭店',
    titlePinyin: 'zài fàn diàn',
    titleEnglish: 'At the restaurant',
    level: 'Everyday',
    focus: 'Food, drink & thanks',
    blurb: 'Rice, noodles, and tea. Order a full meal and tell Xiaoman it’s delicious.',
    goal: 'Order rice and noodles, choose tea, and compliment the food.',
    roles: 'You are the customer. Xiaoman takes your order.',
    minutes: 3,
    turns: [
      {
        id: 'restaurant-1',
        tutor: { hanzi: '你好！你吃什么？', pinyin: 'nǐ hǎo! nǐ chī shén me?', english: 'Hello! What would you like to eat?' },
        cue: 'Order rice.',
        answers: [
          { hanzi: '我要米饭。', pinyin: 'wǒ yào mǐ fàn.', english: 'I’d like rice.' },
          { hanzi: '我吃米饭。', pinyin: 'wǒ chī mǐ fàn.', english: 'I’ll have rice.' },
        ],
        words: [
          { hanzi: '米饭', pinyin: 'mǐ fàn', english: 'cooked rice' },
          { hanzi: '吃', pinyin: 'chī', english: 'to eat' },
          { hanzi: '要', pinyin: 'yào', english: 'to want' },
        ],
      },
      {
        id: 'restaurant-2',
        tutor: { hanzi: '好。你还要什么？', pinyin: 'hǎo. nǐ hái yào shén me?', english: 'Good. What else would you like?' },
        cue: 'Order noodles too.',
        answers: [
          { hanzi: '我要面条。', pinyin: 'wǒ yào miàn tiáo.', english: 'I’d like noodles.' },
          { hanzi: '还要面条。', pinyin: 'hái yào miàn tiáo.', english: 'I’d also like noodles.' },
        ],
        words: [
          { hanzi: '还', pinyin: 'hái', english: 'also, still' },
          { hanzi: '面条', pinyin: 'miàn tiáo', english: 'noodles' },
        ],
      },
      {
        id: 'restaurant-3',
        tutor: { hanzi: '好。你喝什么？', pinyin: 'hǎo. nǐ hē shén me?', english: 'Good. What would you like to drink?' },
        cue: 'Say you drink tea.',
        answers: [
          { hanzi: '我喝茶。', pinyin: 'wǒ hē chá.', english: 'I drink tea.' },
          { hanzi: '我要喝茶。', pinyin: 'wǒ yào hē chá.', english: 'I’d like to drink tea.' },
          { hanzi: '我要一杯茶。', pinyin: 'wǒ yào yì bēi chá.', english: 'I’d like a cup of tea.' },
        ],
        words: [
          { hanzi: '喝', pinyin: 'hē', english: 'to drink' },
          { hanzi: '茶', pinyin: 'chá', english: 'tea' },
          { hanzi: '什么', pinyin: 'shén me', english: 'what' },
        ],
      },
      {
        id: 'restaurant-4',
        tutor: { hanzi: '米饭和面条来了。请吃！', pinyin: 'mǐ fàn hé miàn tiáo lái le. qǐng chī!', english: 'Here are the rice and noodles. Please eat!' },
        cue: 'Say it’s delicious and thank her.',
        answers: [
          { hanzi: '很好吃，谢谢你！', pinyin: 'hěn hǎo chī, xiè xie nǐ!', english: 'It’s delicious, thank you!' },
          { hanzi: '很好吃，谢谢！', pinyin: 'hěn hǎo chī, xiè xie!', english: 'It’s delicious, thanks!' },
        ],
        words: [
          { hanzi: '很好吃', pinyin: 'hěn hǎo chī', english: 'delicious' },
          { hanzi: '谢谢', pinyin: 'xiè xie', english: 'thank you' },
          { hanzi: '和', pinyin: 'hé', english: 'and' },
          { hanzi: '来了', pinyin: 'lái le', english: 'here they are' },
        ],
      },
    ],
  },
  {
    id: 'new-friend',
    numeral: '四',
    title: '新朋友',
    titlePinyin: 'xīn péng you',
    titleEnglish: 'A new friend',
    level: 'Stretch',
    focus: 'Introductions & goodwill',
    blurb: 'A slightly longer call: say where you’re from, exchange names, and make a friend.',
    goal: 'Say you’re American, give your name, thank her for tea, and say you’re glad to meet her.',
    roles: 'You play 小明, a new learner in China. Xiaoman is your teacher.',
    minutes: 3,
    turns: [
      {
        id: 'new-friend-1',
        tutor: { hanzi: '你好！我叫小满。你是哪国人？', pinyin: 'nǐ hǎo! wǒ jiào Xiǎo Mǎn. nǐ shì nǎ guó rén?', english: 'Hello! I’m Xiaoman. Which country are you from?' },
        cue: 'Say you’re American.',
        answers: [{ hanzi: '我是美国人。', pinyin: 'wǒ shì Měi guó rén.', english: 'I’m American.' }],
        words: [
          { hanzi: '哪国人', pinyin: 'nǎ guó rén', english: 'which country (person)' },
          { hanzi: '美国人', pinyin: 'Měi guó rén', english: 'American (person)' },
          { hanzi: '是', pinyin: 'shì', english: 'to be' },
        ],
      },
      {
        id: 'new-friend-2',
        tutor: { hanzi: '我是中国人。你叫什么名字？', pinyin: 'wǒ shì Zhōng guó rén. nǐ jiào shén me míng zi?', english: 'I’m Chinese. What’s your name?' },
        cue: 'Tell her your name is Xiaoming.',
        answers: [{ hanzi: '我叫小明。', pinyin: 'wǒ jiào Xiǎo Míng.', english: 'My name is Xiaoming.' }],
        words: [
          { hanzi: '叫', pinyin: 'jiào', english: 'to be called' },
          { hanzi: '名字', pinyin: 'míng zi', english: 'name' },
          { hanzi: '中国人', pinyin: 'Zhōng guó rén', english: 'Chinese (person)' },
        ],
      },
      {
        id: 'new-friend-3',
        tutor: { hanzi: '小明，你好！请喝茶。', pinyin: 'Xiǎo Míng, nǐ hǎo! qǐng hē chá.', english: 'Xiaoming, hello! Please have some tea.' },
        cue: 'Thank her.',
        answers: [
          { hanzi: '谢谢你，小满。', pinyin: 'xiè xie nǐ, Xiǎo Mǎn.', english: 'Thank you, Xiaoman.' },
          { hanzi: '谢谢你。', pinyin: 'xiè xie nǐ.', english: 'Thank you.' },
          { hanzi: '谢谢！', pinyin: 'xiè xie!', english: 'Thanks!' },
        ],
        words: [
          { hanzi: '谢谢', pinyin: 'xiè xie', english: 'thank you' },
          { hanzi: '请', pinyin: 'qǐng', english: 'please, go ahead' },
          { hanzi: '喝茶', pinyin: 'hē chá', english: 'drink tea' },
        ],
      },
      {
        id: 'new-friend-4',
        tutor: { hanzi: '不客气。很高兴认识你！', pinyin: 'bú kè qi. hěn gāo xìng rèn shi nǐ!', english: 'You’re welcome. Nice to meet you!' },
        cue: 'Say you’re glad to meet her too.',
        answers: [{ hanzi: '我也很高兴认识你！', pinyin: 'wǒ yě hěn gāo xìng rèn shi nǐ!', english: 'I’m glad to meet you too!' }],
        words: [
          { hanzi: '也', pinyin: 'yě', english: 'also, too' },
          { hanzi: '高兴', pinyin: 'gāo xìng', english: 'glad, happy' },
          { hanzi: '认识', pinyin: 'rèn shi', english: 'to know, to meet' },
        ],
      },
    ],
  },
];

export const CALL_BY_ID: Record<string, CallScenario> = Object.fromEntries(CALLS.map((call) => [call.id, call]));

export function getCall(id: string): CallScenario | null {
  return CALL_BY_ID[id] ?? null;
}
