// Render a single, removable strip. Never rewrite LinkedIn's title or status nodes.
const JobLensCards = (prefs, journal, load, save, refresh) => {
  const tech = [
    ['React Native','react native'],['React','react','reactjs','react.js'],['TypeScript','typescript','ts'],
    ['Node.js','node.js','nodejs','node js'],['Next.js','next.js','nextjs'],['JavaScript','javascript'],
    ['Vue','vue','vue.js','vuejs'],['Angular','angular'],['Svelte','svelte'],['GraphQL','graphql'],
    ['Python','python'],['Java','java'],['C#','c#'],['.NET','.net'],['C++','c++'],['Go','golang'],
    ['PHP','php'],['Rust','rust'],['AWS','aws'],['Azure','azure'],['Docker','docker'],['Kubernetes','kubernetes','k8s'],
    ['PostgreSQL','postgres','postgresql'],['AI','ai','genai','llm','llms'],['Figma','figma']
  ];
  const date = new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  const cache = new WeakMap();
  const key = id => 'job-lens:marks:v1:'+id;
  function keywords(text) {
    return [...new Set(text.split(/[,\n]/).map(s=>s.trim()).filter(Boolean))];
  }
  function decorate(card,c) {
    const p=prefs, h=journal.read(c);
    const marks=c.id && (p.customLabels || p.quickActions) ? load(key(c.id),{}) : {};
    const host=card.querySelector('[componentkey^="job-card-component-ref-"]') || card;
    let strip=host.querySelector(':scope > [data-jl-extras]');
    const signature=JSON.stringify([c.id,c.title,c.company,c.pay,c.fresh,h,marks,p]);
    if (strip && cache.get(strip)===signature) return strip;
    const items=[];
    function tag(text,tone,action,help) {
      const item=document.createElement(action?'button':'span');
      item.textContent=text;
      item.className='jl-'+tone;
      if (help) item.title=help;
      if (action) {
        item.type='button';
        item.dataset.action=action;
        item.setAttribute('aria-label',help);
      }
      items.push(item);
      return item;
    }
    const text=c.title+'\n'+c.desc;
    if (p.freshJobs && c.fresh) tag('Under 24h','fresh',null,'Posted less than 24 hours ago');
    if (p.salaryHighlight || p.convertSalary) {
      const price=JobLensSalary(c.pay,p);
      if (price) {
        if (p.salaryHighlight) tag(price.original.toUpperCase().replace(/\/(YR|HR|MO)/g,s=>s.toLowerCase()),'pay');
        if (price.converted) tag(price.converted,price.converted.startsWith('≈')?'pay':'note',null,price.original);
      }
    }
    if (p.negativeKeywords) for (const word of keywords(p.negativeKeywordsList)) {
      if (JobLensSmart.technology(text,[word.toLowerCase()])) tag('! '+word,'warn',null,'Flagged keyword');
    }
    const priorities=keywords(p.priorityList).filter(word=>JobLensSmart.technology(text,[word.toLowerCase()]));
    for (const word of priorities) tag('★ '+word,'priority',null,'Priority for this profile');
    if (p.techBadges) {
      const hits=tech.filter(([name,...terms])=>!priorities.some(w=>w.toLowerCase()===name.toLowerCase()) && (JobLensSmart.technology(text,terms) ||
        (name==='Go' && /\bgo (?:engineer|developer)|\(go[ /,)]/i.test(c.title))));
      hits.slice(0,5).forEach(([name])=>tag(name,['React','React Native','TypeScript','Angular','Vue'].includes(name)?'blue':'purple'));
      if (hits.length>5) tag('+'+(hits.length-5),'note',null,hits.slice(5).map(x=>x[0]).join(', '));
    }
    if (p.firstSeen && h.first) tag('First seen '+date.format(h.first),'note',null,new Date(h.first).toLocaleString('en-GB'));
    if (p.repostCount && h.reposts) tag('Reposts: '+h.reposts,'note',null,'Distinct job IDs marked Reposted for this role, company and location');
    if (p.companyHistory && h.seen) tag('Jobs: '+h.seen+' · Applications: '+h.applied,'note',null,'Only jobs seen by Job Lens');
    if (h.interview && p.companyHistory) tag('Interviewed','purple');
    if (c.id && p.customLabels) {
      for (const label of Array.isArray(marks.labels) ? marks.labels : []) tag(label,'label');
      tag(marks.labels?.length?'Labels…':'+ Label','action','labels','Edit labels');
    }
    if (p.quickActions && c.id) {
      tag(marks.star?'★':'☆','star','star',marks.star?'Remove star':'Star this job').setAttribute('aria-pressed',String(!!marks.star));
      tag('Link','action','copy','Copy job link');
      if (c.company) tag(h.interview?'✓ Interview':'+ Interview','action','interview','Toggle interview status for this company');
    }
    if (!items.length) { strip?.remove(); return null; }
    if (!strip) {
      strip=document.createElement('div');
      strip.dataset.jlExtras='';
      host.append(strip);
    }
    cache.set(strip,signature);
    strip.replaceChildren(...items);
    for (const type of ['pointerdown','mousedown','keydown','keyup']) {
      strip['on'+type]=e=>{ if (e.target.closest('button')) e.stopPropagation(); };
    }
    strip.onclick=async e=>{
      const button=e.target.closest('button');
      if (!button) return;
      e.preventDefault(); e.stopPropagation();
      const action=button.dataset.action;
      if (action==='copy') {
        const url='https://www.linkedin.com/jobs/view/'+encodeURIComponent(c.id)+'/';
        try {
          await navigator.clipboard.writeText(url);
          button.textContent='Copied';
          setTimeout(()=>button.textContent='Link',1400);
        } catch { window.prompt('Copy this link',url); }
        return;
      }
      if (action==='interview') journal.toggleInterview(c);
      else {
        const data=load(key(c.id),{});
        if (action==='star') data.star=!data.star;
        if (action==='labels') {
          const value=window.prompt('Separate labels with commas. Leave blank to remove all labels.',(data.labels || []).join(', '));
          if (value===null) return;
          data.labels=keywords(value);
        }
        save(key(c.id),data);
      }
      refresh();
      strip.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
    };
    return strip;
  }
  const css=`
    [data-jl-extras]{display:flex!important;flex-wrap:wrap!important;gap:4px!important;align-items:center;
      padding:0 12px 9px 14px;max-width:100%;box-sizing:border-box;min-width:0}
    [data-jl-extras]>span,[data-jl-extras]>button{font:550 11px/16px system-ui!important;
      border-radius:6px;padding:2px 6px;max-width:100%;overflow-wrap:anywhere;white-space:normal;
      box-sizing:border-box;letter-spacing:normal;color:#455972;background:#edf2f6}
    [data-jl-extras] .jl-priority{background:#123d61;color:white}
    [data-jl-extras] .jl-blue{background:#e2f1ff;color:#09569e}
    [data-jl-extras] .jl-purple{background:#eee9ff;color:#583997}
    [data-jl-extras] .jl-warn{background:#ffebe7;color:#9e291c}
    [data-jl-extras] .jl-label{background:#fff0c8;color:#825300}
    [data-jl-extras] .jl-fresh,[data-jl-extras] .jl-pay{background:#daf6ea;color:#00664d}
    [data-jl-extras]>button{border:1px solid #c7d7e3;cursor:pointer;background:white;color:#1c526b}
    [data-jl-extras] .jl-star{font:700 15px/16px system-ui!important;color:#956100}
    [data-jl-extras]>button:hover,[data-jl-extras]>button:focus-visible{background:#e4f0fa;border-color:#5280a8}
  `;
  return {decorate,css};
};
