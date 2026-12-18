// Display only information from the active job. No network or persistent text storage.
const JobLensAnalysis = (() => {
  const fields = [
    ['stack','Tech stack','Technologies mentioned in the job description and how they are used.'],
    ['experience','Experience','Years of experience required, including experience with specific technologies.'],
    ['languages','Languages','Languages, proficiency levels and whether they are required.'],
    ['compensation','Pay','Salary, currency and additional compensation, if listed.'],
    ['contract','Contract','Contract and employment types, such as B2B or full-time.'],
    ['hours','Working hours','Schedule, time zones, required overlap and on-call shifts.'],
    ['location','Location','Remote and office work, residency restrictions and work permits.'],
    ['benefits','Benefits','Insurance, paid leave and other benefits.'],
    ['process','Hiring process','Interviews, assessments and other hiring steps.']
  ].map(([id,label,hint],i)=>({id,label,hint,key:'analyze'+id[0].toUpperCase()+id.slice(1),initial:i<6}));
  const defaults={analysisOn:true,analysisHideEmpty:false};
  for (const f of fields) defaults[f.key]=f.initial;

  const css=`
    #jl-analysis{display:block;box-sizing:border-box;width:100%;min-width:0;margin:6px 0 16px;
      border:1px solid #c9dfe2;background:#fff;color:#17364a;border-radius:13px;
      font:14px/1.45 system-ui;text-align:left;overflow:hidden;container-type:inline-size}
    #jl-analysis *{box-sizing:border-box;letter-spacing:normal;text-align:left;margin:0;padding:0;
      font:inherit;color:inherit;white-space:normal;overflow-wrap:anywhere}
    #jl-analysis summary{cursor:pointer;list-style:none;display:flex;align-items:baseline;gap:8px}
    #jl-analysis summary::-webkit-details-marker{display:none}
    #jl-analysis summary:focus-visible{outline:2px solid #0a8675;outline-offset:-2px}
    #jl-analysis>summary{padding:10px 15px;background:#eff8f6;align-items:center;color:#0b5b54;font-weight:650}
    #jl-analysis>summary small{font-size:12px;margin-left:auto;font-weight:500}
    #jl-analysis summary:after{content:'›';font:600 17px/1 system-ui;color:#407e7a;align-self:center}
    #jl-analysis[open]>summary:after,#jl-analysis details[open]>summary:after{transform:rotate(90deg)}
    #jl-analysis [data-field]{display:block;border-top:1px solid #e8eef1}
    #jl-analysis details>summary,#jl-analysis .jl-missing{padding:9px 15px;display:grid;align-items:start;
      grid-template-columns:128px minmax(0,1fr) 12px;gap:8px}
    #jl-analysis details>summary:hover{background:#f6fafb}
    #jl-analysis strong{font-weight:600;color:#193e59;font-size:13px}
    #jl-analysis .jl-missing span{font-size:13px;color:#697b89}
    #jl-analysis .jl-values{display:flex;flex-wrap:wrap;gap:4px 6px;font-size:13px}
    #jl-analysis .jl-values span{background:#eef4f9;padding:2px 6px;border-radius:5px}
    #jl-analysis [data-field=stack] .jl-values span{color:#154e8a;background:#e8f2ff}
    #jl-analysis [data-field=languages] .jl-values span,#jl-analysis [data-field=compensation] .jl-values span{color:#006550;background:#e4f6ee}
    #jl-analysis blockquote{margin:0 15px 9px;padding:4px 10px;border:0;border-left:3px solid #81c3b4;
      color:#425c6e;font-size:13px;background:#f8fbfc}
    #jl-analysis footer{display:block;font-size:12px;color:#526b7a;padding:8px 15px;border-top:1px solid #e8eef1}
    @container (max-width:430px){#jl-analysis details>summary,#jl-analysis .jl-missing{grid-template-columns:1fr 12px}
      #jl-analysis .jl-values,#jl-analysis .jl-missing span{grid-row:2;grid-column:1/-1}
      #jl-analysis details>summary:after{grid-column:2;grid-row:1}}
  `;
  let root, lastText, lastId, lastSelection, parsed;
  function add(parent,tag,text) {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    parent.append(node);
    return node;
  }
  function display(detail,prefs) {
    const selected=fields.filter(f=>prefs[f.key]);
    if (!detail || !prefs.analysisOn || !selected.length) {
      root?.remove();
      root=null;
      return;
    }
    const {section,id,text}=detail;
    const selection=selected.map(f=>f.id).join(',')+prefs.analysisHideEmpty;
    const fresh=lastText!==text || lastId!==id;
    if (fresh) parsed={...JobLensRequirements(text),...JobLensConditions(text)};
    if (!root || fresh || lastSelection!==selection) {
      const open=lastId!==id || !root || root.open;
      const expanded=lastId===id && root ? [...root.querySelectorAll('details[open]')].map(e=>e.dataset.field) : [];
      root?.remove();
      root=document.createElement('details');
      root.id='jl-analysis';
      root.lang='en';
      root.open=open;
      const title=add(root,'summary','Job Lens · Job details');
      const count=add(title,'small');
      let found=0;
      for (const {id:field,label} of selected) {
        const rows=parsed[field].filter(r=>r.value && r.source);
        if (!rows.length && prefs.analysisHideEmpty) continue;
        const row=add(root,rows.length?'details':'div');
        row.dataset.field=field;
        if (!rows.length) {
          row.className='jl-missing';
          add(row,'strong',label);
          add(row,'span','Not found');
          continue;
        }
        found++;
        row.open=expanded.includes(field);
        const summary=add(row,'summary');
        add(summary,'strong',label);
        const values=add(summary,'span');
        values.className='jl-values';
        if (field==='stack') {
          const grouped=new Map();
          for (const row of rows) {
            const [tech,kind]=row.value.split(' · ');
            if (!grouped.has(kind)) grouped.set(kind,[]);
            grouped.get(kind).push(tech);
          }
          for (const [kind,list] of grouped) {
            const label=({unspecified:'Mentioned',required:'Required',preferred:'Preferred',examples:'Examples','not required':'Not required'})[kind] || kind;
            add(values,'span',label+' — '+list.join(', '));
          }
        } else {
          for (const value of new Set(rows.map(r=>r.value))) add(values,'span',value);
        }
        for (const source of new Set(rows.map(r=>r.source))) add(row,'blockquote',source);
      }
      count.textContent='Found '+found+' of '+selected.length;
      add(root,'footer',found?'Select a row to see the original text.':'No matches in the visible text. Try expanding the job description.');
      lastText=text;
      lastId=id;
      lastSelection=selection;
    }
    if (section.previousElementSibling!==root) section.before(root);
  }
  return {fields,defaults,css,display};
})();
