const JobLensRequirements = (() => {
  'use strict';
  const tokens = pattern => new RegExp('(?<![\\p{L}\\d_])(?:' + pattern + ')(?![\\p{L}\\d_])', 'iu');
  const tech = [
    ['React','react(?:\\.?js)?(?!\\s+native)'], ['Node.js','node(?:[. ]?js)?'], ['TypeScript','typescript|ts'],
    ['JavaScript','javascript|(?<![.])js'], ['Next.js','next\\.?js'], ['NestJS','nest\\.?js'],
    ['Vue','vue(?:\\.?js)?'], ['C++','c\\+\\+'], ['C#','c#'], ['.NET','\\.net'],
    ['Go','golang|go lang'], ['REST','restful|rest APIs?'],
    ...'React Native|Redux|MobX|Recoil|GraphQL|Angular|Svelte|Express.js|HTML|CSS|Tailwind|Java|Spring|Kotlin|Swift|Python|Django|FastAPI|Ruby|Rails|PHP|Rust|SQL|PostgreSQL|MySQL|MongoDB|Redis|Kafka|AWS|Azure|GCP|Docker|Kubernetes|Terraform|Git|Jest|Playwright|Cypress|LLM|RAG|LangChain|PyTorch|TensorFlow'.split('|').map(name => [name,name.replace('.','\\.')])
  ].map(([name,pattern]) => [name,tokens(pattern)]);
  const languages = [
    ['English','english|angielsk\\p{L}*|английск\\p{L}*'],
    ['Polish','polish|polsk\\p{L}*|польск\\p{L}*'],
    ['German','german|deutsch|niemieck\\p{L}*|немецк\\p{L}*'],
    ['French','french|francusk\\p{L}*|французск\\p{L}*'],
    ['Spanish','spanish|hiszpańsk\\p{L}*|испанск\\p{L}*'],
    ['Russian','russian|rosyjsk\\p{L}*|русск\\p{L}*'],
    ['Ukrainian','ukrainian|ukraińsk\\p{L}*|украинск\\p{L}*'],
    ['Italian','italian|włosk\\p{L}*|итальянск\\p{L}*'],
    ['Dutch','dutch|niderlandzk\\p{L}*|нидерландск\\p{L}*']
  ].map(([name,pattern]) => [name,tokens(pattern)]);
  function status(s) {
    if (/not (?:required|necessary|needed|mandatory)|no .{0,35}(?:required|needed)|nie (?:jest )?wymaga|не требу|не обязател|необязател/i.test(s)) return 'not required';
    if (/preferred|nice[- ]to[- ]have|optional|a plus|bonus|advantage|mile widzian|atutem|желател|будет плюсом/i.test(s)) return 'preferred';
    if (/\brequire(?:s|d|ments)?\b|mandatory|must|essential|minimum qualifications|wymaga|обязател|требован|требуется/i.test(s)) return 'required';
    return '';
  }
  function durationLabel(raw) {
    const value = raw.replace(/^(?:at least|minimum|min\.?|co najmniej|не менее|от) /i,'at least ')
      .replace(/^over /i,'over ').replace(/\s*(?:to|до)\s*/i,'–')
      .replace(/\s*(?:years?|yrs?|lata?|лет|года?)$/i,'');
    return value + (/^(?:at least |over )?1\+?$/.test(value) ? ' year' : ' years');
  }
  const years = /(?<![\d.,])(?:at least |minimum |min\.? |over |от |не менее |co najmniej )?\d{1,2}(?:\s*(?:[-–—]|to|до)\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?|lat(?:a)?|лет|год[а]?)(?!\p{L})/giu;
  return text => {
    const out = {stack:[],experience:[],languages:[]};
    const seen = new Set();
    function add(key, name, kind, source) {
      const value = name + ' · ' + (kind || 'unspecified');
      if (!seen.has(value)) out[key].push({value,source});
      seen.add(value);
    }
    let section = '';
    for (const raw of text.split(/\r?\n|(?<=[.!?])\s+(?=[\p{Lu}•-])/u)) {
      const source = raw.trim();
      if (!source) continue;
      const line = source.replace(/^[-•*]\s*/,'');
      if (/^(?:nice[- ]to[- ]haves?|preferred qualifications)\s*(?:\(not required\))?\s*:?$/i.test(line)) {
        section = 'preferred';
        continue;
      }
      if (/^(?:(?:core|key|minimum|essential|technical|basic|job|mandatory) (?:requirements|qualifications)|what you(?:’|')ll need|must[- ]haves?|required skills|обязательные требования|wymagania konieczne)\s*:?$/i.test(line)) {
        section = 'required';
        continue;
      }
      if (/^(?:requirements|qualifications|minimum qualifications|preferred qualifications|must[- ]haves?|nice[- ]to[- ]haves?|optional|wymagania|mile widziane|требования|желательно|будет плюсом|обязательно)\s*:?$/i.test(line)) {
        section = status(line);
        continue;
      }
      if (/^(?:about us|additional|why join .+|responsibilities|benefits|what we offer|our stack|tech stack|o nas|oferujemy|обязанности|мы предлагаем)\s*:?$/i.test(line)) section = '';
      for (const part of line.split(/[;•]|\s+(?:but|но|ale|and(?=\s+(?:\d+\+?\s+years|(?:english|german|polish|french|spanish|italian|dutch|russian|ukrainian)\s*(?:[(:-]\s*)?[abc][12])))\s+|,\s*(?=[^,]*?(?:required|preferred|optional|mandatory|a plus|nice.to.have|[abc][12]\b|\d+\+? years))/i)) {
        const kind = status(part) || (line.includes(':') ? status(line.split(':')[0]) : '') || section;
        const skills = tech.filter(([,re]) => re.test(part)).map(([name]) => name);
        for (const name of skills) {
          const example = source.match(/\b(?:such as|for example|e\.g\.|including tools like|tools like|например|np\.)\s*(.*)/iu);
          const isExample = example && tech.find(([label])=>label===name)[1].test(example[1]);
          add('stack',name,isExample ? 'examples' : kind,source);
        }
        const level = part.match(/\b[abc][12]\b\+?(?:\s*[/–-]\s*[abc][12]\b\+?)?/i)?.[0].toUpperCase() ||
          (/native (?:speaker|level|english|german|polish)|родной/i.test(part) ? 'native' : /fluen|biegł|свободн/i.test(part) ? 'fluent' : '');
        for (const [name,re] of languages) {
          if (re.test(part) && (level || !/(?:market|company|citizen|office|рынке|компания)/i.test(part))) {
            add('languages',[name,level].filter(Boolean).join(' '),kind,source);
          }
        }
        if (/our company|on the market|in business|we have|for the (?:past|last)|founded|na rynku|на рынке|компани[яи]|years old/i.test(part)) continue;
        if (!skills.length && !/experience|development|engineering|doświadczeni|опыт/i.test(part)) continue;
        for (const m of part.matchAll(years)) {
          const duration = durationLabel(m[0]);
          add('experience',[duration,...skills].join(' · '),kind,source);
        }
      }
    }
    const explicit = new Set(out.stack.filter(r=>!r.value.endsWith('unspecified')).map(r=>r.value.split(' · ')[0]));
    out.stack=out.stack.filter(r=>!r.value.endsWith('unspecified') || !explicit.has(r.value.split(' · ')[0]));
    return out;
  };
})();
