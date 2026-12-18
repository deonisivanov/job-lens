// Job Lens 0.8 — Chrome content script. See manifest.json for module order.
(() => {
  'use strict';
  const historyKey = 'job-lens:seen:v1';
  const isSearch = () => /^\/jobs\/search(?:-results)?\/?$/.test(location.pathname);
  const normalize = s => s.trim().replace(/\s+/g,' ').toLowerCase();
  const modern = '[componentkey^="job-card-component-ref-"]';
  const selector = [modern, 'li.scaffold-layout__list-item',
    'li[data-occludable-job-id]', '.job-card-container[data-job-id]'].join(',');
  const selection = '[aria-current="true"],[aria-selected="true"],.jobs-search-results__list-item--active';
  const smart = JobLensSmart;
  let warning = '';
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { warning = 'Could not save your settings or history.'; }
  }
  const defaults = {
    ...JobLensAnalysis.defaults,
    simpleMode:false, simpleExcludeList:'', simpleApplied:true, simpleViewed:true, simplePromoted:false, simpleEasyApply:false, simpleInstant:false,
    enabled:true, hideApplied:true, hideViewed:false, hidePromoted:false, hideReposted:false,
    hideDuplicates:false, onlyNew:false, hideAgencies:false, excludeCompanies:false,
    excludeKeywords:false, excludeTech:false, excludeLanguages:false, maxYearsOn:false,
    minSalaryOn:false, compact:false, hideUpsell:false, highlightKeywords:false,
    excludeCompaniesList:'', excludeKeywordsList:'', excludeTechList:'', excludeLanguagesList:'',
    highlightKeywordsList:'', minSalary:'', maxYears:'', currency:'PLN', period:'month',
    relatedOn:true, relatedWords:'React, Fullstack', relatedMode:'auto',
    techBadges:true, freshJobs:true, salaryHighlight:true, convertSalary:false, targetCurrency:'PLN',
    targetPeriod:'month', hoursMonth:'160', fxUSD:'', fxEUR:'', fxGBP:'',
    negativeKeywords:false, negativeKeywordsList:'', firstSeen:false, repostCount:false,
    companyHistory:false, customLabels:false, quickActions:false, panelPosition:'',
    priorityList:'', profileHighlightList:'', profileTitles:''
  };
  const overrides = {};
  const profiles = JobLensProfiles(defaults,load,save,values=>{
    Object.assign(prefs,values,overrides);
    render();
  });
  const prefs=profiles.values();
  const flags = Object.keys(prefs).filter(k=>typeof prefs[k]==='boolean');
  function readFlags() {
    const params = new URLSearchParams(location.search);
    for (const key of flags) {
      const flag = params.get(key);
      if (flag === 'true' || flag === 'false') overrides[key] = prefs[key] = flag === 'true';
    }
  }
  readFlags();
  function change(key,value) {
    delete overrides[key];
    prefs[key] = value;
    profiles.change(key,value);
    const url = new URL(location.href);
    if (flags.includes(key) && url.searchParams.has(key)) {
      url.searchParams.set(key,String(value));
      history.replaceState(history.state,'',url);
    }
    render();
  }

  // Only cards that actually enter the viewport count. A reload starts a new visit.
  const stored = load(historyKey,null);
  const advancedOpened='job-lens:opened:v1', simpleOpened='job-lens:simple-opened:v1';
  const activeKey=()=>prefs.simpleMode ? simpleOpened : advancedOpened;
  let openedKey=activeKey();
  function readOpened() {
    const ids=load(openedKey,[]);
    return new Set(Array.isArray(ids) ? ids : []);
  }
  let opened=readOpened(), lastSelected;
  // An explicit empty history survives reload, including late batches of results.
  let restoring=Array.isArray(stored) && !stored.length &&
    performance.getEntriesByType('navigation')[0]?.type==='reload';
  function selectionChanged(id) {
    if (!id || id===lastSelected) return;
    if (lastSelected && (prefs.simpleMode || !restoring)) {
      opened=readOpened();
      opened.add(lastSelected);
      opened.add(id);
      save(openedKey,[...opened].slice(-5000));
      if (!prefs.simpleMode) {
        syncSeen();
        seen.add(lastSelected);
        seen.add(id);
        saveSeen();
      }
    }
    lastSelected=id;
  }
  function saveSeen() {
    while (seen.size>5000) seen.delete(seen.values().next().value);
    save(historyKey,[...seen]);
  }
  const previous = new Set(Array.isArray(stored) ? stored : []);
  const seen = new Set(previous);
  const journal = JobLensHistory(load,save);
  const extras = JobLensCards(prefs,journal,load,save,render);
  const visible = new Set(), data = new WeakMap();
  const watching = new Map();
  // Ignore the first intersection of cards already on screen at reset. Keep IDs
  // across LinkedIn replacing a node, but allow a new sighting after scrolling.
  const ignored = new Set();
  let resetting=false, resettingElsewhere=false;
  function resetView() {
    opened=readOpened();
    lastSelected=undefined;
    observer.disconnect();
    observer.takeRecords();
    watching.clear();
    visible.clear();
    ignored.clear();
    previous.clear();
    resetting=true;
    render();
  }
  function syncSeen() {
    const ids=load(historyKey,[]);
    if (!Array.isArray(ids)) return;
    seen.clear();
    for (const id of ids) seen.add(id);
    for (const id of previous) if (!seen.has(id)) previous.delete(id);
  }
  const observer = new IntersectionObserver(entries=>{
    if (resettingElsewhere || !prefs.enabled || prefs.simpleMode) return;
    syncSeen();
    let changed = false;
    for (const entry of entries) {
      const id = watching.get(entry.target);
      if (!id || !entry.isIntersecting || !entry.intersectionRect.height) {
        if (id && entry.target.isConnected) ignored.delete(id);
        visible.delete(entry.target);
        continue;
      }
      if (ignored.has(id)) continue;
      visible.add(entry.target);
      if (journal.record(data.get(entry.target))) changed=true;
      if (seen.has(id)) continue;
      seen.add(id);
      changed = true;
    }
    if (changed) {
      saveSeen();
      schedule();
    }
  });
  const {panel,update,resetPanel} = JobLensPanel(prefs,change,()=>{
    warning='';
    journal.clear();
    save(advancedOpened,[]);
    save(historyKey,[]);
    syncSeen();
    resetView();
    return !warning && !seen.size;
  },profiles,resetAll);

  // The initiating tab clears shared data once. Other tabs only refresh their caches.
  const resetKey='job-lens:reset:v1';
  function resetAll(remote=false) {
    warning='';
    try {
      if (!remote) {
        // Suspend observers in sibling tabs before any profile change can trigger a render.
        save(resetKey,'pending');
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('job-lens:') && key!==resetKey) localStorage.removeItem(key);
        }
        save(historyKey,[]);
      }
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith('job-lens:')) sessionStorage.removeItem(key);
      }
      const url=new URL(location.href);
      for (const key of flags) {
        delete overrides[key];
        if (['true','false'].includes(url.searchParams.get(key))) url.searchParams.delete(key);
      }
      if (url.href!==location.href) history.replaceState(history.state,'',url);
      Object.assign(prefs,profiles.reset(remote));
      JobLensRelated.reset();
      journal.reload();
      descriptions.clear();
      lastSection=new WeakMap();
      syncSeen();
      restoring=true;
      resetPanel();
      resetView();

    } catch (error) {
      console.error('Job Lens reset failed',error);
      warning='Reset failed. Check site storage permissions.';
    } finally {
      if (!remote) save(resetKey,'done');
    }
    if (warning) schedule();
    return !warning;
  }

  // Never apply the previous job's requirements while the detail pane is changing.
  const descriptions=new Map();
  let lastSection=new WeakMap();
  function captureDescription() {
    const standalone=location.pathname.match(/^\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1];
    const id = standalone || new URLSearchParams(location.search).get('currentJobId');
    if (!id || !/^\d+$/.test(id)) return;
    let section = document.querySelector('#job-details,.jobs-description__content');
    if (!section) {
      const h = [...document.querySelectorAll('h2,h3')].find(el=>
        /^(about the job|об этой вакансии|informacje o ofercie pracy)$/i.test(el.textContent.trim()));
      section = h?.parentElement?.parentElement;
    }
    if (!section) return;
    let parent = section;
    while (parent && !parent.querySelector('a[href*="/jobs/view/"]')) parent = parent.parentElement;
    const link = parent?.querySelector('a[href*="/jobs/view/"]');
    const linkedId=link?.pathname.match(/^\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1];
    if (!standalone && (linkedId !== id || parent.querySelector(modern))) return;
    if (standalone && linkedId && linkedId!==id && !parent.querySelector(modern) && parent!==document.body) return;
    const raw=section.innerText?.trim();
    if (!raw) return;
    const before=lastSection.get(section);
    if (before && before.id!==id && before.raw===raw) return;
    lastSection.set(section,{id,raw});
    descriptions.set(id,raw.toLowerCase());
    const header=parent && !parent.querySelector(modern) ? parent : null;
    const metadata=header ? [...header.querySelectorAll('a,button,li,span,p')].filter(el=>
      !section.contains(el) && !el.closest('#jl-analysis') && !el.contains(section) &&
      (el.compareDocumentPosition(section)&Node.DOCUMENT_POSITION_FOLLOWING))
      .map(el=>el.innerText?.trim()).filter(t=>t && t.length<100 &&
        (/^(remote|on.site|hybrid|contract|full.time|part.time|internship|temporary|freelance|B2B|UoP)$/i.test(t)
        || /(?:[$€£]|\b(?:USD|PLN|EUR|GBP)\b).*\d|\d.*(?:USD|PLN|EUR|GBP)/i.test(t))) : [];
    const text=[...new Set(metadata),raw].join('\n');
    return {section,id,text};
  }

  function cardId(card) {
    return card.getAttribute('componentkey')?.match(/^job-card-component-ref-(\d+)$/)?.[1]
      || card.getAttribute('data-occludable-job-id') || card.getAttribute('data-job-id')
      || card.querySelector('[data-job-id]')?.getAttribute('data-job-id')
      || card.querySelector(modern)?.getAttribute('componentkey')?.match(/^job-card-component-ref-(\d+)$/)?.[1]
      || card.querySelector('a[href*="/jobs/view/"]')?.pathname.match(/^\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1];
  }
  function readCard(card) {
    const id=cardId(card);
    const lines = [...card.querySelectorAll('p')].map(p=>normalize(p.textContent)).filter(Boolean);
    const field = (css,i) => normalize(card.querySelector(css)?.textContent || lines[i] || '');
    let title = field('.job-card-list__title,.job-card-container__link,[data-job-title]',0)
      .replace(/^selected,\s*/,'').replace(/\s*\(verified job\)/g,'').trim();
    if (title && title.slice(0,title.length/2)===title.slice(title.length/2)) title=title.slice(title.length/2);
    const selected = /^selected,/.test(lines[0] || '') ||
      card.matches(selection) || !!card.querySelector(selection);
    const company = field('.artdeco-entity-lockup__subtitle,.job-card-container__primary-description',1);
    const place = field('.job-card-container__metadata-item',2);
    const footer = [...card.querySelectorAll('.job-card-container__footer-job-state,.job-card-container__footer-item,.job-card-container__apply-method,time')]
      .map(el=>normalize(el.textContent));
    if (card.matches(modern) || card.querySelector(modern)) footer.push(...lines.slice(lines.length>=3 ? 2 : 0));
    const states = footer.flatMap(s=>s.split(/\s*[·•]\s*/));
    const status = re=>states.some(s=>re.test(s));
    const viewed = status(/^(viewed|просмотрено|wyświetlono)$/);
    const promoted = status(/^(promoted|реклама|promowane)$/);
    const easyApply = prefs.simpleMode && prefs.simpleEasyApply && (
      status(/^(?:easy apply|простой отклик|упрощенная подача заявки|łatwe aplikowanie|łatwe aplikowanie na stanowisko)$/) ||
      !!card.querySelector('[aria-label="Easy Apply" i], [title="Easy Apply" i]'));
    const desc = prefs.simpleMode ? '' : descriptions.get(id) || '';
    const applied = status(/^(applied|application submitted|отклик отправлен|заявка отправлена|zaaplikowano)$/);
    const reposted = status(/^(reposted|повторно опубликовано|opublikowano ponownie)( |$)/);
    const fresh = status(/^(?:posted |reposted )?(?:just now|(?:an?|[1-9]|1\d|2[0-3]) hours? ago|(?:an?|[1-5]?\d) (?:seconds?|minutes?) ago)/);
    return {id,title,company,place,desc,viewed,promoted,easyApply,applied,reposted,fresh,selected,
      pay:lines.slice(2).join('\n')+'\n'+desc};
  }

  // LinkedIn can mark a card Viewed before the URL or selected state catches up.
  // Keep the latest activation through partial renders and card replacement.
  let selectionState={};
  function rememberClick(event) {
    if (!prefs.enabled || !prefs.simpleMode || !isSearch() || event.button!==0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const card=event.target.closest?.(selector);
    if (!card || event.target.closest('[data-jl-extras],input,select,textarea,a[target="_blank"]')) return;
    const action=event.target.closest('button,[role="button"]');
    if (action && action!==card && card.contains(action) && !action.querySelector('p,[data-job-title]')) return;
    const id=cardId(card);
    if (!id) return;
    selectionState.superseded=selectionState.pending;
    selectionState.pending=id;
    selectionState.beforeClick=new URLSearchParams(location.search).get('currentJobId');
    schedule();
  }
  function simpleSelection(params,marked) {
    const url=params.get('currentJobId');
    const scope=JSON.stringify(['keywords','geoId','start','location'].map(k=>params.get(k)));
    if (selectionState.scope && selectionState.scope!==scope) {
      selectionState={};
      lastSelected=undefined;
    }
    const state=selectionState;
    state.scope=scope;
    // A confirmed click wins over late aria-selected updates from a prior card.
    if (state.pending && url && url!==state.pending &&
        url!==state.beforeClick && url!==state.superseded) state.pending=undefined;
    if (state.pending) {
      state.id=state.pending;
      if (url===state.id || (!url && marked===state.id)) {
        state.confirmed=url;
        state.pending=undefined;
      }
    } else if (url && url!==state.url) {
      state.id=url;
      if (url!==state.confirmed) state.confirmed=undefined;
    } else if (marked && marked!==state.marked && (!url || url!==state.confirmed)) {
      state.id=marked;
    }
    state.url=url;
    state.marked=marked;
    return state.id;
  }

  function makeFilter(currentId) {
    const isOpen=c=>currentId && c.id ? c.id===currentId : c.selected;
    const viewed=c=>c.viewed || opened.has(c.id);
    const words = key => String(prefs[key+'List']).split(/[,\n]/).map(normalize).filter(Boolean);
    if (prefs.simpleMode) {
      const excluded=words('simpleExclude');
      return {
        hide:c=>(prefs.simplePromoted && c.promoted) ||
          (prefs.simpleEasyApply && c.easyApply) ||
          ((prefs.simpleInstant || !isOpen(c)) &&
            ((prefs.simpleApplied && c.applied) || (prefs.simpleViewed && viewed(c)))) ||
          smart.technology(c.title,excluded)
      };
    }
    const companies=words('excludeCompanies'), exclude=words('excludeKeywords'),
      tech=words('excludeTech'), languages=words('excludeLanguages'), highlights=words('highlightKeywords');
    const roles=prefs.profileTitles.split(/[,\n]/).map(normalize).filter(Boolean);
    const partial=(title,list)=>list.some(w=>{
      const term=smart.canonical(w);
      if (!term) return false;
      if (term==='ai' || term==='java' || term==='react') return smart.technology(title,[term]);
      return title.includes(w) || smart.canonical(title).includes(term);
    });
    const ids=new Set(), signatures=new Set();
    function hide(c) {
      const p=prefs;
      const open = isOpen(c);
      if ((p.hideApplied && c.applied) ||
          (p.hideViewed && !open && viewed(c)) ||
          (p.hidePromoted && c.promoted) ||
          (p.hideReposted && c.reposted) ||
          (p.onlyNew && !open && previous.has(c.id)) ||
          (p.excludeCompanies && companies.includes(c.company)) ||
          (p.excludeKeywords && partial(c.title,exclude)) ||
          (p.excludeTech && smart.technology(c.title+'\n'+c.desc,tech)) ||
          (p.excludeLanguages && smart.languageRequired(c.desc,languages)) ||
          (p.hideAgencies && smart.agency(c.company,c.desc)) ||
          (p.maxYearsOn && p.maxYears!=='' && +p.maxYears>=0 && smart.experienceAbove(c.desc,+p.maxYears)) ||
          (p.minSalaryOn && +p.minSalary>0 && smart.salaryBelow(c.pay,+p.minSalary,p.currency,p.period))) return true;
      if (p.hideDuplicates) {
        const signature = c.title && c.company && c.place && JSON.stringify([c.title,c.company,c.place]);
        if (ids.has(c.id) || signatures.has(signature)) return true;
        if (c.id) ids.add(c.id);
        if (signature) signatures.add(signature);
      }
      return false;
    }
    const accents=String(prefs.profileHighlightList).toLowerCase().split(/[,\n]/).map(normalize).filter(Boolean);
    return {hide,highlight:c=>smart.role(c.title,roles) || (prefs.highlightKeywords && (smart.role(c.title,highlights) || partial(c.title,highlights))) ||
      smart.role(c.title,accents) ||
      smart.technology(c.title+'\n'+c.desc,accents)};
  }
  const style=document.createElement('style');
  style.textContent=`
    ${extras.css}
    ${JobLensAnalysis.css}
    [data-ljf-hidden],[data-ljf-upsell]{display:none!important}
    [data-ljf-highlight]{box-shadow:inset 4px 0 #00866c!important;background:rgba(0,175,124,.12)!important}
    [data-ljf-highlight] [componentkey^="job-card-component-ref-"]{background-color:rgba(0,175,124,.09)!important}
    [data-ljf-compact],[data-ljf-compact] [componentkey^="job-card-component-ref-"]{padding-block:3px!important;min-height:0!important}
    [data-ljf-compact] div{row-gap:2px!important}
    [data-ljf-compact] img{max-width:32px!important;max-height:32px!important}
    [data-ljf-compact] p{margin-block:0!important;line-height:1.24!important}
  `;
  function mark(attr, set) {
    for (const old of document.querySelectorAll('['+attr+']')) if (!set.has(old)) old.removeAttribute(attr);
    for (const node of set) node.toggleAttribute(attr,true);
  }
  const isDetail=()=>/^\/jobs\/view\//.test(location.pathname);
  function render() {
    if (resettingElsewhere) return;
    const active=isSearch();
    if (active || isDetail()) {
      readFlags();
      if (!style.isConnected) document.head.append(style);
      if (!panel.isConnected) document.body.append(panel);
    } else panel.remove();
    const hidden=new Set(), highlighted=new Set(), compact=new Set(), upsell=new Set(), track=new Map();
    const strips=new Set();
    let total=0, unknown=0, related;
    if (openedKey!==activeKey()) {
      openedKey=activeKey();
      opened=readOpened();
      lastSelected=undefined;
      observer.disconnect();
      observer.takeRecords();
      watching.clear();
      visible.clear();
    }
    const advanced=prefs.enabled && !prefs.simpleMode;
    if (!active || !prefs.enabled || advanced) selectionState={};
    const detail=advanced && (active || isDetail()) ? captureDescription() : null;
    JobLensAnalysis.display(advanced ? detail : null,prefs);
    if (active && prefs.enabled) {

      const cards=[...document.querySelectorAll(selector)].filter(card=>!card.parentElement.closest(selector));
      const params=new URLSearchParams(location.search);
      let marked;
      for (const card of cards) {
        const c=readCard(card);
        data.set(card,c);
        if (c.selected && c.id) marked=c.id;
      }
      const currentId=prefs.simpleMode ? simpleSelection(params,marked) : params.get('currentJobId');
      const selected=currentId || marked;
      if (selected && cards.some(card=>data.get(card).id===selected)) selectionChanged(selected);
      const filter=makeFilter(currentId);
      if (advanced) related=JobLensRelated(prefs,cards);
      for (const card of cards) {
        const c=data.get(card);
        if (advanced && visible.has(card) && watching.get(card)===c.id && c.id) journal.record(c);
        total++;
        if (!c.desc) unknown++;
        if (related?.hide(card,c) || filter.hide(c)) { hidden.add(card); continue; }
        if (!advanced) continue;
        if (filter.highlight(c)) highlighted.add(card);
        if (prefs.compact) compact.add(card);
        if (c.id) track.set(card,c.id);
        const strip=extras.decorate(card,c);
        if (strip) strips.add(strip);
      }
      if (advanced && prefs.hideUpsell) for (const a of document.querySelectorAll('a[href*="/premium/"]')) {
        let el=a.parentElement;
        for (let i=0;el && i<6;i++,el=el.parentElement) {
          if (el.textContent.length>600) break;
          if (/stand out from the competition|job search faster with premium/i.test(el.textContent)
            && !el.querySelector('button,h1') && !el.closest(selector)) { upsell.add(el); break; }
        }
      }
    } else { lastSelected=undefined; restoring=false; }
    for (const old of document.querySelectorAll('[data-jl-extras]')) if (!strips.has(old)) old.remove();
    mark('data-ljf-hidden',hidden); mark('data-ljf-highlight',highlighted);
    mark('data-ljf-compact',compact); mark('data-ljf-upsell',upsell);
    if (!prefs.simpleMode && (resetting || restoring)) {
      for (const id of track.values()) ignored.add(id);
      resetting=false;
    } else if (!prefs.simpleMode && ignored.size) {
      const current=new Set(track.values());
      for (const id of ignored) if (!current.has(id)) ignored.delete(id);
    }
    for (const [node,id] of watching) if (track.get(node)!==id) {
      visible.delete(node); observer.unobserve(node); watching.delete(node);
    }
    for (const [node,id] of track) if (!watching.has(node)) {
      watching.set(node,id); observer.observe(node);
    }
    update({related:related?.stats,hidden:hidden.size,total,unknown,seen:seen.size,warning});
  }
  let pending=false;
  function schedule() {
    if (pending) return;
    pending=true;
    setTimeout(()=>{pending=false;render();},80);
  }
  function start() {
    if (document.getElementById('job-lens')) return;
    new MutationObserver(records=>{
      if ((isSearch() || isDetail() || panel.isConnected) && records.some(r=>
        !panel.contains(r.target) && (r.attributeName!=='class' || r.target.matches(selector)))) schedule();
    }).observe(document.body,{subtree:true,childList:true,characterData:true,
      attributeFilter:['class','aria-label','title','aria-current','aria-selected','href','componentkey','data-job-id','data-occludable-job-id']});
    // Resume observation as the user browses, not on automatic scroll restoration.
    function resume(e) {
      if (!restoring || panel.contains(e.target)) return;
      if (e.type==='keydown' && !['ArrowUp','ArrowDown','PageDown','PageUp','Home','End',' ','Enter'].includes(e.key)) return;
      restoring=false;
    }
    for (const type of ['wheel','touchmove','pointerdown','keydown','click'])
      document.addEventListener(type,resume,{capture:true,passive:true});
    window.navigation?.addEventListener('currententrychange',schedule);
    window.addEventListener('storage',e=>{
      if (e.key===resetKey) {
        resettingElsewhere=e.newValue==='"pending"';
        if (resettingElsewhere) {
          restoring=true;
          observer.disconnect();
          watching.clear();
          visible.clear();
          lastSelected=undefined;
        } else if (e.newValue) resetAll(true);
        return;
      }
      if (resettingElsewhere) return;
      if (e.key===openedKey || !e.key) opened=readOpened();
      if (e.key===profiles.key || e.key===profiles.simpleKey) { profiles.refresh(); return; }
      if (e.key===historyKey || !e.key) {
        syncSeen();
        if (!seen.size || e.newValue==='[]') {
          if (prefs.simpleMode) { previous.clear(); resetting=true; }
          else resetView();
        }
      }
      if (!e.key || e.key.startsWith('job-lens:')) schedule();
    });
    document.addEventListener('click',rememberClick,true);
    document.addEventListener('keydown',e=>{
      if (['ArrowDown','ArrowUp','Enter','j','k'].includes(e.key) && !panel.contains(e.target)) {
        selectionState.pending=selectionState.confirmed=undefined;
      }
    },true);
    window.addEventListener('popstate',()=>{
      selectionState={};
      schedule();
    });
    window.addEventListener('pageshow',schedule);
    render();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
