export type Puzzle =
  | {
      kind: 'spell';
      wordId: string;
      prompt: string;
      sentence: string;
      /** Extra letters mixed into the letter tray. */
      extraLetters: string[];
    }
  | {
      kind: 'meaning';
      wordId: string;
      prompt: string;
      /** Word ids offered as English answers. */
      options: string[];
    }
  | {
      kind: 'listen';
      wordId: string;
      prompt: string;
      options: string[];
    }
  | {
      kind: 'cloze';
      wordId: string;
      prompt: string;
      sentence: string;
      options: string[];
    }
  | {
      kind: 'order';
      wordId: string;
      prompt: string;
      answer: string;
    };

export type Evidence = {
  id: string;
  title: string;
  text: string;
};

export type Hotspot = {
  id: string;
  label: string;
  /** Percent of the 1600x900 scene box. */
  x: number;
  y: number;
  narration: string;
  puzzle: Puzzle;
  evidence: Evidence;
};

export type SceneId = 'lighthouse' | 'bookshop' | 'workshop' | 'harbor';

export type Location = {
  id: SceneId;
  name: string;
  en: string;
  blurb: string;
  scene: SceneId;
  hotspots: Hotspot[];
};

export const LOCATIONS: Location[] = [
  {
    id: 'lighthouse',
    name: '灯塔灯室',
    en: 'The Lighthouse',
    blurb: '星灯原本挂在这里。现在，只剩下一个空空的灯座。',
    scene: 'lighthouse',
    hotspots: [
      {
        id: 'lh-pedestal',
        label: '空灯座',
        x: 38,
        y: 70,
        narration:
          '铜制的灯座空空的，灰尘里留着一个干净的圆印。印子边缘有几道新鲜的划痕，像是有人匆匆忙忙把灯抱走了。',
        puzzle: {
          kind: 'spell',
          wordId: 'lamp',
          prompt: '灯座上原本放着星灯。拼出「灯」的英文。',
          sentence: 'The star ______ is gone.',
          extraLetters: ['p', 'e'],
        },
        evidence: {
          id: 'ev-scratches',
          title: '新鲜的划痕',
          text: '星灯是被搬走的，而且搬得很急。划痕很低，搬灯的人个子不高。',
        },
      },
      {
        id: 'lh-window',
        label: '窗户',
        x: 76,
        y: 46,
        narration:
          '窗户开着一道缝，海风把雾吹了进来。窗框上有一道细细的绳痕，一直拖到窗外。',
        puzzle: {
          kind: 'meaning',
          wordId: 'window',
          prompt: '雾从这扇「窗户」钻进来。它的英文是哪个？',
          options: ['window', 'tower', 'sea', 'key'],
        },
        evidence: {
          id: 'ev-window-light',
          title: '窗外的光',
          text: '雾里，钟楼顶上亮着一团从未有过的暖光。',
        },
      },
      {
        id: 'lh-chest',
        label: '木箱',
        x: 76,
        y: 82,
        narration:
          '木箱的锁扣开着，绒布上凹下去一个钥匙的形状。灯塔唯一的钥匙不见了。',
        puzzle: {
          kind: 'spell',
          wordId: 'key',
          prompt: '钥匙不见了。拼出「钥匙」的英文。',
          sentence: 'The brass ______ is missing.',
          extraLetters: ['c', 'y'],
        },
        evidence: {
          id: 'ev-key',
          title: '丢失的钥匙',
          text: '没有钥匙，谁也进不来。拿走钥匙的人，一定是镇上的人。',
        },
      },
      {
        id: 'lh-rope',
        label: '缆绳',
        x: 19,
        y: 86,
        narration:
          '地上的缆绳盘得整整齐齐，绳头却沾了一点黑色的油。你凑近闻了闻——是修理钟表的齿轮油。',
        puzzle: {
          kind: 'listen',
          wordId: 'rope',
          prompt: '小闪念了一个词，选出你听到的单词。',
          options: ['rope', 'boat', 'net', 'map'],
        },
        evidence: {
          id: 'ev-oil',
          title: '齿轮油',
          text: '镇上只有钟表匠鲁斯会用这种油。',
        },
      },
      {
        id: 'lh-map',
        label: '航海图',
        x: 17,
        y: 53,
        narration:
          '墙上挂着一张旧航海图，边角被红笔重重地圈了一下。圈住的地方，是钟楼。',
        puzzle: {
          kind: 'cloze',
          wordId: 'map',
          prompt: '把航海图上的句子补完整。',
          sentence: 'This ______ shows the whole town.',
          options: ['map', 'page', 'book', 'word'],
        },
        evidence: {
          id: 'ev-map',
          title: '被圈起的钟楼',
          text: '有人在航海图上特意圈出了钟楼，圈得很用力。',
        },
      },
    ],
  },
  {
    id: 'bookshop',
    name: '旧书店',
    en: 'The Old Bookshop',
    blurb: '奥利的书店里堆满了旧故事，其中一本和星灯有关。',
    scene: 'bookshop',
    hotspots: [
      {
        id: 'bs-ledger',
        label: '借书簿',
        x: 44,
        y: 73,
        narration:
          '借书簿摊在桌上，最新一行写着：Rusty —《灯塔的故事》。墨迹还没干透。',
        puzzle: {
          kind: 'spell',
          wordId: 'book',
          prompt: '鲁斯借走了哪样东西？拼出「书」的英文。',
          sentence: 'This ______ is about a lamp.',
          extraLetters: ['p', 'd'],
        },
        evidence: {
          id: 'ev-ledger',
          title: '借书记录',
          text: '星灯失踪前一天，鲁斯借走了《灯塔的故事》。',
        },
      },
      {
        id: 'bs-owl',
        label: '奥利',
        x: 86,
        y: 68,
        narration:
          '奥利推了推圆眼镜，羽毛都竖起来了：“鲁斯上周一直问我星灯的故事。他问，星灯能不能挂在别的地方。”',
        puzzle: {
          kind: 'listen',
          wordId: 'story',
          prompt: '小闪念了一个词，选出你听到的单词。',
          options: ['story', 'book', 'page', 'word'],
        },
        evidence: {
          id: 'ev-owl',
          title: '奥利的证词',
          text: '鲁斯问过：星灯能不能挂在别的地方？',
        },
      },
      {
        id: 'bs-paper',
        label: '碎纸片',
        x: 19,
        y: 88,
        narration:
          '垃圾桶边有一张撕碎的纸，上面是鲁斯的字迹。你小心地把碎片拼起来。',
        puzzle: {
          kind: 'order',
          wordId: 'night',
          prompt: '把碎片拼成一句通顺的英文。',
          answer: 'He went to the clock tower at night.',
        },
        evidence: {
          id: 'ev-paper',
          title: '碎纸片',
          text: '“He went to the clock tower at night.” 鲁斯昨晚去过钟楼。',
        },
      },
      {
        id: 'bs-shelf',
        label: '旧书',
        x: 15,
        y: 38,
        narration:
          '书架上有一本没有书名的旧书，里面夹着一张纸条：“星灯也曾在钟楼亮过。”',
        puzzle: {
          kind: 'meaning',
          wordId: 'word',
          prompt: '纸条上反复出现一个词。「单词」的英文是哪个？',
          options: ['word', 'page', 'story', 'book'],
        },
        evidence: {
          id: 'ev-oldbook',
          title: '旧书批注',
          text: '很多年前，星灯也曾在钟楼上亮过。',
        },
      },
    ],
  },
  {
    id: 'workshop',
    name: '钟表工坊',
    en: 'The Clock Workshop',
    blurb: '齿轮、工具和滴答声。鲁斯的工作台比平时乱得多。',
    scene: 'workshop',
    hotspots: [
      {
        id: 'ws-clock',
        label: '大钟',
        x: 89,
        y: 30,
        narration:
          '钟摆停了，指针停在九点四十分。那正是昨夜小船应该回港的时间。',
        puzzle: {
          kind: 'spell',
          wordId: 'clock',
          prompt: '钟停了。拼出「时钟」的英文。',
          sentence: 'The ______ stops at nine forty.',
          extraLetters: ['g', 'k'],
        },
        evidence: {
          id: 'ev-clock',
          title: '停摆的钟',
          text: '昨夜九点四十分，工坊的钟停了。鲁斯那时在做什么？',
        },
      },
      {
        id: 'ws-gear',
        label: '齿轮',
        x: 44,
        y: 66,
        narration:
          '工作台上散着几个齿轮，边缘结着细小的白色盐粒。这些东西去过海边。',
        puzzle: {
          kind: 'listen',
          wordId: 'gear',
          prompt: '小闪念了一个词，选出你听到的单词。',
          options: ['gear', 'clock', 'tool', 'bell'],
        },
        evidence: {
          id: 'ev-salt',
          title: '海盐',
          text: '鲁斯带着齿轮去过港口。',
        },
      },
      {
        id: 'ws-toolbox',
        label: '工具箱',
        x: 35,
        y: 83,
        narration:
          '工具箱最底层，躺着一把黄铜钥匙。齿口和灯塔木箱上的一模一样。',
        puzzle: {
          kind: 'meaning',
          wordId: 'tool',
          prompt: '它们在工具箱里。「工具」的英文是哪个？',
          options: ['tool', 'gear', 'key', 'bell'],
        },
        evidence: {
          id: 'ev-toolbox',
          title: '灯塔钥匙',
          text: '钥匙藏在鲁斯的工具箱里。',
        },
      },
      {
        id: 'ws-covered',
        label: '盖布',
        x: 19,
        y: 64,
        narration:
          '灰布下面透出一点暖光。你掀开布——星灯就在这里，灯罩上还挂着海水。',
        puzzle: {
          kind: 'spell',
          wordId: 'light',
          prompt: '星灯找到了！拼出「光」的英文。',
          sentence: 'I can see a warm ______.',
          extraLetters: ['n', 't'],
        },
        evidence: {
          id: 'ev-foundlamp',
          title: '找到星灯',
          text: '星灯就在钟表工坊里，灯罩上挂着海水。',
        },
      },
      {
        id: 'ws-note',
        label: '字条',
        x: 61,
        y: 68,
        narration:
          '桌上压着一张被水汽晕开的字条，字迹是鲁斯的：I took it to ______ a boat.',
        puzzle: {
          kind: 'cloze',
          wordId: 'help',
          prompt: '把字条上的句子补完整。',
          sentence: 'I took it to ______ a boat.',
          options: ['help', 'fix', 'find', 'light'],
        },
        evidence: {
          id: 'ev-note',
          title: '鲁斯的字条',
          text: '鲁斯拿走星灯，是为了帮助一艘船。',
        },
      },
    ],
  },
  {
    id: 'harbor',
    name: '雾港码头',
    en: 'The Foggy Harbor',
    blurb: '所有线索都通向这片雾。真相就在水面上。',
    scene: 'harbor',
    hotspots: [
      {
        id: 'hb-boat',
        label: '小船',
        x: 32,
        y: 73,
        narration:
          '码头上少了一艘小船，缆绳空荡荡地垂在水面上。船主说，它昨晚出海后就没回来。',
        puzzle: {
          kind: 'spell',
          wordId: 'boat',
          prompt: '小船还没回家。拼出「小船」的英文。',
          sentence: 'A small ______ is on the sea.',
          extraLetters: ['d', 'p'],
        },
        evidence: {
          id: 'ev-boat',
          title: '失踪的小船',
          text: '昨夜有一艘小船在雾里迷了路。',
        },
      },
      {
        id: 'hb-moon',
        label: '月亮',
        x: 74,
        y: 25,
        narration:
          '月亮被雾遮了一半。海面上没有一点星光，只有远处钟楼的方向，亮着一小团暖色。',
        puzzle: {
          kind: 'meaning',
          wordId: 'moon',
          prompt: '「月亮」的英文是哪个？',
          options: ['moon', 'night', 'sea', 'star'],
        },
        evidence: {
          id: 'ev-moon',
          title: '月亮与暖光',
          text: '雾太大，月亮照不亮海面；但钟楼上有一团暖光。',
        },
      },
      {
        id: 'hb-net',
        label: '渔网',
        x: 59,
        y: 52,
        narration:
          '渔网上挂着一小片彩色的玻璃，边缘有烧过的痕迹。它来自星灯的灯罩。',
        puzzle: {
          kind: 'listen',
          wordId: 'net',
          prompt: '小闪念了一个词，选出你听到的单词。',
          options: ['net', 'rope', 'boat', 'map'],
        },
        evidence: {
          id: 'ev-glass',
          title: '灯罩碎片',
          text: '星灯被挂上钟楼时，被风撞碎了灯罩的一角。',
        },
      },
      {
        id: 'hb-bell',
        label: '铃铛',
        x: 89,
        y: 37,
        narration:
          '港口的小铃铛被风吹得轻轻摇晃。铃舌上缠着一根灰色的绒毛——浣熊的毛。',
        puzzle: {
          kind: 'meaning',
          wordId: 'bell',
          prompt: '风吹响了「铃」。「铃」的英文是哪个？',
          options: ['bell', 'clock', 'tool', 'key'],
        },
        evidence: {
          id: 'ev-fur',
          title: '浣熊的绒毛',
          text: '有人爬上过挂着铃铛的木杆，从那里能看见钟楼。',
        },
      },
      {
        id: 'hb-poppy',
        label: '波比',
        x: 76,
        y: 76,
        narration:
          '波比抱着灯，耳朵贴在雨帽下面：“昨晚雾太大，我看见钟楼上有光。那光一直亮到小船回来。”',
        puzzle: {
          kind: 'cloze',
          wordId: 'home',
          prompt: '把波比的话补完整。',
          sentence: 'The light brought the boat ______.',
          options: ['home', 'night', 'help', 'sea'],
        },
        evidence: {
          id: 'ev-poppy',
          title: '波比的证词',
          text: '钟楼上的光，一直亮到小船平安回港。',
        },
      },
    ],
  },
];

export const EVIDENCE_BY_ID: Record<string, Evidence> = Object.fromEntries(
  LOCATIONS.flatMap((l) => l.hotspots.map((h) => [h.evidence.id, h.evidence])),
);

export type Suspect = {
  id: string;
  name: string;
  en: string;
  role: string;
  art: 'owl' | 'raccoon' | 'rabbit';
  quote: string;
  alibi: string;
  wrongHint: string;
};

export const SUSPECTS: Suspect[] = [
  {
    id: 'ollie',
    name: '奥利',
    en: 'Ollie',
    role: '旧书店店主',
    art: 'owl',
    quote: '星灯太亮，我只想安安静静看书。',
    alibi: '整晚都在书店整理旧书。',
    wrongHint: '奥利整晚都在书店。可是齿轮油、海盐和钟楼的钟声，都指向别处。',
  },
  {
    id: 'rusty',
    name: '鲁斯',
    en: 'Rusty',
    role: '钟表匠',
    art: 'raccoon',
    quote: '我……我只是想让那艘船看见路。',
    alibi: '说自己在工坊修钟，可钟停在九点四十分。',
    wrongHint: '鲁斯的工具箱里有灯塔钥匙，钟楼的光也和他有关。再想想。',
  },
  {
    id: 'poppy',
    name: '波比',
    en: 'Poppy',
    role: '港口看守',
    art: 'rabbit',
    quote: '我一直在码头，哪也没去。',
    alibi: '整晚守着码头，看着钟楼上的光。',
    wrongHint: '波比一直守在码头。她看见了光，却没有爬上钟楼。',
  },
];

export const FINAL_PUZZLE: Puzzle = {
  kind: 'order',
  wordId: 'friend',
  prompt: '用一句话写下你的结案陈词。',
  answer: 'A good friend brings the light home.',
};

export const CASE_INTRO = [
  '雾灯镇靠灯塔上的「星灯」驱散海雾。可今天清晨，星灯不见了。',
  '没有星灯，雾正一寸一寸地涌进港口。镇上的船，今晚就回不了家。',
  '你是单词侦探社的新人侦探。伙伴小闪是一只会在你耳边念单词的萤火虫。',
  '四个地点，十九条线索。找出拿走星灯的人，也找出他这么做的理由。',
];

export const ENDING = {
  title: '星灯回家',
  lines: [
    '鲁斯低着头，把星灯交了出来。昨夜，一艘小船在雾里迷了路，他情急之下把星灯挂上了钟楼。',
    '“我怕你们说我是小偷，”他说，“所以一直不敢讲。”',
    '波比把一只手放在他肩上：“你救了那艘船。下次，先告诉我们。”',
    '星灯回到了灯塔，钟楼上也多了一盏小灯。雾散开的时候，整个港口都亮了。',
  ],
  moralEn: 'A good friend brings the light home.',
  moralZh: '好朋友会把光带回家。',
};
