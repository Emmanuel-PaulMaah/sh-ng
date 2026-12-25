export type StoryLevel = 1 | 2 | 3;

export interface StorySentence {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  /** A short sound, character, or grammar note shown in the margin. */
  note?: string;
}

export interface GlossaryWord {
  hanzi: string;
  pinyin: string;
  english: string;
  /** Optional usage tip shown in the glossary. */
  note?: string;
}

export interface StoryQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Story {
  id: string;
  level: StoryLevel;
  kind: 'story' | 'dialogue';
  title: string;
  titlePinyin: string;
  titleEnglish: string;
  focus: string;
  blurb: string;
  /** A plain "can do" statement shown after reading. */
  canDo: string;
  minutes: number;
  sentences: StorySentence[];
  glossary: GlossaryWord[];
  questions: StoryQuestion[];
}

export const STORY_LEVELS: Record<StoryLevel, { label: string; name: string; description: string }> = {
  1: {
    label: 'Level 1',
    name: 'First steps',
    description: 'Very short lines built from your first words.',
  },
  2: {
    label: 'Level 2',
    name: 'Everyday',
    description: 'Short dialogues and simple daily routines.',
  },
  3: {
    label: 'Level 3',
    name: 'Longer passages',
    description: 'Connected paragraphs with a few richer words.',
  },
};

export const STORIES: Story[] = [
  {
    id: 'hello-xiaoming',
    level: 1,
    kind: 'dialogue',
    title: '你好，小明',
    titlePinyin: 'nǐ hǎo, Xiǎo Míng',
    titleEnglish: 'Hello, Xiaoming',
    focus: 'Greetings & names',
    blurb: 'A first meeting at the teahouse door. Seven short lines to warm up your voice.',
    canDo: 'You can meet someone, give your name, and say goodbye.',
    minutes: 2,
    sentences: [
      {
        id: 's1',
        hanzi: '小满：你好！我叫小满。',
        pinyin: 'Xiǎo Mǎn: nǐ hǎo! wǒ jiào Xiǎo Mǎn.',
        english: 'Xiaoman: Hello! My name is Xiaoman.',
      },
      {
        id: 's2',
        hanzi: '小满：你叫什么名字？',
        pinyin: 'Xiǎo Mǎn: nǐ jiào shén me míng zi?',
        english: 'Xiaoman: What is your name?',
        note: '叫什么名字 is the everyday way to ask someone’s name. 名字 ends with a light, neutral zi.',
      },
      {
        id: 's3',
        hanzi: '小明：我叫小明。',
        pinyin: 'Xiǎo Míng: wǒ jiào Xiǎo Míng.',
        english: 'Xiaoming: My name is Xiaoming.',
        note: '叫 jiào literally means “to be called,” so 我叫小明 is the everyday way to give your own name — no 是 needed.',
      },
      {
        id: 's4',
        hanzi: '小满：你好，小明！',
        pinyin: 'Xiǎo Mǎn: nǐ hǎo, Xiǎo Míng!',
        english: 'Xiaoman: Hello, Xiaoming!',
        note: 'Two third tones in a row: 你好 is written nǐ hǎo but usually sounds like ní hǎo.',
      },
      {
        id: 's5',
        hanzi: '小明：你好，小满！',
        pinyin: 'Xiǎo Míng: nǐ hǎo, Xiǎo Mǎn!',
        english: 'Xiaoming: Hello, Xiaoman!',
      },
      {
        id: 's6',
        hanzi: '小满：再见，小明！',
        pinyin: 'Xiǎo Mǎn: zài jiàn, Xiǎo Míng!',
        english: 'Xiaoman: Goodbye, Xiaoming!',
      },
      {
        id: 's7',
        hanzi: '小明：再见，小满！',
        pinyin: 'Xiǎo Míng: zài jiàn, Xiǎo Mǎn!',
        english: 'Xiaoming: Goodbye, Xiaoman!',
      },
    ],
    glossary: [
      { hanzi: '你好', pinyin: 'nǐ hǎo', english: 'hello' },
      { hanzi: '叫', pinyin: 'jiào', english: 'to be called' },
      { hanzi: '什么', pinyin: 'shén me', english: 'what' },
      { hanzi: '名字', pinyin: 'míng zi', english: 'name', note: '子 is neutral here: míng zi.' },
      { hanzi: '再见', pinyin: 'zài jiàn', english: 'goodbye', note: 'Literally “see you again.”' },
      { hanzi: '小满', pinyin: 'Xiǎo Mǎn', english: 'Xiaoman (name)', note: '小 xiǎo “little” often starts friendly names.' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'What does Xiaoming say his name is?',
        options: ['小明', '小满', '美国'],
        answer: 0,
        explanation: '小明 says 我叫小明 — “my name is Xiaoming.”',
      },
      {
        id: 'q2',
        prompt: 'Which question does Xiaoman ask?',
        options: ['你吃什么？', '你叫什么名字？', '你去学校吗？'],
        answer: 1,
        explanation: '你叫什么名字？ asks “what is your name?”',
      },
    ],
  },
  {
    id: 'xiaoman-day',
    level: 2,
    kind: 'story',
    title: '小满的一天',
    titlePinyin: 'Xiǎo Mǎn de yì tiān',
    titleEnglish: "Xiaoman's Day",
    focus: 'Times of day & routines',
    blurb: 'From morning tea to evening reading, follow Xiaoman through one ordinary, happy day.',
    canDo: 'You can follow a simple day from morning to evening.',
    minutes: 2,
    sentences: [
      {
        id: 's1',
        hanzi: '早上，小满喝茶，吃面包。',
        pinyin: 'Zǎo shang, Xiǎo Mǎn hē chá, chī miàn bāo.',
        english: 'In the morning, Xiaoman drinks tea and eats bread.',
        note: '早上 zǎo shang is the early morning. 面包 miàn bāo is bread — literally “flour bun.”',
      },
      {
        id: 's2',
        hanzi: '上午，她去学校。',
        pinyin: 'Shàng wǔ, tā qù xué xiào.',
        english: 'In the late morning, she goes to school.',
        note: '去 qù means “to go.” 学校 xué xiào is a school.',
      },
      {
        id: 's3',
        hanzi: '中午，她和朋友吃米饭。',
        pinyin: 'Zhōng wǔ, tā hé péng you chī mǐ fàn.',
        english: 'At noon, she eats rice with a friend.',
        note: '和 hé between two people means “and” or “with.” 朋友 ends with a neutral you.',
      },
      {
        id: 's4',
        hanzi: '下午，她回家喝水。',
        pinyin: 'Xià wǔ, tā huí jiā hē shuǐ.',
        english: 'In the afternoon, she goes home and drinks water.',
        note: '回家 huí jiā is “return home.” 喝 hē is for drinks; 吃 chī is for food.',
      },
      {
        id: 's5',
        hanzi: '晚上，她看书，写字。',
        pinyin: 'Wǎn shang, tā kàn shū, xiě zì.',
        english: 'In the evening, she reads and writes characters.',
        note: '看书 kàn shū is “read a book”; 写字 xiě zì is “write characters.”',
      },
      {
        id: 's6',
        hanzi: '她很开心。',
        pinyin: 'Tā hěn kāi xīn.',
        english: 'She is very happy.',
        note: '很 hěn links a person to a feeling: 她很开心 — “she is very happy.”',
      },
    ],
    glossary: [
      { hanzi: '早上', pinyin: 'zǎo shang', english: 'early morning' },
      { hanzi: '上午', pinyin: 'shàng wǔ', english: 'late morning' },
      { hanzi: '中午', pinyin: 'zhōng wǔ', english: 'noon' },
      { hanzi: '下午', pinyin: 'xià wǔ', english: 'afternoon' },
      { hanzi: '晚上', pinyin: 'wǎn shang', english: 'evening' },
      { hanzi: '学校', pinyin: 'xué xiào', english: 'school' },
      { hanzi: '面包', pinyin: 'miàn bāo', english: 'bread' },
      { hanzi: '回家', pinyin: 'huí jiā', english: 'to go home' },
      { hanzi: '看书', pinyin: 'kàn shū', english: 'to read' },
      { hanzi: '写字', pinyin: 'xiě zì', english: 'to write characters' },
      { hanzi: '开心', pinyin: 'kāi xīn', english: 'happy' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'What does Xiaoman eat in the morning?',
        options: ['面包', '米饭', '面条'],
        answer: 0,
        explanation: '早上，小满喝茶，吃面包 — she has tea and bread.',
      },
      {
        id: 'q2',
        prompt: 'Where does she go in the late morning (上午)?',
        options: ['茶馆', '饭店', '学校'],
        answer: 2,
        explanation: '上午，她去学校 — she goes to school.',
      },
    ],
  },
  {
    id: 'teahouse',
    level: 2,
    kind: 'dialogue',
    title: '在茶馆',
    titlePinyin: 'Zài chá guǎn',
    titleEnglish: 'At the Teahouse',
    focus: 'Ordering & paying',
    blurb: 'Xiaoming orders tea and a snack, asks the price, and pays. A complete little transaction.',
    canDo: 'You can order tea and a snack and ask the price.',
    minutes: 3,
    sentences: [
      {
        id: 's1',
        hanzi: '小满：你好，小明！你要什么？',
        pinyin: 'Xiǎo Mǎn: nǐ hǎo, Xiǎo Míng! nǐ yào shén me?',
        english: 'Xiaoman: Hello, Xiaoming! What would you like?',
      },
      {
        id: 's2',
        hanzi: '小明：我要一杯茶。',
        pinyin: 'Xiǎo Míng: wǒ yào yì bēi chá.',
        english: 'Xiaoming: I’d like a cup of tea.',
        note: '一杯 is written yī bēi but said yì bēi, with 一 changing tone before a first tone.',
      },
      {
        id: 's3',
        hanzi: '小满：好的。你要点心吗？',
        pinyin: 'Xiǎo Mǎn: hǎo de. nǐ yào diǎn xīn ma?',
        english: 'Xiaoman: Certainly. Would you like a snack?',
        note: '点心 diǎn xīn is a light snack or pastry. 吗 ma turns any statement into a yes-or-no question.',
      },
      {
        id: 's4',
        hanzi: '小明：我要这个。',
        pinyin: 'Xiǎo Míng: wǒ yào zhè ge.',
        english: 'Xiaoming: I’d like this one.',
      },
      {
        id: 's5',
        hanzi: '小满：好。一共十五块。',
        pinyin: 'Xiǎo Mǎn: hǎo. yí gòng shí wǔ kuài.',
        english: 'Xiaoman: All right. Fifteen yuan in total.',
        note: '一共 yí gòng means “altogether.” 一 changes to yí before the fourth tone gòng.',
      },
      {
        id: 's6',
        hanzi: '小明：给你钱。谢谢你！',
        pinyin: 'Xiǎo Míng: gěi nǐ qián. xiè xie nǐ!',
        english: 'Xiaoming: Here’s the money. Thank you!',
      },
      {
        id: 's7',
        hanzi: '小满：不客气。再见！',
        pinyin: 'Xiǎo Mǎn: bú kè qi. zài jiàn!',
        english: 'Xiaoman: You’re welcome. Goodbye!',
        note: '不 is written bù, but before the fourth tone kè it is said bú.',
      },
      {
        id: 's8',
        hanzi: '小明：再见！',
        pinyin: 'Xiǎo Míng: zài jiàn!',
        english: 'Xiaoming: Goodbye!',
      },
    ],
    glossary: [
      { hanzi: '茶馆', pinyin: 'chá guǎn', english: 'teahouse' },
      { hanzi: '点心', pinyin: 'diǎn xīn', english: 'snack, pastry' },
      { hanzi: '好的', pinyin: 'hǎo de', english: 'all right, okay' },
      { hanzi: '一共', pinyin: 'yí gòng', english: 'in total', note: '一 is said yí here.' },
      { hanzi: '十五', pinyin: 'shí wǔ', english: 'fifteen' },
      { hanzi: '块', pinyin: 'kuài', english: 'yuan (colloquial)' },
      { hanzi: '给', pinyin: 'gěi', english: 'to give' },
      { hanzi: '钱', pinyin: 'qián', english: 'money' },
      { hanzi: '不客气', pinyin: 'bú kè qi', english: 'you’re welcome' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'What does Xiaoming order with his tea?',
        options: ['点心', '米饭', '面条'],
        answer: 0,
        explanation: 'He points and says 我要这个 — he wants “this one,” a snack.',
      },
      {
        id: 'q2',
        prompt: 'How much is everything altogether?',
        options: ['五块', '十块', '十五块'],
        answer: 2,
        explanation: '一共十五块 — fifteen yuan in total.',
      },
    ],
  },
  {
    id: 'restaurant',
    level: 2,
    kind: 'dialogue',
    title: '在饭店',
    titlePinyin: 'Zài fàn diàn',
    titleEnglish: 'At the Restaurant',
    focus: 'Food, drink & thanks',
    blurb: 'Rice or noodles? Tea or water? A seven-line meal with the words you already know.',
    canDo: 'You can choose a meal and a drink and say what you want.',
    minutes: 2,
    sentences: [
      {
        id: 's1',
        hanzi: '小满：小明，你吃什么？',
        pinyin: 'Xiǎo Mǎn: Xiǎo Míng, nǐ chī shén me?',
        english: 'Xiaoman: Xiaoming, what will you have to eat?',
      },
      {
        id: 's2',
        hanzi: '小明：我要米饭。你吃什么？',
        pinyin: 'Xiǎo Míng: wǒ yào mǐ fàn. nǐ chī shén me?',
        english: 'Xiaoming: I’d like rice. What will you have?',
      },
      {
        id: 's3',
        hanzi: '小满：我要面条。你喝茶吗？',
        pinyin: 'Xiǎo Mǎn: wǒ yào miàn tiáo. nǐ hē chá ma?',
        english: 'Xiaoman: I’ll have noodles. Do you drink tea?',
        note: '条 tiáo is a measure word for long, thin things — like noodles.',
      },
      {
        id: 's4',
        hanzi: '小明：我喝茶。',
        pinyin: 'Xiǎo Míng: wǒ hē chá.',
        english: 'Xiaoming: I drink tea.',
      },
      {
        id: 's5',
        hanzi: '小满：好。米饭和面条很好吃！',
        pinyin: 'Xiǎo Mǎn: hǎo. mǐ fàn hé miàn tiáo hěn hǎo chī!',
        english: 'Xiaoman: Good. The rice and noodles are delicious!',
      },
      {
        id: 's6',
        hanzi: '小明：谢谢你，小满！',
        pinyin: 'Xiǎo Míng: xiè xie nǐ, Xiǎo Mǎn!',
        english: 'Xiaoming: Thank you, Xiaoman!',
      },
      {
        id: 's7',
        hanzi: '小满：不客气。慢慢吃。',
        pinyin: 'Xiǎo Mǎn: bú kè qi. màn man chī.',
        english: 'Xiaoman: You’re welcome. Enjoy your meal.',
        note: '慢慢吃 màn man chī literally says “eat slowly” — a warm way to say “enjoy your meal.”',
      },
    ],
    glossary: [
      { hanzi: '饭店', pinyin: 'fàn diàn', english: 'restaurant' },
      { hanzi: '和', pinyin: 'hé', english: 'and, with' },
      { hanzi: '面条', pinyin: 'miàn tiáo', english: 'noodles' },
      { hanzi: '好吃', pinyin: 'hǎo chī', english: 'delicious' },
      { hanzi: '慢慢吃', pinyin: 'màn man chī', english: 'enjoy your meal', note: 'Literally “eat slowly.”' },
      { hanzi: '不客气', pinyin: 'bú kè qi', english: 'you’re welcome' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'Who orders noodles?',
        options: ['小明', '小满', '老师'],
        answer: 1,
        explanation: '小满 says 我要面条 — “I’d like noodles.”',
      },
      {
        id: 'q2',
        prompt: 'What does Xiaoming drink?',
        options: ['水', '茶', '咖啡'],
        answer: 1,
        explanation: '小明 says 我喝茶 — “I drink tea.”',
      },
    ],
  },
  {
    id: 'my-family',
    level: 3,
    kind: 'story',
    title: '我的家',
    titlePinyin: 'Wǒ de jiā',
    titleEnglish: 'My Family',
    focus: 'Family & weekends',
    blurb: 'Four people, two jobs, one shared pot of tea. A gentle passage about home.',
    canDo: 'You can talk about the people in a family and what they do.',
    minutes: 3,
    sentences: [
      {
        id: 's1',
        hanzi: '我家有四个人：爸爸、妈妈、哥哥和我。',
        pinyin: 'Wǒ jiā yǒu sì ge rén: bà ba, mā ma, gē ge hé wǒ.',
        english: 'There are four people in my family: Dad, Mom, my older brother, and me.',
        note: '有 yǒu means “to have” or “there is.” 个 ge is the general measure word: 四个人, four people.',
      },
      {
        id: 's2',
        hanzi: '爸爸是医生，妈妈是老师。',
        pinyin: 'Bà ba shì yī shēng, mā ma shì lǎo shī.',
        english: 'Dad is a doctor; Mom is a teacher.',
        note: '是 shì links two nouns: “Dad is doctor.” Chinese does not need the word “a.”',
      },
      {
        id: 's3',
        hanzi: '哥哥爱看书，我爱写字。',
        pinyin: 'Gē ge ài kàn shū, wǒ ài xiě zì.',
        english: 'My older brother loves to read; I love to write.',
        note: '爱 ài is “to love.” 哥哥 gē ge is an older brother; 弟弟 dì di is a younger one.',
      },
      {
        id: 's4',
        hanzi: '我们一起喝茶，吃饭。',
        pinyin: 'Wǒ men yì qǐ hē chá, chī fàn.',
        english: 'We drink tea and eat together.',
        note: '一起 yì qǐ means “together.” 我们 wǒ men is “we.”',
      },
      {
        id: 's5',
        hanzi: '周末，我们去公园。',
        pinyin: 'Zhōu mò, wǒ men qù gōng yuán.',
        english: 'On weekends, we go to the park.',
        note: '周末 zhōu mò is “weekend.” 公园 gōng yuán is a public park.',
      },
      {
        id: 's6',
        hanzi: '我爱我的家。',
        pinyin: 'Wǒ ài wǒ de jiā.',
        english: 'I love my family.',
        note: '的 de turns “I” into “my”: 我的家 wǒ de jiā, “my family.”',
      },
    ],
    glossary: [
      { hanzi: '家', pinyin: 'jiā', english: 'home, family' },
      { hanzi: '有', pinyin: 'yǒu', english: 'to have, there is' },
      { hanzi: '爸爸', pinyin: 'bà ba', english: 'dad' },
      { hanzi: '妈妈', pinyin: 'mā ma', english: 'mom' },
      { hanzi: '哥哥', pinyin: 'gē ge', english: 'older brother' },
      { hanzi: '医生', pinyin: 'yī shēng', english: 'doctor' },
      { hanzi: '老师', pinyin: 'lǎo shī', english: 'teacher' },
      { hanzi: '爱', pinyin: 'ài', english: 'to love' },
      { hanzi: '一起', pinyin: 'yì qǐ', english: 'together' },
      { hanzi: '周末', pinyin: 'zhōu mò', english: 'weekend' },
      { hanzi: '公园', pinyin: 'gōng yuán', english: 'park' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'How many people are in the family?',
        options: ['三个', '四个', '五个'],
        answer: 1,
        explanation: '我家有四个人 — Dad, Mom, older brother, and me.',
      },
      {
        id: 'q2',
        prompt: 'What is Mom’s job?',
        options: ['医生', '老师', '学生'],
        answer: 1,
        explanation: '妈妈是老师 — Mom is a teacher.',
      },
    ],
  },
  {
    id: 'new-friend',
    level: 3,
    kind: 'story',
    title: '新朋友',
    titlePinyin: 'Xīn péng you',
    titleEnglish: 'A New Friend',
    focus: 'Language, place & friendship',
    blurb: 'Xiaoming arrives in Beijing, meets a teacher, and discovers that Chinese is not so hard after all.',
    canDo: 'You can say where someone goes, where they study, and how they feel.',
    minutes: 3,
    sentences: [
      {
        id: 's1',
        hanzi: '小明从美国来中国。',
        pinyin: 'Xiǎo Míng cóng Měi guó lái Zhōng guó.',
        english: 'Xiaoming comes to China from the United States.',
        note: '从 cóng means “from.” Put the place after 从 and before the verb: 从美国来, “come from America.”',
      },
      {
        id: 's2',
        hanzi: '他在北京学中文。',
        pinyin: 'Tā zài Běi jīng xué Zhōng wén.',
        english: 'He studies Chinese in Beijing.',
        note: '在 zài before a place means “in” or “at”: 在北京, “in Beijing.”',
      },
      {
        id: 's3',
        hanzi: '他的中文老师叫小满。',
        pinyin: 'Tā de Zhōng wén lǎo shī jiào Xiǎo Mǎn.',
        english: 'His Chinese teacher is named Xiaoman.',
      },
      {
        id: 's4',
        hanzi: '小满和他一起去茶馆。',
        pinyin: 'Xiǎo Mǎn hé tā yì qǐ qù chá guǎn.',
        english: 'Xiaoman goes with him to the teahouse.',
      },
      {
        id: 's5',
        hanzi: '他学会说“你好”“谢谢”和“多少钱”。',
        pinyin: 'Tā xué huì shuō “nǐ hǎo” “xiè xie” hé “duō shao qián”.',
        english: 'He learns to say “hello,” “thank you,” and “how much?”',
        note: '学会 xué huì means “learn how to” — literally “learn” + “can.”',
      },
      {
        id: 's6',
        hanzi: '小明说：“中文不难，也很有意思。”',
        pinyin: 'Xiǎo Míng shuō: “Zhōng wén bù nán, yě hěn yǒu yì si.”',
        english: 'Xiaoming says, “Chinese is not hard, and it is interesting too.”',
        note: '难 nán is “difficult”; 不难 bù nán is “not difficult.” 有意思 yǒu yì si is “interesting.”',
      },
      {
        id: 's7',
        hanzi: '现在，小满和小明是好朋友。',
        pinyin: 'Xiàn zài, Xiǎo Mǎn hé Xiǎo Míng shì hǎo péng you.',
        english: 'Now Xiaoman and Xiaoming are good friends.',
        note: '好朋友 hǎo péng you is a good friend. 朋友 ends with a light, neutral you.',
      },
      {
        id: 's8',
        hanzi: '他们每天说中文。',
        pinyin: 'Tā men měi tiān shuō Zhōng wén.',
        english: 'They speak Chinese every day.',
        note: '每天 měi tiān means “every day.” 说 shuō is “to speak” or “to say.”',
      },
    ],
    glossary: [
      { hanzi: '从', pinyin: 'cóng', english: 'from' },
      { hanzi: '北京', pinyin: 'Běi jīng', english: 'Beijing' },
      { hanzi: '中文', pinyin: 'Zhōng wén', english: 'the Chinese language' },
      { hanzi: '学会', pinyin: 'xué huì', english: 'to learn (how to)' },
      { hanzi: '说', pinyin: 'shuō', english: 'to say, to speak' },
      { hanzi: '难', pinyin: 'nán', english: 'difficult' },
      { hanzi: '有意思', pinyin: 'yǒu yì si', english: 'interesting' },
      { hanzi: '每天', pinyin: 'měi tiān', english: 'every day' },
      { hanzi: '好朋友', pinyin: 'hǎo péng you', english: 'good friend' },
    ],
    questions: [
      {
        id: 'q1',
        prompt: 'Where is Xiaoming studying Chinese?',
        options: ['北京', '美国', '公园'],
        answer: 0,
        explanation: '他在北京学中文 — he studies Chinese in Beijing.',
      },
      {
        id: 'q2',
        prompt: 'What does Xiaoming think of Chinese?',
        options: ['很难，没有意思', '不难，也很有意思', '他不学中文'],
        answer: 1,
        explanation: '中文不难，也很有意思 — it is not hard, and it is interesting too.',
      },
    ],
  },
];

export const STORY_BY_ID: Record<string, Story> = Object.fromEntries(STORIES.map((story) => [story.id, story]));

export function getStory(id: string): Story | null {
  return STORY_BY_ID[id] ?? null;
}

export function storiesForLevel(level: StoryLevel): Story[] {
  return STORIES.filter((story) => story.level === level);
}

export const STORY_WORDS = STORIES.reduce((sum, story) => sum + story.sentences.reduce((s, sentence) => s + (sentence.hanzi.match(/\p{Script=Han}/gu)?.length ?? 0), 0), 0);
