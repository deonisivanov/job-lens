{
  const check = (v, msg) => {if (!v) throw Error(msg);};
  const description = [
    'Salary: $100k–$150k/year with equity and 10% annual bonus.',
    'Remote within Poland only. Must have the right to work in Poland.',
    'Full-time on a B2B contract.',
    'We require 4 hours overlap with PST.',
    'Health insurance and 25 days off.',
    'Health insurance and 25 days off.',
    'Technical interview followed by live coding.'
  ].join('\n');
  const found = JobLensConditions(description);
  for (const [key,entries] of Object.entries(found)) {
    check(entries.length, key);
    check(entries.every(e => description.includes(e.source) && e.value.length <= 110), 'source '+key);
  }
  check(found.benefits.length === 1,'duplicate');
  const rateOnly = JobLensConditions('$50/hr - $100/hr');
  check(rateOnly.compensation.length && !rateOnly.hours.length,'hourly rate');
  const noisy = JobLensConditions('Our B2B SaaS platform.\nLearning budget: €1500/year.\nDiversity, equity and inclusion.');
  check(!noisy.contract.length && !noisy.compensation.length && noisy.benefits.length,'noise');
  const pl = JobLensConditions('Umowa o pracę. Wynagrodzenie 20 000 PLN brutto.\nPraca zdalna. Elastyczne godziny pracy.\nMultisport. Rozmowa techniczna.');
  const ru = JobLensConditions('Трудовой договор. Зарплата 300 000 руб.\nГибрид. График 5/2. ДМС. Собеседование.');
  for (const group of [pl,ru]) for (const [k,v] of Object.entries(group)) check(v.length, 'locale '+k);
  check(Object.values(JobLensConditions('')).every(a => !a.length), 'empty');
  console.log('Conditions checks passed');
}
{
  const c = JobLensConditions('US Timezone Overlap: 5h–6h daily PST\n💰 Competitive Pay in USD: Work globally, get paid globally.\n🌎 Fully Remote: Simply put, we trust you.\nContract\nRemote');
  if (c.hours.length !== 1 || c.location.length !== 2 || c.contract.length !== 1 || c.compensation.length !== 1) throw Error('LinkedIn');
}
