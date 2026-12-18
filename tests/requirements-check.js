// cat requirements.js tests/requirements-check.js | node
const input = [
  'Our company has 20 years of experience.',
  'Requirements:',
  '3+ years of experience with React and Node.js.',
  'TS, JavaScript',
  'English B2 required, German C1 preferred.',
  'Polish is not required.',
  'Nice to have:',
  'Docker and AWS',
  'Wymagania:',
  '2 lata doświadczenia w Python',
  'Wymagana znajomość języka angielskiego C1.',
  'Mile widziane: niemiecki B1.',
  'Русский не требуется.',
  'Требования:',
  'От 5 лет опыта с React.',
  'Украинский B2 обязателен.'
].join('\n');
const result = JobLensRequirements(input);
let count = 0;
function check(test,label) { if (!test) throw Error(label + JSON.stringify(result)); count++; }
function has(key,expr) { check(result[key].some(item => expr.test(item.value)),String(expr)); }
for (const name of ['React','Node.js','TypeScript','JavaScript']) has('stack',new RegExp('^'+name+'.* · required'));
has('stack',/Docker.*preferred/);
has('languages',/English B2.* · required/);
has('languages',/German C1.*preferred/);
has('languages',/Polish.*not required/);
has('languages',/English C1.* · required/);
has('languages',/German B1.*preferred/);
has('languages',/Russian.*not required/);
has('languages',/Ukrainian B2.* · required/);
has('experience',/3\+.*React.*Node.js/);
has('experience',/2.*Python/);
has('experience',/5.*React/);
check(result.experience.length === 3,'company age');
check(!result.stack.some(i => /^Java\b/.test(i.value)),'Java');
check(Object.values(result).flat().every(i => input.includes(i.source)),'quotes');
check(JobLensRequirements('Node.js').stack.length === 1,'JS');
check(JobLensRequirements('English B2').languages[0].value.includes('unspecified'),'unspecified');
check(JobLensRequirements('English B2 and German C1').languages.some(r=>r.value.includes('German C1')),'distinct levels');
check(JobLensRequirements('Nice to have (not required):\nKotlin').stack[0].value.includes('preferred'),'optional section');
const live = JobLensRequirements('Core Requirements \n5+ years of experience in mobile development, with hands-on work in React Native.\nExcellent written and verbal communication skills in English.\nNice to have\nSwift');
check(live.languages[0].value==='English · required','core requirements English');
check(live.experience[0].value.endsWith(' · required'),'core experience');
check(live.stack.every(r=>!r.value.startsWith('React ·')),'avoid repeated React');
const examples=JobLensRequirements('Core Requirements\nRESTful APIs and tools such as Redux, MobX, or Recoil.');
check(examples.stack.filter(r=>r.value.includes('examples')).length===3,'examples are not mandatory');
check(result.experience.some(r=>r.value.includes('at least 5 years') && r.source.includes('От 5 лет')),'translated duration with original source');
console.log(count + ' requirement checks passed');
