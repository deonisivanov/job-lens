// Excerpts preserve negations and qualifications. The source always comes from
// the description, even when the visible excerpt needs shortening.
const JobLensConditions = (() => {
  const compensation = /\b(?:competitive (?:pay|salary|compensation)|stock (?:options?|grants?)|RSUs?|ESOP|bonuses?|incentive pay|profit[- ]sharing|equity (?:package|grants?|options?|awards?|component|plan|compensation)|(?:plus|offer|with|and|company) equity)\b|(?:^|[+•])\s*equity\b|premi[aeęi]|udziały|бонус|преми[яию]|опцион/iu;
  const amount = /(?:[$£€]\s*\d|(?:USD|EUR|GBP|PLN)\s*\d|\d[\d., ]*[kк]?\s*(?:USD|EUR|GBP|PLN|zł|[$£€₽]|руб))/iu;
  const rate = /salary|compensation|base pay|pay range|hourly|daily rate|remuneration|wynagrodzeni|stawka|gross|netto|brutto|зарплат|оклад|ставка|оплат[аы]/iu;
  const perk = /budget|allowance|stipend|reimbursement|training|benefit|budżet|бюджет/iu;
  const contract = /\b(?:uop|umow[ayę]\s+(?:o pracę|zlecenie|o dzieło)|employment (?:agreement|contract)|(?:independent |fixed[- ]term |permanent )?contract(?:or|ual)?|full[- ]time|part[- ]time|freelanc(?:e|er)|temporary employment|permanent (?:position|role))(?!\p{L})|\bb2b\b(?!\s+(?:saas|software|products?|platform|sales|marketing|solutions?|customers?|clients?|companies|marketplace|business|experience|startup|company|industry|sector|space|environment|applications?|services?))|трудовой договор|самозанят|полная занятость|частичная занятость|договор гпх/iu;
  const hours = /\b(?:time[- ]?zones?|overlap|core hours|flexible (?:working )?hours|working hours|on[- ]call|(?:night|day|rotating|weekend|evening) shifts?|[0-9]{1,2}\s*(?:h(?:ours?|rs?)?)\s*(?:per|a|\/)\s*(?:day|week|month)|(?:UTC|GMT|CET|CEST|PST|EST|PDT|EDT|EET|EEST)|\d{1,2}(?::\d\d)?\s*(?:am|pm)?\s*(?:to|[-–])\s*\d{1,2}(?::\d\d|\s*(?:am|pm)))\b|godziny pracy|stref[ay] czasow|praca zmianowa|godzin (?:tygodniowo|dziennie)|график|часов(?:ой пояс| в (?:неделю|день))|дежурств|сменный/iu;
  const location = /\b(?:remote(?:ly)?|hybrid|on[- ]?site|work from (?:home|anywhere)|(?:must|should|need to|have to) (?:be based|reside|live|be located|be eligible)|(?:candidates?|applicants?) (?:based |located )?(?:in|from|within)|work (?:permit|authori[sz]ation)|right to work|(?:visa|work permit) sponsorship|(?:EU|US|UK|EEA|Poland|Europe) only|office (?:visits?|attendance)|days? (?:a week )?in (?:the )?office)\b|zdaln|hybrydow|prawo do pracy|na terenie Polski|удал[её]н|гибрид|посещать офис|право на работу|прожива[тьн]/iu;
  const benefits = /\b(?:PTO|paid (?:time off|leave|vacation|holidays?|sick)|(?:annual|parental|sick|maternity|paternity) leave|vacation days?|days (?:off|of holiday)|(?:health|medical|dental|life|vision) (?:insurance|coverage|care|plan)|healthcare|multisport|gym (?:membership|pass)|pension|401k|(?:learning|training|education|development|wellness|home office) budget|stipend|allowance|relocation (?:package|assistance|support)|prywatna opieka|ubezpieczenie|urlop|karta sportowa)\b|оплачиваемый отпуск|дмс|страховк|медицинская страхов|бюджет на обучение|спортзал/iu;
  const process = /\b(?:interviews?|recruit(?:ment|ing) (?:stages?|process|steps)|hiring (?:process|stages?|steps)|screening (?:call|interview)|live coding|(?:technical|coding) (?:task|challenge|assessment|test)|take[- ]home|call with (?:our |the )?(?:recruiter|hiring manager|HR)|rozmow[ay] (?:techniczna|rekrutacyjna)|zadanie (?:techniczne|rekrutacyjne))\b|собеседован|интервью|этапы отбора|тестовое задание/iu;
  const patterns = {compensation, contract, hours, location, benefits, process};

  function excerpt(source, index) {
    if (source.length <= 110) return source;
    const start = Math.min(Math.max(0, index - 34), source.length - 108);
    const end = start + 108;
    return (start ? '…' : '') + source.slice(start, end).trim() + (end < source.length ? '…' : '');
  }

  return text => {
    const result = Object.fromEntries(Object.keys(patterns).map(k => [k, []]));
    const lines = String(text || '').split(/[\r\n•]+|(?<=[.!?])\s+(?=[\p{Lu}\d$€£])/u);
    for (const raw of lines) {
      const source = raw.trim();
      if (!source || /^(?:(?:our |the )?(?:hiring|recruitment|interview) process|compensation|benefits|location|hours|interviews?|equity|bonus)\s*:?$/i.test(source)) continue;
      for (const [key, pattern] of Object.entries(patterns)) {
        const bucket = result[key];
        if (bucket.length >= 5) continue;
        let index = source.search(pattern);
        if (key === 'compensation' && amount.test(source)) {
          const salary = JobLensSalary(source, {convertSalary:false});
          const standalone = /^(?:[-– ]*|(?:B2B|UoP)\s*:?\s*)(?:[$€£]|\d|USD|GBP|PLN|EUR)/i.test(source);
          if (salary || (rate.test(source) || standalone) && !perk.test(source)) {
            index = salary ? source.indexOf(salary.original) : source.search(amount);
          }
        }
        if (index < 0) continue;
        const value = excerpt(source, index);
        if (!bucket.some(item => item.value === value)) bucket.push({value, source});
      }
    }
    return result;
  };
})();
