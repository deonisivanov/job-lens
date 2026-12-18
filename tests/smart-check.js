const s = JobLensSmart;
const tests = [
 ['experienceAbove',false,'we have been around for 20+ years',4],
 ['salaryBelow',false,'wellness benefit PLN 250/month',10000,'PLN','month'],
 ['salaryBelow',true,'$90k – $120k/yr',121000,'USD','year'],
 ['salaryBelow',false,'$90k – $120k/yr',120000,'USD','year'],
 ['salaryBelow',true,'10 000 - 15 000 PLN / month',181000,'PLN','year'],
 ['salaryBelow',true,'€60,000 per year',5100,'EUR','month'],
 ['salaryBelow',false,'€60,000 per year',61000,'USD','year'],
 ['salaryBelow',false,'£35/hr',4000,'GBP','month'],
 ['salaryBelow',true,'£35/hr',36,'GBP','hour'],
 ['salaryBelow',false,'100-200 per hour',300,'PLN','hour'],
 ['experienceAbove',true,'5+ years of experience',4],
 ['experienceAbove',false,'3-5 years of experience',3],
 ['experienceAbove',false,'up to 6 years experience',4],
 ['languageRequired',true,'fluent deutsch',['german']],
 ['languageRequired',true,'polski b2',['polish']],
 ['languageRequired',false,'english is not required',['english']],
 ['agency',false,'software inc','no agencies please'],
 ['agency',true,'example','for our client in paris'],
 ['technology',false,'javascript',['java']],
 ['technology',true,'c++ dev',['c++']],
 ['technology',true,'asp .net core',['.net']],
 ['technology',false,'c++ dev',['c']]
];
for (const alias of ['fullstack','Full Stack','FULL-STACK','Full‑Stack','Full – Stack','full_stack','Full\u00a0Stack','Full\u200bStack']) {
  for (const word of ['Full Stack','Fullstack','FULL-STACK']) tests.push(['technology',true,'JavaScript '+alias+' Engineer',[word]]);
}
tests.push(['technology',false,'NotFullstacking',['Full Stack']],
  ['technology',false,'Java Script Engineer',['Java']],['technology',true,'front-end',['Frontend']],
  ['technology',true,'AI Engineer',['ai-engineer']],['technology',true,'NodeJS',['Node.js']]);
for(const [fn,expected,...args] of tests) if(s[fn](...args)!==expected) throw Error(fn+' '+args);
console.log(tests.length+' passed');
