// cat salary.js tests/salary-check.js | node
const defaults = {convertSalary:true,targetCurrency:'PLN',targetPeriod:'month',hoursMonth:'160',fxUSD:'4',fxEUR:'4.2',fxGBP:'5'};
const cases = [
  ['50K EUR/yr - 70K EUR/yr','≈17500–24500PLN/mo'],
  ['$50/hr - $100/hr','≈32000–64000PLN/mo'],
  ['£25.50/hour','≈20400PLN/mo'],
  ['PLN 10 000 – 15 000 brutto miesięcznie','≈10000–15000PLN/mo'],
  ['$120,000 per year','≈40000PLN/mo'],
  ['€60–90k/yr','≈21000–31500PLN/mo'],
  ['100 zł/h','≈100PLN/hr',{hoursMonth:'',targetPeriod:'hour'}],
  ['16 000 PLN/month','≈25USD/hr',{targetCurrency:'USD',targetPeriod:'hour'}],
  ['€5000/month','≈63000USD/yr',{targetCurrency:'USD',targetPeriod:'year'}],
  ['€5000/month','Enter the PLN exchange rate',{fxEUR:''}],
  ['$50/hr','Enter hours per month',{hoursMonth:''}],
  ['USD 5000/month','',{convertSalary:false}],
  ['training budget $1000/year',null],
  ['€300/month for wellness',null],
  ['50K - 70K/year',null],
  ['US$1200',null],
  ['$40/hr - $100/month',null],
  ['USD 5000 - EUR 6000/month',null],
  ['5 years experience',null]
];
for (const [text, expected, prefs] of cases) {
  const result = JobLensSalary(text, {...defaults,...prefs});
  if (expected === null ? result !== null : result?.original !== text ||
      (expected.startsWith('Enter') ? !result.converted.startsWith(expected) : result.converted.replace(/[\s,]/g,'') !== expected))
    throw Error(text + ' => ' + JSON.stringify(result));
}
console.log(cases.length + ' salary checks passed');
