const JobLensSmart = (() => {
  'use strict';
  const unit = '(?:usd|eur|pln|gbp|zł|[$€£])';
  const amount = '(?:\\d{1,3}(?:[ ,.\\u00a0]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?\\s*k?';
  const rate = new RegExp(
    '(?<![\\p{L}\\d.,])(' + unit + ')?\\s*(' + amount + ')\\s*(' + unit + ')?' +
    '(?:\\s*(?:[-–—]|to|do)\\s*(' + unit + ')?\\s*(' + amount + ')\\s*(' + unit + ')?)?' +
    '\\s*(?:net(?:to)?|gross|brutto)?\\s*(?:/|per\\s+|a\\s+)?\\s*' +
    '(years?|yearly|yrs?|annually|annual|annum|rok|rocznie|months?|monthly|mos?|miesiąc|miesięcznie|mies|hours?|hourly|hrs?|h|godz)(?!\\p{L})', 'giu');
  function salaryBelow(text, min, currency, period) {
    const limits = [];
    for (const match of text.toLowerCase().matchAll(rate)) {
      const [, a, lo, b, c, hi, d, suffix] = match;
      const line = text.slice(text.lastIndexOf('\n', match.index-1)+1,match.index);
      if (/benefit|allowance|budget|bonus|stipend|reimbursement|wellness|training|equipment|insurance|credit/i.test(line.slice(-75))) continue;
      if (!hi && /(?:from|starting at|minimum|at least|od)\s*$/i.test(text.slice(0, match.index))) continue;
      const units = [a,b,c,d].filter(Boolean).map(u => ({'$':'usd','€':'eur','£':'gbp','zł':'pln'}[u] || u));
      if (!units.length || units.some(u => u !== currency.toLowerCase())) continue;
      const source = /^(h|godz)/.test(suffix) ? 'hour' : /^m/.test(suffix) ? 'month' : 'year';
      if ((source === 'hour') !== (period === 'hour')) continue;
      const value = (hi || lo).replace(/\s|[.,](?=\d{3})|k/g,'').replace(',','.');
      const factor = source === period ? 1 : source === 'year' ? 1/12 : 12;
      limits.push(Number(value) * (/k$/.test(hi || lo) ? 1000 : 1) * factor);
    }
    return limits.length > 0 && Math.max(...limits) < min;
  }

  const optional = /not (?:required|necessary|mandatory)|optional|nice.to.have|preferred|bonus|advantage|a plus|mile widziane|atutem|необязательно/;
  function experienceAbove(text, max) {
    return text.split(/[;•\n]|[.!?]\s/).some(line => {
      if (optional.test(line) || /up to|at most|maximum/.test(line)) return false;
      const pattern = /\b(\d{1,2})\s*(\+|[-–—]\s*\d+|to \d+)?\s*(?:years?|yrs?|lat(?:a)?|лет|года?)(?!\p{L})/gu;
      for (const match of line.matchAll(pattern)) {
        const near = line.slice(Math.max(0,match.index-45), match.index+match[0].length+45);
        if (/been around|in business|founded|our company|our history|on the market|we have|for the past/.test(near)) continue;
        if (+match[1] > max && ( /experience|minimum|at least|required|working with|of development|doświadczeni|опыт/.test(near))) return true;
      }
      return false;
    });
  }

  // Normalize both sides without stripping meaningful punctuation in .NET, C# or C++.
  function canonical(s) {
    return s.normalize('NFKC').toLowerCase().replace(/[\u00ad\u200b\u2060]/g,'')
      .replace(/[\p{Dash_Punctuation}\u2212_\s]+/gu,' ').trim()
      .replace(/\b(front ?end|back ?end|full ?stack|react(?:\.?js)?)(engineer|developer|architect|specialist)\b/g,'$1 $2')
      .replace(/\bc ?sharp\b|\bc ?♯|\bc #/g,'c#')
      .replace(/\b(full stack|front end|back end|java script|type script|dev ops)\b/g,
        pair=>pair.replace(' ',''))
      .replace(/\ba[. ]?i\.? *(native *)?(engineer|developer|architect|specialist|engineering)\b/g,
        (_,native,role)=>'ai '+(native?'native ':'')+role)
      .replace(/\ba[. ]?i\.? *native\b/g,'ai native')
      .replace(/\ba[. ]i\b\.?/g,'ai')
      .replace(/\b(react|vue)\.?js\b/g,'$1')
      .replace(/\b(node|next|nest)[. ]?js\b/g,'$1.js');
  }
  function technology(text, words) {
    if (!words.length) return false;
    const value=canonical(text);
    return words.some(word => {
      const term=canonical(word);
      if (!term) return false;
      const pattern=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,' *');
      return new RegExp('(?<![\\p{L}\\d_])'+pattern+'(?![\\p{L}\\d_+#])','u').test(value);
    });
  }
  // Broaden positive job-title matches only. A role is not evidence of a technology.
  function role(title,words) {
    if (!words.length) return false;
    const terms=words.map(canonical);
    if (terms.includes('react')) terms.push('frontend');
    if (terms.includes('ai engineer')) terms.push('ai native engineer');
    return technology(title,terms);
  }
  const languages = [
    ['polish','polski','polskiego','польский','польского','pl'],
    ['german','deutsch','niemiecki','niemieckiego','немецкий','немецкого','de'],
    ['english','angielski','angielskiego','английский','английского','en']
  ];
  function languageRequired(text, words) {
    const aliases = words.flatMap(word => languages.find(group => group.includes(word))?.slice(0,-1) || [word]);
    return text.split(/[;•\n,]|[.!?]\s/).some(line => !optional.test(line) &&
      /required|mandatory|must|fluen|proficien|native|[abc][12]\b|wymagan|biegł|обязател/.test(line) &&
      technology(line, aliases));
  }
  function agency(company, text) {
    return /\b(recruitment|recruiting|staffing|headhunt(?:ers|ing)|talent solutions|personnel agency|hays|randstad|adecco|manpowergroup|michael page)\b/.test(company) ||
      /\b(?:on behalf of (?:our|a) client|for our client|dla naszego klienta|we are a (?:recruitment|staffing) agency)\b/.test(text);
  }
  return {salaryBelow, experienceAbove, languageRequired, agency, technology, canonical, role};
})();
