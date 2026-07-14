const LevelData = (() => {
  const ROWS = [
    ['q','w','e','r','t','y','u','i','o','p'],
    ['a','s','d','f','g','h','j','k','l',';'],
    ['z','x','c','v','b','n','m',',','.','/'],
  ];
  const FLAT_KEYS = ROWS.flat();

  function shuffle(a) {
    const arr = [...a];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pick(arr, n) { return shuffle(arr).slice(0, n); }

  const DIGRAPHS = [
    'th','he','in','er','an','on','at','en','ti','es',
    'or','te','of','ed','is','it','al','ar','st','nt',
    'to','io','ou','ea','as','re','ve','ne','me','se',
    'co','ra','ma','ha','ce','ch','ai','si','ur','no',
  ];

  const WORDS3 = [
    'the','and','for','are','but','not','you','all','can','had',
    'her','was','one','our','out','has','his','she','who','its',
    'new','way','get','put','see','use','how','now','may','let',
    'man','any','day','too','old','off','big','did','say','got',
    'set','run','eat','sit','top','hot','dog','cat','red','fun',
  ];

  const WORDS5 = [
    'which','there','their','about','would','write','right','thing',
    'think','every','world','still','stand','start','bring','light',
    'learn','water','place','house','money','small','found','large',
    'spell','study','great','after','never','under','close','night',
    'later','along','short','young','worth','class','clear','river',
    'always','power','green','round','today','music','heart','quick',
    'white','black','drive','happy','dream','peace','smile','brave',
  ];

  const SENTENCES = [
    'the quick brown fox jumps over the lazy dog',
    'she sells sea shells by the sea shore',
    'how much wood would a woodchuck chuck',
    'pack my box with five dozen liquor jugs',
    'the five boxing wizards jump quickly',
    'a quick movement of the enemy will jeopardize six gunboats',
    'every good boy does fine when he practices the piano',
    'learning to touch type takes time and patience',
    'the girl wore a yellow dress and red shoes to the party',
    'type faster and you will see your score go up',
  ];

  const PARAGRAPH =
    'the quick brown fox jumps over the lazy dog. she sells sea shells by the sea shore. ' +
    'how much wood would a woodchuck chuck? pack my box with five dozen liquor jugs. ' +
    'the five boxing wizards jump quickly. learning to touch type takes time and patience. ' +
    'type faster and you will see your score go up. every good boy does fine.';

  const FINGER_ZONES = {
    'q':'#E74C3C','a':'#E74C3C','z':'#E74C3C',
    'w':'#E67E22','s':'#E67E22','x':'#E67E22',
    'e':'#F1C40F','d':'#F1C40F','c':'#F1C40F',
    'r':'#2ECC71','t':'#2ECC71','f':'#2ECC71','g':'#2ECC71','v':'#2ECC71','b':'#2ECC71',
    'y':'#3498DB','u':'#3498DB','h':'#3498DB','j':'#3498DB','n':'#3498DB','m':'#3498DB',
    'i':'#9B59B6','k':'#9B59B6',
    'o':'#1ABC9C','l':'#1ABC9C',
    'p':'#E91E63',';':'#E91E63',',':'#E91E63','.':'#E91E63','/':'#E91E63',
    ' ':'#95A5A6',
  };

  const LEVELS = [
    {
      id: 1, name: 'Key Discovery',
      desc: 'Find the highlighted key on the keyboard',
      type: 'mc', targetCount: 15,
      generate() {
        return pick(FLAT_KEYS, this.targetCount).map(t => {
          const row = ROWS.find(r => r.includes(t));
          const others = shuffle(row.filter(k => k !== t)).slice(0, 3);
          return { target: t, display: t.toUpperCase(), options: shuffle([t, ...others]) };
        });
      },
    },
    {
      id: 2, name: 'Home Row',
      desc: 'Type letters from the home row (A S D F G H J K L ;)',
      type: 'direct', pool: ['a','s','d','f','g','h','j','k','l',';'], targetCount: 20,
      generate() {
        return pick(this.pool, this.targetCount).map(t => ({ target: t, display: t.toUpperCase() }));
      },
    },
    {
      id: 3, name: 'Top Row',
      desc: 'Type letters from the top row (Q W E R T Y U I O P)',
      type: 'direct', pool: ROWS[0], targetCount: 20,
      generate() {
        return pick(this.pool, this.targetCount).map(t => ({ target: t, display: t.toUpperCase() }));
      },
    },
    {
      id: 4, name: 'Bottom Row',
      desc: 'Type letters from the bottom row (Z X C V B N M , . /)',
      type: 'direct', pool: ROWS[2], targetCount: 20,
      generate() {
        return pick(this.pool, this.targetCount).map(t => ({ target: t, display: t.toUpperCase() }));
      },
    },
    {
      id: 5, name: 'Mixed Letters',
      desc: 'Random letters from all keyboard rows',
      type: 'direct', pool: FLAT_KEYS, targetCount: 25,
      generate() {
        return pick(this.pool, this.targetCount).map(t => ({ target: t, display: t.toUpperCase() }));
      },
    },
    {
      id: 6, name: 'Letter Pairs',
      desc: 'Type common two-letter combinations',
      type: 'sequence', pool: DIGRAPHS, targetCount: 15,
      generate() {
        return pick(this.pool, this.targetCount).map(s => ({ target: s, display: s }));
      },
    },
    {
      id: 7, name: 'Short Words',
      desc: 'Type common 3-letter words',
      type: 'sequence', pool: WORDS3, targetCount: 12,
      generate() {
        return pick(this.pool, this.targetCount).map(s => ({ target: s, display: s }));
      },
    },
    {
      id: 8, name: 'Medium Words',
      desc: 'Type common 5-6 letter words',
      type: 'sequence', pool: WORDS5, targetCount: 10,
      generate() {
        return pick(this.pool, this.targetCount).map(s => ({ target: s, display: s }));
      },
    },
    {
      id: 9, name: 'Sentences',
      desc: 'Type complete sentences with correct spacing',
      type: 'sequence', pool: SENTENCES, targetCount: 5,
      generate() {
        return pick(this.pool, this.targetCount).map(s => ({ target: s, display: s }));
      },
    },
    {
      id: 10, name: 'Speed Test',
      desc: 'Type as fast as you can in 60 seconds',
      type: 'speed', targetCount: 1,
      generate() {
        return [{ target: PARAGRAPH, display: PARAGRAPH }];
      },
    },
  ];

  return { LEVELS, ROWS, FINGER_ZONES, FLAT_KEYS };
})();
