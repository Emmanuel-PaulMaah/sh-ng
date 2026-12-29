export interface GrammarExample {
  hanzi: string;
  pinyin: string;
  english: string;
  note?: string;
}

export type GrammarBlock =
  | { type: 'text'; body: string }
  | { type: 'pattern'; formula: string; meaning: string; examples: GrammarExample[] }
  | { type: 'table'; caption?: string; headers: string[]; rows: string[][] }
  | { type: 'trap'; wrong: string; right: string; why: string }
  | { type: 'note'; body: string };

export interface GrammarQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface GrammarPractice {
  prompt: string;
  /** Word chips in the correct order. The learner taps them into a sentence. */
  tokens: string[];
  answer: string;
  english: string;
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  number: number;
  numeral: string;
  title: string;
  titlePinyin: string;
  english: string;
  promise: string;
  blurb: string;
  minutes: number;
  /** Groups lessons by what the learner can do after them. */
  canDoGroup: string;
  canDo: string;
  relatedMissions: string[];
  tryIt: { label: string; to: string };
  blocks: GrammarBlock[];
  practice: GrammarPractice;
  quiz: GrammarQuestion[];
}

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  {
    id: 'word-order',
    number: 1,
    numeral: '一',
    title: '我喝茶',
    titlePinyin: 'wǒ hē chá',
    english: 'How a sentence is built',
    promise: 'Put who, what they do, and what they do it to in the right order.',
    blurb:
      'Mandarin sentences are built like a line of boxes. Learn the usual order, and you can swap the words inside the boxes.',
    minutes: 4,
    canDoGroup: 'Say what happens',
    canDo: 'Tell someone what you drink, eat, or want.',
    relatedMissions: ['food', 'cafe'],
    tryIt: { label: 'Use it in Call 小满: 在茶馆', to: '/call/teahouse' },
    blocks: [
      {
        type: 'text',
        body:
          'Chinese sentences are built like a line of boxes. Most of the time the order is: who does something, then the action, then the thing it happens to. Once you know the boxes, you can swap the words inside them.',
      },
      {
        type: 'pattern',
        formula: 'Subject + Verb + Object',
        meaning: 'Who + does what + to what',
        examples: [
          {
            hanzi: '我喝茶。',
            pinyin: 'wǒ hē chá.',
            english: 'I drink tea.',
            note: '我 (I) + 喝 (drink) + 茶 (tea).',
          },
          {
            hanzi: '我吃米饭。',
            pinyin: 'wǒ chī mǐ fàn.',
            english: 'I eat rice.',
          },
          {
            hanzi: '我要一杯茶。',
            pinyin: 'wǒ yào yì bēi chá.',
            english: "I'd like a cup of tea.",
            note: 'Literally: I want one cup tea.',
          },
        ],
      },
      {
        type: 'text',
        body:
          'Time words like 早上 zǎo shang (morning) or 每天 měi tiān (every day) usually go at the front of the sentence, or right after the subject. They do not go at the end like in English.',
      },
      {
        type: 'pattern',
        formula: 'Time + Subject + Verb + Object',
        meaning: 'When + who + does what + to what',
        examples: [
          {
            hanzi: '早上，小满喝茶。',
            pinyin: 'Zǎo shang, Xiǎo Mǎn hē chá.',
            english: 'In the morning, Xiaoman drinks tea.',
            note: 'The time word 早上 opens the sentence.',
          },
          {
            hanzi: '每天，他们说中文。',
            pinyin: 'Měi tiān, tā men shuō Zhōng wén.',
            english: 'Every day, they speak Chinese.',
            note: '每天 can also sit right after the subject: 他们每天说中文。',
          },
        ],
      },
      {
        type: 'table',
        caption: 'Useful pronouns. 他 and 她 are both said tā; in writing, 他 is male and 她 is female.',
        headers: ['Chinese', 'Pinyin', 'English'],
        rows: [
          ['我', 'wǒ', 'I / me'],
          ['你', 'nǐ', 'you'],
          ['他', 'tā', 'he / him'],
          ['她', 'tā', 'she / her'],
          ['我们', 'wǒ men', 'we / us'],
          ['你们', 'nǐ men', 'you (plural)'],
          ['他们', 'tā men', 'they / them'],
        ],
      },
      {
        type: 'trap',
        wrong: '我茶喝。',
        right: '我喝茶。',
        why: 'The verb sits between the doer and the thing. Do not move it to the end.',
      },
      {
        type: 'note',
        body: 'Chinese verbs do not change for I, you, he, or they. 喝 is always 喝 — no -s, and no am, is, or are.',
      },
    ],
    practice: {
      prompt: 'Build: “I drink tea.”',
      tokens: ['我', '喝', '茶', '。'],
      answer: '我喝茶。',
      english: 'I drink tea.',
      explanation: 'Who + action + thing: 我 + 喝 + 茶.',
    },
    quiz: [
      {
        id: 'word-order-1',
        prompt: 'Which sentence is in the right order?',
        options: ['我喝茶。', '我茶喝。', '喝茶我。', '茶我喝。'],
        answer: 0,
        explanation: 'Subject + verb + object: 我 + 喝 + 茶.',
      },
      {
        id: 'word-order-2',
        prompt: 'Where does 早上 (morning) fit best in “Xiaoman drinks tea”?',
        options: ['早上，小满喝茶。', '小满喝茶早上。', '茶小满喝早上。', '喝小满早上茶。'],
        answer: 0,
        explanation: 'Time words go at the front, or right after the subject — not at the end.',
      },
    ],
  },
  {
    id: 'shi',
    number: 2,
    numeral: '二',
    title: '我是…',
    titlePinyin: 'wǒ shì…',
    english: '是 and identity',
    promise: 'Use 是 to link two nouns: who someone is, what they are, and what they are not.',
    blurb: '是 is the closest word Chinese has to “to be”. It works like an equals sign between two nouns.',
    minutes: 4,
    canDoGroup: 'Say what happens',
    canDo: 'Say who you are and who someone else is.',
    relatedMissions: ['name'],
    tryIt: { label: 'Use it in Call 小满: 新朋友', to: '/call/new-friend' },
    blocks: [
      {
        type: 'text',
        body:
          '是 shì is the closest word Chinese has to “to be”. It works like an equals sign between two nouns: A 是 B. It does not change for I, you, he, or they.',
      },
      {
        type: 'pattern',
        formula: 'A + 是 + B',
        meaning: 'A is B',
        examples: [
          {
            hanzi: '我是美国人。',
            pinyin: 'wǒ shì Měi guó rén.',
            english: "I'm American.",
            note: 'Literally: I am America-person.',
          },
          {
            hanzi: '爸爸是医生。',
            pinyin: 'Bà ba shì yī shēng.',
            english: 'Dad is a doctor.',
          },
          {
            hanzi: '妈妈是老师。',
            pinyin: 'Mā ma shì lǎo shī.',
            english: 'Mom is a teacher.',
            note: 'Chinese does not need the word “a” here: 妈妈是老师 is complete.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'A + 不是 + B',
        meaning: 'A is not B',
        examples: [
          {
            hanzi: '我不是美国人。',
            pinyin: 'wǒ bú shì Měi guó rén.',
            english: "I'm not American.",
            note: '不 bù changes to bú before the fourth tone shì: bú shì.',
          },
          {
            hanzi: '他不是老师。',
            pinyin: 'Tā bú shì lǎo shī.',
            english: 'He is not a teacher.',
          },
          {
            hanzi: '这不是茶。',
            pinyin: 'Zhè bú shì chá.',
            english: 'This is not tea.',
          },
        ],
      },
      {
        type: 'trap',
        wrong: '我是美国。',
        right: '我是美国人。',
        why: '是 links two nouns. 美国 is a place, not a person; add 人 (person) to say “American”.',
      },
      {
        type: 'note',
        body:
          'For a yes/no question with 是, add 吗 at the end: 你是老师吗？ nǐ shì lǎo shī ma? “Are you a teacher?” Answer with 是 (yes) or 不是 (no).',
      },
    ],
    practice: {
      prompt: 'Build: “I am American.”',
      tokens: ['我', '是', '美国人', '。'],
      answer: '我是美国人。',
      english: 'I am American.',
      explanation: 'A + 是 + B: 我 + 是 + 美国人.',
    },
    quiz: [
      {
        id: 'shi-1',
        prompt: 'Which sentence says “Mom is a teacher”?',
        options: ['妈妈是老师。', '妈妈老师是。', '是妈妈老师。', '妈妈不是老师。'],
        answer: 0,
        explanation: 'A + 是 + B: 妈妈 + 是 + 老师. The last option says “Mom is not a teacher”.',
      },
      {
        id: 'shi-2',
        prompt: 'What is the correct negative of 他是医生?',
        options: ['他不是医生。', '他不医生是。', '他是不医生。', '不是他医生。'],
        answer: 0,
        explanation: 'Put 不是 where 是 was: A + 不是 + B. 不 is said bú before shì.',
      },
    ],
  },
  {
    id: 'de',
    number: 3,
    numeral: '三',
    title: '我的家',
    titlePinyin: 'wǒ de jiā',
    english: '的 and possession',
    promise: 'Link an owner or a description to a noun with the little word 的.',
    blurb: '的 is the small word for “of” or “-’s”. It comes after the owner and before the thing owned.',
    minutes: 3,
    canDoGroup: 'Say what happens',
    canDo: 'Say what belongs to you or to someone else.',
    relatedMissions: ['name', 'cafe'],
    tryIt: { label: 'Use it in Call 小满: 在饭店', to: '/call/restaurant' },
    blocks: [
      {
        type: 'text',
        body:
          '的 de is the little word that links one noun to another. Think of it as “of” or “-’s”. It comes after the owner and before the thing owned.',
      },
      {
        type: 'pattern',
        formula: 'Owner + 的 + Thing',
        meaning: "Owner's thing / the thing of the owner",
        examples: [
          {
            hanzi: '我的家',
            pinyin: 'wǒ de jiā',
            english: 'my family',
            note: '我 (I) + 的 + 家 (home, family).',
          },
          {
            hanzi: '他的中文老师',
            pinyin: 'tā de Zhōng wén lǎo shī',
            english: 'his Chinese teacher',
          },
          {
            hanzi: '小满的朋友',
            pinyin: 'Xiǎo Mǎn de péng you',
            english: "Xiaoman's friend",
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Description + 的 + Noun',
        meaning: 'A ... noun',
        examples: [
          {
            hanzi: '我的好朋友',
            pinyin: 'wǒ de hǎo péng you',
            english: 'my good friend',
          },
          {
            hanzi: '好吃的点心',
            pinyin: 'hǎo chī de diǎn xīn',
            english: 'a delicious snack',
            note: '好吃 (delicious) + 的 + 点心 (snack).',
          },
        ],
      },
      {
        type: 'trap',
        wrong: '我茶。',
        right: '我的茶。',
        why: 'English says “my tea”; Chinese adds 的 between the owner and the thing: 我的茶.',
      },
      {
        type: 'note',
        body:
          'With close family and friends, 的 is often left out: 我妈妈 wǒ mā ma and 我的妈妈 wǒ de mā ma both mean “my mom”. You will see both in real Chinese.',
      },
    ],
    practice: {
      prompt: 'Build: “my tea”',
      tokens: ['我', '的', '茶'],
      answer: '我的茶',
      english: 'my tea',
      explanation: 'Owner + 的 + thing: 我 + 的 + 茶.',
    },
    quiz: [
      {
        id: 'de-1',
        prompt: 'Which one means “Xiaoman’s friend”?',
        options: ['小满的朋友', '朋友的小满', '小满朋友', '朋友小满的'],
        answer: 0,
        explanation: 'Owner + 的 + thing: 小满 + 的 + 朋友.',
      },
      {
        id: 'de-2',
        prompt: 'Which one means “my Chinese teacher”?',
        options: ['我的中文老师', '中文老师的我', '我老师的中文', '中文我的老师'],
        answer: 0,
        explanation: '我 + 的 + 中文老师: my Chinese teacher.',
      },
    ],
  },
  {
    id: 'questions',
    number: 4,
    numeral: '四',
    title: '你喝茶吗？',
    titlePinyin: 'nǐ hē chá ma?',
    english: 'Asking questions',
    promise: 'Turn any statement into a yes/no question with 吗, and use question words in the answer’s place.',
    blurb: 'Chinese questions are easy: add 吗 at the end, or put 什么, 哪, or 谁 exactly where the answer goes.',
    minutes: 4,
    canDoGroup: 'Ask and locate',
    canDo: 'Ask yes-or-no questions and ask what, which, or who.',
    relatedMissions: ['hello', 'name', 'cafe'],
    tryIt: { label: 'Use it in Call 小满: 在茶馆', to: '/call/teahouse' },
    blocks: [
      {
        type: 'text',
        body:
          'There are two easy ways to ask a question in Mandarin. For a yes-or-no question, keep the sentence exactly the same and add 吗 ma at the end. For a “what”, “which”, or “who” question, put the question word exactly where the answer would go.',
      },
      {
        type: 'pattern',
        formula: 'Statement + 吗？',
        meaning: 'A yes-or-no question',
        examples: [
          {
            hanzi: '你喝茶吗？',
            pinyin: 'nǐ hē chá ma?',
            english: 'Do you drink tea?',
            note: 'Remove 吗 and you are back to a statement: 你喝茶。',
          },
          {
            hanzi: '你要点心吗？',
            pinyin: 'nǐ yào diǎn xīn ma?',
            english: 'Would you like a snack?',
          },
          {
            hanzi: '你是老师吗？',
            pinyin: 'nǐ shì lǎo shī ma?',
            english: 'Are you a teacher?',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Question word in the answer’s place',
        meaning: 'What / which / who',
        examples: [
          {
            hanzi: '你叫什么名字？',
            pinyin: 'nǐ jiào shén me míng zi?',
            english: 'What is your name?',
            note: '什么 shén me means “what”. It sits where the name goes.',
          },
          {
            hanzi: '你要什么？',
            pinyin: 'nǐ yào shén me?',
            english: 'What would you like?',
          },
          {
            hanzi: '你是哪国人？',
            pinyin: 'nǐ shì nǎ guó rén?',
            english: 'Which country are you from?',
            note: '哪 nǎ means “which”.',
          },
        ],
      },
      {
        type: 'table',
        caption: 'Question words do not move to the front of the sentence like they do in English.',
        headers: ['Chinese', 'Pinyin', 'English'],
        rows: [
          ['什么', 'shén me', 'what'],
          ['哪', 'nǎ', 'which'],
          ['谁', 'shéi', 'who'],
        ],
      },
      {
        type: 'trap',
        wrong: '什么你要？',
        right: '你要什么？',
        why: 'Question words stay in the place of the answer. English moves “what” to the front; Chinese does not.',
      },
      {
        type: 'note',
        body:
          'Do not add 是 to a question unless the statement already has it. 你喝茶吗？ has no 是. To answer a yes/no question, repeat the verb: 喝 (yes, I drink) or 不喝 (no, I do not drink).',
      },
    ],
    practice: {
      prompt: 'Build: “Do you drink tea?”',
      tokens: ['你', '喝', '茶', '吗？'],
      answer: '你喝茶吗？',
      english: 'Do you drink tea?',
      explanation: 'Keep the statement 你喝茶, then add 吗 at the end.',
    },
    quiz: [
      {
        id: 'questions-1',
        prompt: 'Which is the correct way to ask “Do you drink tea?”',
        options: ['你喝茶吗？', '你喝吗茶？', '吗你喝茶？', '你喝茶什么？'],
        answer: 0,
        explanation: 'Keep the statement 你喝茶 and add 吗 at the end.',
      },
      {
        id: 'questions-2',
        prompt: 'Complete the question: 你叫 ___ 名字？ (What is your name?)',
        options: ['什么', '哪', '谁', '吗'],
        answer: 0,
        explanation: '什么 shén me means “what” and fills the place of the name.',
      },
    ],
  },
  {
    id: 'time-place',
    number: 5,
    numeral: '五',
    title: '我在北京',
    titlePinyin: 'wǒ zài Běi jīng',
    english: 'Time and place',
    promise: 'Put when and where before the verb, using 在, 去, and 从.',
    blurb: 'Chinese likes to say where and when before it says what happened. 在, 去, and 从 sit before the main verb.',
    minutes: 4,
    canDoGroup: 'Ask and locate',
    canDo: 'Say where something happens and where someone goes.',
    relatedMissions: ['cafe', 'food'],
    tryIt: { label: 'Use it in Call 小满: 在饭店', to: '/call/restaurant' },
    blocks: [
      {
        type: 'text',
        body:
          'Chinese likes to say where and when before it says what happened. Place phrases with 在 zài (at, in), 去 qù (go to), and 从 cóng (from) sit before the main verb.',
      },
      {
        type: 'pattern',
        formula: 'Subject + 在 + Place + Verb',
        meaning: 'Someone does something at or in a place',
        examples: [
          {
            hanzi: '他在北京学中文。',
            pinyin: 'Tā zài Běi jīng xué Zhōng wén.',
            english: 'He studies Chinese in Beijing.',
            note: '在 zài = at / in. It comes before 学 (study).',
          },
          {
            hanzi: '我们在茶馆喝茶。',
            pinyin: 'Wǒ men zài chá guǎn hē chá.',
            english: 'We drink tea at the teahouse.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Subject + 去 + Place',
        meaning: 'Someone goes to a place',
        examples: [
          {
            hanzi: '我们去公园。',
            pinyin: 'Wǒ men qù gōng yuán.',
            english: 'We go to the park.',
            note: '去 qù already means “go to”. No extra word for “to” is needed.',
          },
          {
            hanzi: '她去学校。',
            pinyin: 'Tā qù xué xiào.',
            english: 'She goes to school.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Subject + 从 + Place + Verb',
        meaning: 'Someone comes from a place',
        examples: [
          {
            hanzi: '小明从美国来中国。',
            pinyin: 'Xiǎo Míng cóng Měi guó lái Zhōng guó.',
            english: 'Xiaoming comes to China from the United States.',
            note: '从 cóng marks the starting place; 来 lái is “come”.',
          },
          {
            hanzi: '他从北京来。',
            pinyin: 'Tā cóng Běi jīng lái.',
            english: 'He comes from Beijing.',
          },
        ],
      },
      {
        type: 'trap',
        wrong: '他学中文在北京。',
        right: '他在北京学中文。',
        why: 'The place phrase goes before the verb, not after it. English puts “in Beijing” at the end; Chinese puts it before 学.',
      },
      {
        type: 'note',
        body:
          'Time words follow the same “early” habit: 下午，她回家喝水。 Xià wǔ, tā huí jiā hē shuǐ. “In the afternoon, she goes home and drinks water.” 回家 huí jiā “go home” is a fixed pair; you do not need 去 or 在.',
      },
    ],
    practice: {
      prompt: 'Build: “He studies Chinese in Beijing.”',
      tokens: ['他', '在', '北京', '学中文', '。'],
      answer: '他在北京学中文。',
      english: 'He studies Chinese in Beijing.',
      explanation: 'Subject + 在 + place + verb: 他 + 在北京 + 学中文.',
    },
    quiz: [
      {
        id: 'time-place-1',
        prompt: 'Which sentence means “He studies Chinese in Beijing”?',
        options: ['他在北京学中文。', '他学中文在北京。', '在北京他学中文。', '他学在北京中文。'],
        answer: 0,
        explanation: 'Subject + 在 + place + verb: 他 + 在北京 + 学中文.',
      },
      {
        id: 'time-place-2',
        prompt: 'Which sentence says “We drink tea at the teahouse”?',
        options: ['我们在茶馆喝茶。', '我们喝茶在茶馆。', '在茶馆喝茶我们。', '我们茶馆在喝茶。'],
        answer: 0,
        explanation: 'The place phrase 在茶馆 comes before the verb 喝茶.',
      },
    ],
  },
  {
    id: 'adjectives',
    number: 6,
    numeral: '六',
    title: '很好吃',
    titlePinyin: 'hěn hǎo chī',
    english: 'Adjectives, 很, and 不',
    promise: 'Describe things without “is”, link adjectives with 很, and say what is not true.',
    blurb: 'Adjectives work like verbs in Chinese. 很 links them gently, 不 says “not”, and 有 has its own negative.',
    minutes: 4,
    canDoGroup: 'Describe things',
    canDo: 'Describe food and people, and say what is not true.',
    relatedMissions: ['food', 'name'],
    tryIt: { label: 'Use it in Call 小满: 在饭店', to: '/call/restaurant' },
    blocks: [
      {
        type: 'text',
        body:
          'Chinese adjectives do not use 是. A linking word, usually 很 hěn, sits between the subject and the adjective. 很 can mean “very”, but often it simply makes the sentence complete, like a soft “is”.',
      },
      {
        type: 'pattern',
        formula: 'Subject + 很 + Adjective',
        meaning: 'Subject is ... (often just “is”, not strongly “very”)',
        examples: [
          {
            hanzi: '很好吃。',
            pinyin: 'Hěn hǎo chī.',
            english: "It's delicious.",
            note: 'The subject is understood here. With a subject: 米饭很好吃。 Mǐ fàn hěn hǎo chī. “The rice is delicious.”',
          },
          {
            hanzi: '她很开心。',
            pinyin: 'Tā hěn kāi xīn.',
            english: 'She is very happy.',
          },
          {
            hanzi: '中文很有意思。',
            pinyin: 'Zhōng wén hěn yǒu yì si.',
            english: 'Chinese is interesting.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Subject + 不 + Verb or Adjective',
        meaning: 'Subject does not ... / is not ...',
        examples: [
          {
            hanzi: '中文不难。',
            pinyin: 'Zhōng wén bù nán.',
            english: 'Chinese is not hard.',
          },
          {
            hanzi: '我不喝茶。',
            pinyin: 'wǒ bù hē chá.',
            english: 'I do not drink tea.',
          },
          {
            hanzi: '我不是老师。',
            pinyin: 'wǒ bú shì lǎo shī.',
            english: 'I am not a teacher.',
            note: '不 bù changes to bú before a fourth tone, like shì.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Subject + 有 + Noun',
        meaning: 'have / there is',
        examples: [
          {
            hanzi: '我家有四个人。',
            pinyin: 'Wǒ jiā yǒu sì ge rén.',
            english: 'There are four people in my family.',
          },
          {
            hanzi: '我有茶。',
            pinyin: 'wǒ yǒu chá.',
            english: 'I have tea.',
          },
        ],
      },
      {
        type: 'trap',
        wrong: '我是开心。',
        right: '我很开心。',
        why: 'Do not use 是 before an adjective. Link the subject to the adjective with 很, or simply put them side by side.',
      },
      {
        type: 'note',
        body:
          'The negative of 有 is 没有 méi yǒu, not 不有. 我没有钱。 Wǒ méi yǒu qián. “I do not have money.” 很 is not always a strong “very”: in 很好吃 it mostly makes the sentence sound complete.',
      },
    ],
    practice: {
      prompt: 'Build: “Chinese is not hard.”',
      tokens: ['中文', '不', '难', '。'],
      answer: '中文不难。',
      english: 'Chinese is not hard.',
      explanation: 'Put 不 directly before the adjective: 中文 + 不 + 难.',
    },
    quiz: [
      {
        id: 'adjectives-1',
        prompt: 'Which sentence means “Chinese is not hard”?',
        options: ['中文不难。', '中文不是难。', '中文不有难。', '不难中文。'],
        answer: 0,
        explanation: 'Put 不 directly before the adjective: 不难 bù nán.',
      },
      {
        id: 'adjectives-2',
        prompt: 'What is the correct negative of 我有钱?',
        options: ['我没有钱。', '我不有钱。', '不我有钱。', '我有不钱。'],
        answer: 0,
        explanation: '有 has its own negative: 没有 méi yǒu.',
      },
    ],
  },
  {
    id: 'measure-words',
    number: 7,
    numeral: '七',
    title: '一杯茶',
    titlePinyin: 'yì bēi chá',
    english: 'Measure words',
    promise: 'Count things and point at them with the right measure word between the number and the noun.',
    blurb: 'You cannot say “one tea” in Chinese. A measure word sits between the number and the noun: 一杯茶.',
    minutes: 4,
    canDoGroup: 'Describe things',
    canDo: 'Count and point at things with the right measure word.',
    relatedMissions: ['numbers', 'cafe', 'food'],
    tryIt: { label: 'Use it in Call 小满: 在饭店', to: '/call/restaurant' },
    blocks: [
      {
        type: 'text',
        body:
          'In Chinese you cannot say “one tea” or “four people” with just a number. Between the number and the noun sits a measure word. It tells the listener what kind of thing you are counting — a cup, a person, a long thin thing.',
      },
      {
        type: 'pattern',
        formula: 'Number + Measure word + Noun',
        meaning: 'A counted thing',
        examples: [
          {
            hanzi: '一杯茶',
            pinyin: 'yì bēi chá',
            english: 'one cup of tea',
            note: '杯 bēi is the measure word for cups and glasses.',
          },
          {
            hanzi: '四个人',
            pinyin: 'sì ge rén',
            english: 'four people',
            note: '个 ge is the general-purpose measure word — use it when you are unsure.',
          },
          {
            hanzi: '一个点心',
            pinyin: 'yí ge diǎn xīn',
            english: 'one snack',
            note: '一 yī changes tone before a measure word: yì bēi, yí ge. Write yī.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: '这 / 那 + Measure word + Noun',
        meaning: 'this ... / that ...',
        examples: [
          {
            hanzi: '这个',
            pinyin: 'zhè ge',
            english: 'this one',
          },
          {
            hanzi: '那个人',
            pinyin: 'nà ge rén',
            english: 'that person',
          },
          {
            hanzi: '这杯茶',
            pinyin: 'zhè bēi chá',
            english: 'this cup of tea',
          },
        ],
      },
      {
        type: 'table',
        caption: 'Common measure words. Choose one that fits the noun.',
        headers: ['Measure word', 'Pinyin', 'Used for'],
        rows: [
          ['个', 'ge', 'general purpose: people, snacks, things'],
          ['杯', 'bēi', 'cups and glasses'],
          ['条', 'tiáo', 'long, thin things such as noodles'],
          ['本', 'běn', 'books'],
        ],
      },
      {
        type: 'trap',
        wrong: '一茶',
        right: '一杯茶',
        why: 'Nouns need a measure word when counted. Choose one that fits: 一杯茶, 一个人, 一本书.',
      },
      {
        type: 'note',
        body:
          'For “two” before a measure word, use 两 liǎng, not 二 èr: 两个人 liǎng ge rén “two people”. The measure word comes after the number and before the noun: 一 + 杯 + 茶.',
      },
    ],
    practice: {
      prompt: 'Build: “one cup of tea”',
      tokens: ['一', '杯', '茶'],
      answer: '一杯茶',
      english: 'one cup of tea',
      explanation: 'Number + measure word + noun: 一 + 杯 + 茶.',
    },
    quiz: [
      {
        id: 'measure-words-1',
        prompt: 'Which is the natural way to say “one cup of tea”?',
        options: ['一杯茶', '一茶', '茶一杯', '个一茶'],
        answer: 0,
        explanation: 'Number + measure word + noun: 一 + 杯 + 茶.',
      },
      {
        id: 'measure-words-2',
        prompt: 'Which measure word fits noodles (面条)?',
        options: ['条', '杯', '本', '个'],
        answer: 0,
        explanation: '条 tiáo is the measure word for long, thin things, including noodles.',
      },
    ],
  },
  {
    id: 'le',
    number: 8,
    numeral: '八',
    title: '我饿了',
    titlePinyin: 'wǒ è le',
    english: 'What is new: 了 le',
    promise: 'Mark a new state or a finished action with one small word: 了.',
    blurb: '了 le goes after a verb or a feeling. It says something has changed or is now complete.',
    minutes: 4,
    canDoGroup: 'Say what happens',
    canDo: 'Say that something is now different, such as “I’m hungry now” or “I bought fruit.”',
    relatedMissions: ['restaurant', 'time', 'shopping'],
    tryIt: { label: 'Use it in Call 小满: 在饭店', to: '/call/restaurant' },
    blocks: [
      {
        type: 'text',
        body:
          'Mandarin has no -ed ending, and no “am” before a feeling. Instead, a small word 了 le goes after the verb or the feeling. It shows that something is new or complete. With a feeling it means “now”: 我饿了 wǒ è le, “I’m hungry now.”',
      },
      {
        type: 'pattern',
        formula: 'Subject + Feeling + 了',
        meaning: 'A new state: “now I feel this way”',
        examples: [
          {
            hanzi: '我饿了。',
            pinyin: 'wǒ è le.',
            english: 'I’m hungry now.',
            note: '饿 è is hungry. 了 le says the hunger is new.',
          },
          {
            hanzi: '我渴了。',
            pinyin: 'wǒ kě le.',
            english: 'I’m thirsty now.',
          },
          {
            hanzi: '天冷了。',
            pinyin: 'tiān lěng le.',
            english: 'It has turned cold.',
            note: 'Literal: “sky cold 了.” 冷 lěng means cold.',
          },
        ],
      },
      {
        type: 'pattern',
        formula: 'Subject + Verb + 了 + Object',
        meaning: 'A finished action',
        examples: [
          {
            hanzi: '我买了水果。',
            pinyin: 'wǒ mǎi le shuǐ guǒ.',
            english: 'I bought fruit.',
            note: '了 sits right after the verb when an object follows.',
          },
          {
            hanzi: '他来了。',
            pinyin: 'tā lái le.',
            english: 'He has come.',
            note: '来 lái means to come. No object, so 了 sits at the end.',
          },
          {
            hanzi: '我喝了茶。',
            pinyin: 'wǒ hē le chá.',
            english: 'I drank the tea.',
          },
        ],
      },
      {
        type: 'trap',
        wrong: '我没喝茶了。',
        right: '我没喝茶。',
        why: '没有 méi yǒu already says the action did not happen. Do not add 了 after it.',
      },
      {
        type: 'note',
        body:
          '了 is light and quick: le, not liǎo. It blends into the word before it: wǒ è le. To ask a plain yes-or-no question about the past, 了吗 le ma still works: 你吃了吗？ “Have you eaten?”',
      },
    ],
    practice: {
      prompt: 'Build: “I’m hungry now.”',
      tokens: ['我', '饿', '了', '。'],
      answer: '我饿了。',
      english: 'I’m hungry now.',
      explanation: 'Subject + feeling + 了: 我 + 饿 + 了.',
    },
    quiz: [
      {
        id: 'le-1',
        prompt: 'Which sentence says that you are hungry now?',
        options: ['我饿了。', '我饿。', '我饿了没有。', '饿了我。'],
        answer: 0,
        explanation: '了 after 饿 marks the new state: you are hungry now.',
      },
      {
        id: 'le-2',
        prompt: 'Which sentence means “I bought fruit”?',
        options: ['我买了水果。', '我水果买。', '我没买水果了。', '我买水果。'],
        answer: 0,
        explanation: '了 goes right after the verb 买 when the object follows: 我买了水果。',
      },
    ],
  },
];

export const GRAMMAR_BY_ID: Record<string, GrammarLesson> = Object.fromEntries(
  GRAMMAR_LESSONS.map((lesson) => [lesson.id, lesson]),
);

export function getGrammarLesson(id: string): GrammarLesson | null {
  return GRAMMAR_BY_ID[id] ?? null;
}

export function grammarPatternCount(lesson: GrammarLesson): number {
  return lesson.blocks.filter((block) => block.type === 'pattern').length;
}
