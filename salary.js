const JobLensSalary = (() => {
  'use strict';
  const unit = '(usd|eur|gbp|pln|zł|[$€£])';
  const number = '(\\d{1,3}(?:[ ,.\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
  const amount = '(?:' + unit + '\\s*)?' + number + '(?:\\s*(k))?(?:\\s*' + unit + ')?';
  const period = '\\s*(?:(?:net|netto|gross|brutto)\\s*)?(?:/\\s*|(?:per|a)\\s+)?' +
    '(yr|yrs|years?|yearly|annual(?:ly)?|annum|rok|rocznie|mo|mos|months?|monthly|mies|miesiąc|miesięcznie|h|hrs?|hours?|hourly|godz)(?!\\p{L})';
  const pattern = new RegExp('(?<![\\p{L}\\d.,])' + amount +
    '(?:' + period + ')?\\s*(?:[-–—]|to|do)\\s*' + amount + period +
    '|(?<![\\p{L}\\d.,])' + amount + period, 'giu');
  const labels = {year:'yr', month:'mo', hour:'hr'};
  const parsePeriod = p => /^(h|godz)/i.test(p) ? 'hour' : /^m/i.test(p) ? 'month' : 'year';
  const numeric = s => Number(String(s).replace(',', '.'));
  const positive = n => Number.isFinite(n) && n > 0;
  const money = (s,k) => numeric(s.replace(/\s|[.,](?=\d{3})/g,'')) * (k ? 1000 : 1);
  const benefits = /benefit|allowance|budget|bonus|stipend|reimbursement|wellness|training|equipment|insurance|credit|learning|pension|relocation|subsidy|perks?|budżet|premia/i;
  return (text, prefs) => {
    for (const match of text.matchAll(pattern)) {
      const [original,a,lo,k,b,p,c,hi,l,d,q,e,single,m,f,r] = match;
      const before = text.slice(Math.max(0,match.index-80),match.index).split(/[\n;•]|\.\s/).pop();
      const after = text.slice(match.index+original.length,match.index+original.length+45);
      if (benefits.test(before.split(/salary|base pay|wynagrodzenie/i).pop()) ||
          benefits.test(after.match(/^\s*(?:(?:for|in|of|towards?|annual|monthly|professional|development|home|office)\s+){0,3}\p{L}+/iu)?.[0] || '')) continue;
      const units = [a,b,c,d,e,f].filter(Boolean).map(u =>
        ({'$':'USD','€':'EUR','£':'GBP','ZŁ':'PLN'}[u.toUpperCase()] || u.toUpperCase()));
      const source = units[0], from = parsePeriod(q || r);
      if (!source || units.some(u => u !== source) || (p && parsePeriod(p) !== from)) continue;
      const values = single ? [money(single,m)] : [money(lo,k || (l && numeric(lo) < 1000)),money(hi,l)];
      if (!values.every(positive) || values[0] > values[1]) continue;
      if (!prefs.convertSalary) return {original, converted:''};
      const {targetCurrency:target, targetPeriod:to} = prefs;
      const rate = u => u === 'PLN' || source === target ? 1 : numeric(prefs['fx'+u]);
      const missing = [source,target].filter(u => !positive(rate(u)));
      if (missing.length) return {original, converted:'Enter the PLN exchange rate for ' + missing.join(', ')};
      const hours = numeric(prefs.hoursMonth);
      if ((from === 'hour') !== (to === 'hour') && !positive(hours))
        return {original, converted:'Enter hours per month'};
      const perMonth = {month:1, year:1/12, hour:hours};
      const factor = rate(source) / rate(target) * (from === to ? 1 : perMonth[from] / perMonth[to]);
      if (!positive(factor)) return {original, converted:''};
      const fmt = new Intl.NumberFormat('en-US', {maximumFractionDigits:to === 'hour' ? 2 : 0});
      const range = values.map(v => fmt.format(v * factor)).join('–');
      return {original, converted:'≈ ' + range + ' ' + target + '/' + labels[to]};
    }
    return null;
  };
})();
