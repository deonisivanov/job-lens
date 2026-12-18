// The separator may occur mid-page and disappear entirely on subsequent pages.
const JobLensRelated = (() => {
  const clean = s => s.toLowerCase().replace(/\s+/g,' ').trim();
  const heading = /^we found more results related to your search that may not be exact matches\b/i;
  const workplace = {
    remote:/\bremote\b|удал[её]нно|zdaln/i,
    hybrid:/\bhybrid\b|гибрид|hybryd/i,
    office:/\bon[ -]?site\b|в офисе|stacjonarn/i
  };
  const labels = {remote:'Remote',hybrid:'Hybrid',office:'On-site'};
  function formats(mode,params) {
    if (mode==='any') return [];
    if (workplace[mode]) return [mode];
    const codes = {1:'office',2:'remote',3:'hybrid'};
    const selected = params.getAll('f_WT').flatMap(s=>s.split(',')).map(s=>codes[s]).filter(Boolean);
    if (selected.length) return selected;
    const toolbar = [...document.querySelectorAll('[role="toolbar"] input:checked')].map(input=>
      input.getAttribute('aria-label') || input.parentElement.textContent).join(' ');
    const find = text=>Object.keys(workplace).filter(key=>workplace[key].test(text));
    const active = find(toolbar);
    if (active.length) return active;
    const query = params.get('keywords') || '';
    return find(query.replace(/\b(?:not|no|exclude)\s+(?:\([^)]*\)|["']?(?:remote|hybrid|on[ -]?site)["']?)/gi,''));
  }
  // Keep the last confirmed page boundary within this tab and search only.
  const key='job-lens:related:v1';
  let origins=new WeakMap();
  let boundary;
  try { boundary=JSON.parse(sessionStorage.getItem(key)); } catch {}
  function remember(next) {
    boundary=next;
    try {
      if (next) sessionStorage.setItem(key,JSON.stringify(next));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  function filter(prefs, cards) {
    const params=new URLSearchParams(location.search);
    const modes=formats(prefs.relatedMode,params);
    const mode=modes.map(m=>labels[m]).join(' / ') || 'Any';
    const words=String(prefs.relatedWords).split(/[,\n]/).map(clean).filter(Boolean);
    const stats={total:0,hidden:0,mode};
    const skip=()=>false;
    if (!cards.length) return {stats,hide:skip};
    const root=cards[0].closest('[componentkey="SearchResultsMainContent"],.jobs-search-results-list,main') || document.body;
    const banner=[...root.querySelectorAll('p,span,h2,h3,[role="status"]')].find(el=>
      !el.closest('#job-lens,[data-jl-extras],.jobs-description__content') &&
      heading.test(clean(el.textContent)) && el.getClientRects().length);
    const signature=JSON.stringify([...params].filter(([k])=>
      /^(keywords|geoId|location|distance|sortBy|f_.*)$/.test(k)).sort());
    if (banner) {
      if (origins.has(banner) && origins.get(banner)!==signature) return {stats,hide:skip};
      origins.set(banner,signature);
    }
    const start=Number(params.get('start') || 0);
    const page=Number(document.querySelector('button[aria-label^="Page "][aria-current="true"]')?.textContent || 0);
    // During pagination the URL can change before the old list is replaced.
    const same=boundary?.signature===signature && Date.now()-boundary.at<3600000;
    if (banner) {
      if (!same || start<boundary.start || (start===boundary.start && page!==boundary.page)) {
        remember({signature,start,page,at:Date.now()});
      }
    } else if (boundary && !same) remember(null);
    const continuation=same && (start>boundary.start || (page && boundary.page && page>boundary.page));
    if (!banner && !continuation) return {stats,hide:skip};
    function hide(card,c) {
      if (!root.contains(card)) return false;
      if (banner && !(banner.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      stats.total++;
      if (!prefs.relatedOn) return false;
      const title=c.title;
      const matches=!words.length || JobLensSmart.role(title,words);
      const format=!modes.length || modes.some(m=>workplace[m].test(c.place));
      if (matches && format) return false;
      stats.hidden++;
      return true;
    }
    return {stats,hide};
  }
  filter.reset=()=>{
    boundary=undefined;
    origins=new WeakMap();
  };
  return filter;
})();
