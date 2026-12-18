// Named configurations are shared across tabs. The selected ID belongs to one tab.
const JobLensProfiles = (defaults,load,save,apply) => {
  const key='job-lens:profiles:v1', tabKey='job-lens:active:v1';
  const shared=new Set(['panelPosition','fxUSD','fxEUR','fxGBP','hoursMonth']);
  const colors=['#64748b','#1769ba','#008268','#873fc0','#c16613','#aa4067'];
  const settings = input => Object.fromEntries(Object.entries(defaults).map(([k,v])=>
    [k,typeof input?.[k]===typeof v ? input[k] : v]));
  function builtins(base) {
    const preset=(id,name,i,priorityList,excludeTechList,profileHighlightList,relatedWords)=>({
      id,name,color:colors[i],values:{...base, profileTitles:name, priorityList,excludeTechList,
        excludeTech:!!excludeTechList,profileHighlightList,relatedWords,
        highlightKeywords:false,highlightKeywordsList:'',excludeKeywords:false,excludeKeywordsList:''}
    });
    return [
      {id:'main',name:'Main',color:colors[0],values:base},
      preset('frontend','Frontend',1,'React, TypeScript, Next.js','Angular, Vue, PHP','Design System, UI, Performance','Frontend, React, TypeScript, Next.js'),
      preset('fullstack','Full Stack',2,'React, Node.js, TypeScript','Java, .NET, PHP','NestJS, PostgreSQL, AWS','Fullstack, React, Node.js'),
      preset('ai','AI Engineer',3,'LLM, RAG, Python','','Agents, Embeddings, OpenAI','AI Engineer, AI Developer, Machine Learning, LLM, GenAI, RAG')
    ];
  }
  function read() {
    const list=load(key,null);
    if (!Array.isArray(list) || list[0]?.id!=='main' || !list.every(row=>
      typeof row?.id==='string' && typeof row.name==='string' && /^#[0-9a-f]{6}$/i.test(row.color) && row.values)) return null;
    if (list[0].name==='\u041e\u0441\u043d\u043e\u0432\u043d\u043e\u0439') list[0].name='Main';
    return list;
  }
  let rows=read();
  if (!rows) {rows=builtins(settings(load('job-lens:v1',{}))); save(key,rows);}
  let id;
  try { id=sessionStorage.getItem(tabKey); } catch {}
  const current=()=>rows.find(row=>row.id===id) || rows[0];
  id=current().id;
  // Adopt the active profile's previous simple settings once. Advanced profiles
  // can subsequently change without replacing the simple filters or tab mode.
  const simpleKey='job-lens:simple:v1', modeKey='job-lens:mode:v1';
  const simpleFields=Object.keys(defaults).filter(k=>k.startsWith('simple'));
  function simpleValues(source) {
    const safe=settings(source);
    return Object.fromEntries(simpleFields.map(k=>[k,safe[k]]));
  }
  const savedSimple=load(simpleKey,null);
  let simple=simpleValues(savedSimple || current().values);
  if (!savedSimple && simpleFields.length) save(simpleKey,simple);
  let mode=simple.simpleMode;
  try {
    const selected=sessionStorage.getItem(modeKey);
    if (selected==='true' || selected==='false') mode=selected==='true';
    else if (simpleFields.length) sessionStorage.setItem(modeKey,String(mode));
  } catch {}
  function values() {
    const row=current();
    const values=settings(row.values);
    // Migrate built-in profiles lazily. An intentionally empty field stays empty.
    if (typeof row.values.profileTitles!=='string') {
      values.profileTitles=({frontend:'Frontend',fullstack:'Full Stack',ai:'AI Engineer'})[row.id] || '';
    }
    for (const k of shared) values[k]=rows[0].values[k] ?? defaults[k];
    if (simpleFields.length) Object.assign(values,simple,{simpleMode:mode});
    return values;
  }
  function persist() {
    save(key,rows);
    if (id==='main') save('job-lens:v1',rows[0].values);
  }
  function activate(next) {
    id=next;
    try { sessionStorage.setItem(tabKey,id); } catch {}
    apply(values());
    return '';
  }
  function sync() {
    rows=read() || rows;
    if (current().id!==id) id='main';
  }
  function validate(name) {
    if (!name.trim()) return 'Enter a profile name.';
    if (name.trim().length>40) return 'Use up to 40 characters.';
    if (rows.some(row=>row.name.toLowerCase()===name.trim().toLowerCase())) return 'This profile name is already in use.';
    return '';
  }
  return {
    key,simpleKey,values,current,list:()=>rows,
    reset(remote) {
      id='main';
      simple=simpleValues(defaults);
      mode=simple.simpleMode;
      if (simpleFields.length) sessionStorage.setItem(modeKey,String(mode));
      rows=(remote && read()) || builtins({...defaults});
      if (!remote) persist();
      return values();
    },
    refresh(){
      sync();
      simple=simpleValues(load(simpleKey,simple));
      activate(id);
    },
    change(field,value) {
      if (simpleFields.includes(field)) {
        simple=simpleValues(load(simpleKey,simple));
        simple[field]=value;
        if (field==='simpleMode') {
          mode=value;
          try { sessionStorage.setItem(modeKey,String(mode)); } catch {}
        }
        save(simpleKey,simple);
        return;
      }
      const prior=id;
      sync();
      if (prior!==id) return activate(id);
      const row=shared.has(field)?rows[0]:current();
      row.values[field]=value;
      persist();
    },
    select(next) {
      sync();
      if (!rows.some(row=>row.id===next)) return 'This profile no longer exists.';
      return activate(next);
    },
    create(name,copy=false) {
      sync();
      const error=validate(name);
      if (error) return error;
      const next=crypto.randomUUID();
      rows.push({id:next,name:name.trim(),color:colors[1+(rows.length-1)%(colors.length-1)],
        values:copy?values():{...defaults,relatedWords:''}});
      persist();
      return activate(next);
    },
    rename(name) {
      sync();
      if (id==='main') return 'The main profile cannot be renamed.';
      if (name.trim()===current().name) return '';
      const error=validate(name);
      if (error) return error;
      current().name=name.trim();
      persist();
      return activate(id);
    },
    remove() {
      sync();
      if (id==='main') return 'The main profile cannot be deleted.';
      rows=rows.filter(row=>row.id!==id);
      persist();
      return activate('main');
    }
  };
};
