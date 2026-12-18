// cat smart.js tests/roles-check.js | node
const cases = [
  ['Frontend', ['FRONTEND', 'Front End', 'Front-End', 'front – end'], ['Backend', 'Fullstack']],
  ['Full Stack', ['Fullstack', 'Full StackDeveloper', 'FULL STACK', 'Full‑Stack', 'full – stack', 'JavaScript Full-stack Engineer'], ['NotFullstacking', 'Frontend']],
  ['Back-end', ['Backend', 'Back End', 'BACK-END', 'Back — End'], ['Frontend']],
  ['AI Native Engineer', ['AINativeEngineer', 'AI Native Engineer', 'AI-Native Engineer', 'ai – native engineer'], ['AI Researcher']],
  ['AI Engineer', ['AI Engineer', 'AI-Native Engineer'], ['Retail Engineer']],
  ['React', ['Front-End Developer','Front-EndEngineer','ReactDeveloper','ReactJSDeveloper'], ['Backend']],
  ['React.js', ['Front-End Developer','Front-EndEngineer','ReactDeveloper','ReactJSDeveloper'], ['Backend']],
  ['AI', ['AI Engineer'], ['Retail', 'Retail Developer']]
];
let checks = 0;
for (const [word, accepted, rejected] of cases) {
  for (const title of [...accepted, ...rejected]) {
    const expected = accepted.includes(title);
    if (JobLensSmart.role(title, [word]) !== expected) throw Error(word + ' / ' + title + ' expected ' + expected);
    checks++;
  }
}
if (JobLensSmart.technology('Frontend', ['React']) !== false) throw Error('Role aliases leaked into technology matching');
console.log((checks + 1) + ' role checks passed');
