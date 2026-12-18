// One instance per document. Keep input elements mounted while results change.
const JobLensPanel = (prefs, onChange, clearSeen, profiles, resetAll) => {
  const panel = document.createElement('details');
  panel.id = 'job-lens';
  panel.lang = 'en';
  const create = (parent, tag, text = '') => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  };
  const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  const summary = create(panel, 'summary', 'Job Lens');
  create(panel, 'style').textContent = `
    #job-lens {
      position:fixed; left:14px; bottom:14px; z-index:2147483640;
      border-radius:16px; background:white; color:#152e43; color-scheme:light;
      box-shadow:0 10px 36px #062a4430,0 1px 5px #062a4426;
      overflow:hidden; font:14px/1.45 system-ui; text-align:left;
    }
    #job-lens * {box-sizing:border-box;font:inherit;color:inherit;margin:0;padding:0}
    #job-lens [hidden] {display:none!important}
    #job-lens summary {display:list-item;list-style-position:inside;cursor:grab;user-select:none;touch-action:none;background:#113655;color:white;padding:11px 16px;font-weight:650}
    #job-lens summary:active {cursor:grabbing}
    #job-lens summary::marker {color:#77dfcb}
    #job-lens section {width:min(324px,calc(100vw - 28px));max-height:calc(100vh - 126px);overflow:auto;overscroll-behavior:contain}
    #job-lens .jl-reset {display:flex;align-items:center;justify-content:space-between;border-top:1px solid #dde6ed;padding:4px 12px;gap:6px;background:white}
    #job-lens .jl-reset button {color:#a63235;font-size:12px;padding:6px;white-space:nowrap;border-radius:6px}
    #job-lens .jl-reset button:hover {background:#fff0ef}
    #job-lens .jl-reset span {font-size:12px;color:#006554}
    #job-lens .jl-reset span[data-error] {color:#a63235}
    #job-lens header {position:sticky;top:0;background:white;z-index:1;padding:6px 15px 10px;border-bottom:1px solid #e3eaf0}
    #job-lens article {padding:10px;background:#f1f5f8}
    #job-lens .jl-group {display:block;background:white;border:1px solid #dde6ed;border-radius:11px;padding:0 12px 7px}
    #job-lens .jl-group + .jl-group {margin-top:10px}
    #job-lens .jl-group h3 {display:flex;align-items:center;gap:8px;font-size:15px;line-height:20px;
      font-weight:700;color:#123654;padding:10px 0 8px;border-bottom:1px solid #e6edf2;margin-bottom:4px}
    #job-lens .jl-group h3::before {content:"";width:4px;height:15px;border-radius:4px;background:#00836f}
    #job-lens .jl-group label {padding-left:12px;font-size:13.5px;font-weight:450}
    #job-lens label:hover span {text-decoration:underline dotted #7997a5;text-underline-offset:4px}
    #job-lens [role=tooltip] {position:fixed;inset:auto;border:0;margin:0;z-index:5;width:min(278px,calc(100vw - 24px));
      font:400 13px/1.5 system-ui;color:#fff;background:#112f46;padding:11px 13px;border-radius:10px;
      box-shadow:0 4px 18px #041e3540;pointer-events:none;white-space:normal;text-align:left}
    #job-lens label {display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;min-height:33px;font-weight:500}
    #job-lens label::before,#job-lens label::after {display:none!important}
    #job-lens input[type=checkbox] {all:revert;appearance:none!important;box-sizing:border-box;cursor:pointer;
      width:32px;height:19px;border-radius:20px;flex-shrink:0;margin:0;
      background:radial-gradient(circle at 9.5px 50%,white 6.5px,transparent 7px) #abb9c5}
    #job-lens input[type=checkbox]:checked {background:radial-gradient(circle at 22.5px 50%,white 6.5px,transparent 7px) #007a67}
    #job-lens .jl-check input[type=checkbox]{all:revert;appearance:auto!important;width:16px;height:16px;cursor:pointer;accent-color:#007864}
    #job-lens nav {display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;background:#edf2f6;border-radius:10px;margin-top:5px}
    #job-lens button {border:0;cursor:pointer;background:transparent;color:#056955;font-size:13px;font-weight:600;padding:6px 0}
    #job-lens nav button {flex:1;color:#4b6175;border-radius:8px;font-size:12px;min-width:0;overflow-wrap:anywhere}
    #job-lens .jl-profile {display:flex;align-items:center;gap:8px;padding:7px 9px;width:100%;border-radius:8px;color:#23455b;text-align:left}
    #job-lens .jl-profile::before {content:'';flex:none;width:10px;height:10px;border-radius:50%;background:var(--jl-color)}
    #job-lens .jl-profile span {overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #job-lens .jl-profile:hover {background:#f2f6fa}
    #job-lens .jl-profile[aria-pressed=true] {background:#e2f5ef;color:#006554}
    #job-lens .jl-profile[aria-pressed=true]::after {content:'✓';margin-left:auto}
    #job-lens header .jl-profile {padding:2px 0 4px;font-size:12px}
    #job-lens .jl-actions {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:7px 0}
    #job-lens .jl-actions button {background:#eff4f7;border-radius:7px;font-size:12px}
    #job-lens .jl-actions button:first-child {background:#007a67;color:white}
    #job-lens .jl-actions button:last-child {color:#b23332}
    #job-lens .jl-actions button:hover {filter:brightness(.93)}
    #job-lens .jl-group label.jl-list {display:block;padding:5px 0;font-weight:600}
    #job-lens .jl-list textarea {margin:5px 0 0;font-weight:400}
    #job-lens section {scroll-padding-top:204px}
    #job-lens .jl-mode {display:grid;grid-template-columns:1fr 1fr;padding:3px;margin:4px 0;background:#e9f0f5;border-radius:10px}
    #job-lens .jl-mode button {color:#35536b;border-radius:8px;min-width:0;overflow-wrap:anywhere}
    #job-lens .jl-mode button[aria-pressed=true] {color:white;background:#123654}
    #job-lens .jl-pills {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:8px 0 11px;border-bottom:1px solid #e6edf2;margin-bottom:5px}
    #job-lens .jl-pills button {border:1px solid #cad7e1;color:#35536b;border-radius:24px;padding:7px 0}
    #job-lens .jl-pills button:hover {border-color:#007864}
    #job-lens .jl-pills button[aria-pressed=true] {background:#007864;border-color:#007864;color:white}
    #job-lens .jl-pills button[aria-pressed=true]::before {content:'✓ ';font-weight:bold}
    #job-lens nav button[aria-pressed=true] {background:white;color:#133751;box-shadow:0 1px 4px #18354824}
    #job-lens small {display:block;color:#546a7b;font-size:12px;padding:3px 4px 6px 12px}
    #job-lens div {display:flex;gap:5px}
    #job-lens .jl-related {display:block;padding-left:12px}
    #job-lens .jl-related small {padding-left:0}
    #job-lens .jl-related textarea {margin-bottom:0}
    #job-lens .jl-related select {margin:3px 0}
    #job-lens .jl-converter {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px;padding:4px 0 4px 12px}
    #job-lens .jl-converter label {display:grid;gap:4px;min-width:0;padding:0;font:500 12px system-ui;color:#40576c}
    #job-lens .jl-converter small,#job-lens .jl-converter label:nth-child(3) {grid-column:1/-1;padding:0}
    #job-lens .jl-converter small {margin-top:3px}
    #job-lens .jl-converter label:nth-child(3) {display:flex}
    #job-lens .jl-converter label:nth-child(3) input {width:44%}
    #job-lens .jl-converter label:last-child {grid-column:1/-1}
    #job-lens textarea,#job-lens input[type=number],#job-lens select {display:block;
      width:100%;min-width:0;background:#f7fafc;border:1px solid #cbd6df;border-radius:7px;
      padding:6px;font-size:13px;resize:vertical;margin-bottom:6px}
    #job-lens :focus-visible {outline:2px solid #008775!important;outline-offset:-2px}
    #job-lens aside {font-size:12px;background:#fff2da;padding:6px 12px}
  `;
  const section = create(panel, 'section');
  const header = create(section, 'header');
  const warningBox = create(section, 'aside');
  const switches = [];
  const controls = [];
  const fields = new Map();
  const hints = {
    simpleInstant: 'Applies to the Viewed and Applied filters. Hide the card immediately while keeping the description open, or leave this off to hide it when you switch jobs.',
    analysisOn:'Shows a summary above the open job description. All analysis runs locally.',
    analysisHideEmpty:'Omits sections where Job Lens found no information.',
    ...Object.fromEntries(JobLensAnalysis.fields.map(f=>[f.key,f.hint])),
    relatedOn: 'Filters only the jobs below the LinkedIn notice about less relevant results. Jobs must match the workplace type and at least one title phrase, if specified.',
    enabled: 'Applies the selected filters and display settings. Turn Job Lens off to show all cards without losing your settings.',
    hideApplied: 'Hides jobs marked Applied on LinkedIn. If you applied on another site, the job may still appear.',
    hideViewed: 'Hides jobs marked Viewed. The current card stays visible until you switch jobs, then disappears even if marked Saved.',
    hidePromoted: 'Hides jobs that employers paid to promote on LinkedIn.',
    hideReposted: 'Hides jobs marked Reposted on LinkedIn.',
    hideDuplicates: 'Keeps the first matching card with the same ID or the same title, company and location. Separate openings can sometimes look identical.',
    hideAgencies: 'Looks for recruiting agency names and phrases like “for our client” in descriptions. This can hide some direct employers.',
    onlyNew: 'Hides jobs that appeared on screen before you loaded this page, even if you never opened them.',
    clear: 'Clears Advanced mode history across all searches. Your applications and saved jobs on LinkedIn stay intact.',
    excludeCompanies: 'Enter full company names separated by commas. For example, Acme hides jobs at Acme but keeps Acme Labs.',
    excludeKeywords: 'Hides jobs with any of these phrases in the title. For example, Lead also matches Frontend Lead.',
    excludeTech: 'Checks the title and loaded description. Even optional skills can hide a job. Java and JavaScript count as different technologies.',
    excludeLanguages: 'Checks the open description for required language skills such as Polish B2. Jobs stay visible if no requirement is found.',
    maxYearsOn: 'Hides jobs requiring more than this many years of experience. A limit of 5 keeps jobs asking for 3–6 years and hides those requiring 7+.',
    minSalaryOn: 'Hides jobs when even the top of the pay range is below your minimum. Compares matching currencies only and checks hourly rates separately.',
    compact: 'Shrinks logos and spacing to fit more jobs on screen.',
    hideUpsell: 'Removes recognized Premium offers from the description. Use the Promoted filter to hide paid job listings.',
    highlightKeywords: 'Highlights cards in green when the title matches any listed phrase. Other jobs stay visible.',
    techBadges: 'Shows detected technologies on each card. Open the job to include technologies mentioned only in the description.',
    negativeKeywords: 'Flags words in the title and loaded description. Jobs stay visible so you can check the context.',
    freshJobs: 'Flags jobs posted less than 24 hours ago when the card shows the posting age.',
    salaryHighlight: 'Makes pay easier to spot in the list.',
    convertSalary: 'Estimates yearly, monthly or hourly pay in your chosen currency. Enter exchange rates manually and set monthly hours for hourly conversions.',
    firstSeen: 'Shows when Job Lens first saw the job. This can differ from the posting date on LinkedIn.',
    repostCount: 'Counts repeat listings in your local history. Similar jobs may count as repeats.',
    companyHistory: 'Shows how many jobs and applications Job Lens has seen for each company. Mark interviews manually.',
    customLabels: 'Add labels to individual jobs. Separate them with commas, for example “priority, check pay”.',
    quickActions: 'Copy the job link, star a job or mark an interview with the company directly on the card.'
  };
  let timer, current, reposition;
  function dismiss() {
    clearTimeout(timer);
    if (current) {
      if (current.matches(':popover-open')) current.hidePopover();
      current.hidden = true;
    }
    current = reposition = null;
  }
  function explain(row, control, key) {
    const tip = create(panel, 'span', hints[key]);
    tip.hidden = true;
    tip.id = 'jl-hint-' + key + '-' + switches.length;
    tip.popover = 'manual';
    tip.setAttribute('role','tooltip');
    control.setAttribute('aria-describedby',tip.id);
    function show() {
      dismiss();
      if (!panel.open || !row.getClientRects().length) return;
      if (control === document.activeElement) {
        const bounds = section.getBoundingClientRect(), rect = row.getBoundingClientRect();
        if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) return;
        reposition = show;
      }
      current = tip;
      tip.hidden = false;
      tip.showPopover();
      const r = row.getBoundingClientRect(), bounds = panel.getBoundingClientRect();
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const right = innerWidth - bounds.right, left = bounds.left;
      const side = Math.max(left, right) >= w + 22;
      const x = right >= left ? bounds.right + 10 : bounds.left - w - 10;
      const y = side ? r.top + (r.height - h)/2 : r.top > h + 18 ? r.top - h - 6 : r.bottom + 6;
      tip.style.left = (side ? x : Math.max(12, Math.min(r.left,innerWidth-w-12))) + 'px';
      tip.style.top = Math.max(8,Math.min(y,innerHeight-h-8)) + 'px';
    }
    row.onmouseenter = () => { dismiss(); timer = setTimeout(show,240); };
    row.onmouseleave = dismiss;
    control.onfocus = show;
    control.onblur = dismiss;
    row.onmousedown = dismiss;
    row.onclick = dismiss;
  }
  // Store the preferred bottom corner so expansion and resize can clamp it temporarily.
  let position, drag, suppressClick = false;
  try {
    const saved = JSON.parse(prefs.panelPosition || 'null');
    if (Number.isFinite(saved?.left) && Number.isFinite(saved?.bottom)) position = saved;
  } catch {}
  function place() {
    if (!position || !panel.isConnected) return;
    const clamp = (n, limit) => Math.round(Math.max(8, Math.min(n, limit - 8))) + 'px';
    const x = clamp(position.left, innerWidth - panel.offsetWidth);
    const y = clamp(position.bottom, innerHeight - panel.offsetHeight);
    if (panel.style.left !== x) panel.style.left = x;
    if (panel.style.bottom !== y) panel.style.bottom = y;
  }
  new ResizeObserver(place).observe(panel);
  summary.title = 'Click to expand or collapse. Drag to move.';
  summary.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    const rect = panel.getBoundingClientRect();
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:rect.left, bottom:innerHeight - rect.bottom};
    summary.setPointerCapture(e.pointerId);
  };
  summary.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!suppressClick && Math.hypot(dx, dy) < 6) return;
    suppressClick = true;
    dismiss();
    position = {left:drag.left + dx, bottom:drag.bottom - dy};
    place();
  };
  summary.onpointerup = summary.onpointercancel = e => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    if (suppressClick) {
      position = {left:parseInt(panel.style.left,10), bottom:parseInt(panel.style.bottom,10)};
      onChange('panelPosition', JSON.stringify(position));
    }
  };
  summary.onclick = e => {
    if (suppressClick && e.detail) e.preventDefault();
    suppressClick = false;
  };
  panel.ontoggle = () => { if (!panel.open) dismiss(); };
  section.onscroll = () => reposition ? reposition() : dismiss();
  window.addEventListener('resize', () => { dismiss(); place(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); }, true);

  const toggle = (parent, key, label) => {
    const row = create(parent, 'label');
    create(row, 'span', label);
    const input = create(row, 'input');
    input.type = 'checkbox';
    input.name = key;
    input.onchange = () => onChange(key, input.checked);
    explain(row, input, key);
    switches.push([key, input]);
  };
  toggle(header, 'enabled', 'Enable Job Lens');
  const mode = create(header, 'div');
  mode.className = 'jl-mode';
  mode.setAttribute('role','group');
  mode.setAttribute('aria-label','Job Lens mode');
  const modes = ['Simple','Advanced'].map((title,i) => {
    const b = create(mode,'button',title);
    b.type = 'button';
    b.onclick = () => {
      dismiss();
      section.scrollTop = 0;
      if (!!prefs.simpleMode !== (i === 0)) onChange('simpleMode', i === 0);
    };
    return b;
  });
  const activeProfile = create(header,'button');
  activeProfile.type = 'button';
  activeProfile.className = 'jl-profile';
  const activeName = create(activeProfile,'span');
  const tabs = create(header, 'nav');
  const filters = create(section, 'article');
  const appearance = create(section, 'article');
  const profilePage = create(section, 'article');
  const analysisPage=create(section,'article');
  const pages = [filters, appearance, profilePage, analysisPage];
  const simplePage = create(section,'article');
  const simpleBox = group(simplePage,'Hide jobs');
  const pills = create(simpleBox,'div');
  pills.className = 'jl-pills';
  pills.setAttribute('role','group');
  pills.setAttribute('aria-label','Hide jobs');
  const simpleButtons = Object.entries({
    simpleApplied:'Applied', simpleViewed:'Viewed', simplePromoted:'Promoted', simpleEasyApply:'Easy Apply'
  }).map(([key,title]) => {
    const b = create(pills,'button',title);
    b.type = 'button';
    b.name = key;
    b.onclick = () => onChange(key,!prefs[key]);
    return b;
  });
  toggle(simpleBox, 'simpleInstant', 'Hide immediately');
  create(simpleBox, 'small', 'Applies to Viewed and Applied. Leave off to keep the current card visible until you switch jobs.');
  const exclusions = group(simplePage,'Hide by title keywords');
  const excludedWords = field(exclusions,'simpleExcludeList','Hide by title keywords','textarea');
  excludedWords.rows = 2;
  excludedWords.placeholder = 'Python, Java, C#';
  excludedWords.spellcheck = false;
  excludedWords.style.marginTop = '8px';
  const hint = create(exclusions,'small','Separate keywords with commas or line breaks. Only the job title is checked.');
  hint.id = 'jl-simple-exclude-help';
  excludedWords.setAttribute('aria-describedby',hint.id);
  let activeTab = 0;
  const buttons = ['Filters', 'Interface', 'Profiles', 'Analysis'].map((label, index) => {
    const button = create(tabs, 'button', label);
    button.type = 'button';
    button.onclick = () => {
      dismiss();
      activeTab = index;
      pages.forEach((page, i) => {
        page.hidden = !!prefs.simpleMode || index !== i;
        buttons[i].setAttribute('aria-pressed', String(index === i));
      });
      section.scrollTop = 0;
    };
    return button;
  });
  buttons[0].onclick();
  activeProfile.onclick = () => buttons[2].click();

  function field(parent, key, label, type, choices) {
    const control = create(parent, type);
    control.setAttribute('aria-label', label);
    control.name = key;
    if (type === 'input') {
      control.type = 'number';
      control.min = '0';
      control.placeholder = label;
    }
    if (choices) {
      for (const [value, name] of Object.entries(choices)) create(control, 'option', name).value = value;
    }
    control.value = prefs[key] ?? '';
    control.oninput = () => onChange(key, control.value);
    controls.push(control);
    return control;
  }
  function options(parent, key, label) {
    toggle(parent, key, label);
    const group = create(parent, 'div');
    fields.set(key, group);
    return group;
  }
  function list(parent, key, label, example) {
    const area = field(options(parent, key, label), key + 'List', label, 'textarea');
    area.rows = 2;
    area.placeholder = example;
  }

  function group(parent, title) {
    const block = create(parent, 'div');
    block.className = 'jl-group';
    block.setAttribute('role','group');
    block.setAttribute('aria-label',title);
    create(block, 'h3', title);
    return block;
  }
  const analysisGroup=group(analysisPage,'Job analysis');
  toggle(analysisGroup,'analysisOn','Show summary');
  toggle(analysisGroup,'analysisHideEmpty','Hide empty sections');
  create(analysisGroup,'small','The summary appears above the description. Your choices are saved in the current profile.');
  const selection=group(analysisPage,'Summary sections');
  for (const f of JobLensAnalysis.fields) {
    toggle(selection,f.key,f.label);
    selection.lastElementChild.className='jl-check';
  }
  create(selection,'small','Job Lens analyzes available text on this device. Expand a row to check the source.');
  const hide = group(filters, 'Hide jobs');
  toggle(hide, 'hideApplied', 'Applied');
  toggle(hide, 'hideViewed', 'Viewed');
  toggle(hide, 'hidePromoted', 'Promoted');
  toggle(hide, 'hideReposted', 'Reposted');
  toggle(hide, 'hideDuplicates', 'Duplicates');
  toggle(hide, 'hideAgencies', 'Recruiting agencies');
  const relatedGroup = group(filters, 'Related jobs');
  const relatedOptions = options(relatedGroup, 'relatedOn', 'Filter recommendations');
  relatedOptions.className = 'jl-related';
  create(relatedOptions, 'small', 'Applies only below the LinkedIn notice about less relevant results. One matching title phrase is enough.');
  const phrases = field(relatedOptions, 'relatedWords', 'Title phrases', 'textarea');
  phrases.rows=2;
  phrases.placeholder='Any job title';
  create(relatedOptions,'small','Separate phrases with commas. React includes Frontend, and AI Engineer includes AI Native Engineer. Leave blank for all titles.');
  field(relatedOptions,'relatedMode','Workplace type','select',{
    auto:'Match LinkedIn search', remote:'Remote only', hybrid:'Hybrid only', office:'On-site only', any:'Any workplace type'
  });
  const relatedInfo=create(relatedOptions,'small');
  const historyGroup = group(filters, 'History');
  toggle(historyGroup, 'onlyNew', 'New to me');
  create(historyGroup, 'small', 'Hides jobs that appeared on screen during previous visits.');
  const clear = create(historyGroup, 'button');
  clear.type = 'button';
  explain(clear, clear, 'clear');
  const cleared = create(historyGroup,'small');
  cleared.setAttribute('role','status');
  cleared.style.color='#006554';
  cleared.hidden=true;
  clear.onclick = () => {
    dismiss();
    if (!window.confirm('Clear Advanced mode history for all profiles? Your applications and labels will stay intact.')) return;
    if (clearSeen()) {
      cleared.hidden=false;
      setText(cleared,'History cleared. Reloading alone will not add jobs back to history.');
    }
  };
  const exclude = group(filters, 'Exclude from results');
  create(exclude, 'small', 'Separate entries with commas or line breaks.');
  list(exclude, 'excludeCompanies', 'Companies', 'Full company name, e.g. Luxoft');
  list(exclude, 'excludeKeywords', 'Title keywords', 'Lead, Principal');
  list(exclude, 'excludeTech', 'Technologies', 'Java, Angular');
  list(exclude, 'excludeLanguages', 'Required languages', 'Polish, German');
  const terms = group(filters, 'Requirements');
  field(options(terms, 'maxYearsOn', 'Max. experience required'), 'maxYears', 'Years', 'input');
  const pay = options(terms, 'minSalaryOn', 'Minimum pay');
  field(pay, 'minSalary', 'Amount', 'input');
  field(pay, 'currency', 'Currency', 'select', {USD:'USD',EUR:'EUR',PLN:'PLN',GBP:'GBP'});
  field(pay, 'period', 'Pay period', 'select', {year:'Yearly',month:'Monthly',hour:'Hourly'});
  create(terms, 'small', 'Jobs with no pay listed or a different currency stay visible.');
  const info = create(terms, 'small');
  const view = group(appearance, 'Job list');
  toggle(view, 'compact', 'Compact cards');
  toggle(view, 'hideUpsell', 'Hide Premium offers');
  toggle(view, 'techBadges', 'Tech badges');
  toggle(view, 'freshJobs', 'Posted in the last 24 hours');
  toggle(view, 'quickActions', 'Quick actions');
  toggle(view, 'customLabels', 'Custom labels');
  const accent = group(appearance, 'Highlights');
  list(accent, 'highlightKeywords', 'Highlight titles', 'React, Full Stack');
  list(accent, 'negativeKeywords', 'Flag keywords', 'On-call, night shifts');
  create(accent, 'small', 'Separate entries with commas or line breaks.');
  const salary = group(appearance, 'Pay');
  toggle(salary, 'salaryHighlight', 'Highlight pay');
  const converter = options(salary, 'convertSalary', 'Convert pay');
  converter.className = 'jl-converter';
  function labeledField(key, label, choices) {
    const row = create(converter, 'label', label);
    const input = field(row, key, label, choices ? 'select' : 'input', choices);
    if (!choices) {
      input.step = 'any';
      input.placeholder = '—';
    }
    return input;
  }
  labeledField('targetCurrency', 'Currency', {USD:'USD',EUR:'EUR',PLN:'PLN',GBP:'GBP'});
  labeledField('targetPeriod', 'Pay period', {year:'Yearly',month:'Monthly',hour:'Hourly'});
  labeledField('hoursMonth', 'Hours per month').placeholder = '160';
  create(converter, 'small', 'Enter the value of one unit of each currency in Polish złoty.');
  for (const code of ['USD', 'EUR', 'GBP']) labeledField('fx' + code, '1 ' + code + ' in PLN');
  const activity = group(appearance, 'Job history');
  toggle(activity, 'firstSeen', 'First seen');
  toggle(activity, 'repostCount', 'Repeat listings');
  toggle(activity, 'companyHistory', 'Company history');

  const chooser = group(profilePage, 'Search profiles');
  create(chooser, 'small', 'Each Chrome tab can use a different profile. Changes are saved automatically to the selected profile.');
  const choices = create(chooser, 'div');
  choices.style.display = 'block';
  const actions = create(chooser, 'div');
  actions.className = 'jl-actions';
  const error = create(chooser,'aside');
  error.setAttribute('role','alert');
  error.hidden = true;
  function run(action) {
    const message = action() || '';
    setText(error, message);
    error.hidden = !message;
  }
  function actionButton(text, handler) {
    const button = create(actions, 'button', text);
    button.type = 'button';
    button.onclick = () => run(handler);
    return button;
  }
  function enterName(title, initial, apply) {
    const value = window.prompt(title, initial);
    return value === null ? '' : apply(value.trim());
  }
  actionButton('+ Create', () => enterName('New profile name', '', name => profiles.create(name,false)));
  actionButton('Duplicate', () => enterName('Name for the copy', profiles.current().name + ' · copy', name => profiles.create(name,true)));
  const rename = actionButton('Rename', () => enterName('New profile name', profiles.current().name, name => profiles.rename(name)));
  const remove = actionButton('Delete', () => {
    if (window.confirm('Delete profile “' + profiles.current().name + '” and its settings?')) return profiles.remove();
  });
  const profileFields = group(profilePage, 'Profile settings');
  create(profileFields, 'small', 'Green cards indicate matches. Job titles match the title only. Other fields also use the open description. A star (★) marks priorities.');
  create(profileFields, 'small', 'Separate entries with commas or line breaks.');
  function profileList(key, label, example) {
    const row = create(profileFields, 'label', label);
    row.className = 'jl-list';
    const area = field(row, key, label, 'textarea');
    area.rows = 2;
    area.placeholder = example;
  }
  profileList('profileTitles', 'Job titles', 'e.g. Full Stack');
  create(profileFields,'small','Titles ignore case, spaces and hyphens. React includes Frontend, and AI Engineer includes AI Native Engineer.');
  profileList('priorityList', 'Priority technologies', 'React, TypeScript, Node.js');
  profileList('profileHighlightList', 'Keywords to highlight', 'Frontend, Full Stack');
  profileList('excludeTechList', 'Excluded technologies', 'PHP, Java');
  toggle(profileFields, 'excludeTech', 'Hide jobs that mention these');
  let lastProfiles;
  function refreshProfiles() {
    const active = profiles.current(), list = profiles.list();
    const signature = JSON.stringify([active.id,list.map(({id,name,color})=>[id,name,color])]);
    if (signature === lastProfiles) return;
    lastProfiles = signature;
    activeProfile.style.setProperty('--jl-color', active.color);
    setText(activeName, 'Profile · ' + active.name);
    rename.hidden = remove.hidden = active.id === 'main';
    const focused = document.activeElement?.dataset?.profile;
    choices.replaceChildren();
    for (const {id,name,color} of list) {
      const row = create(choices, 'button');
      row.type = 'button';
      row.dataset.profile = id;
      row.className = 'jl-profile';
      row.style.setProperty('--jl-color',color);
      row.setAttribute('aria-pressed',String(id === active.id));
      create(row,'span',name);
      row.title = name;
      row.onclick = () => run(() => profiles.select(id));
      if (focused === id) row.focus({preventScroll:true});
    }
  }
  function update({related,hidden, total, unknown, seen, warning}) {
    const simple = !!prefs.simpleMode;
    const pressed = (b, value) => {
      if (b.getAttribute('aria-pressed') !== String(value)) b.setAttribute('aria-pressed',String(value));
    };
    modes.forEach((b,i) => pressed(b, simple === (i === 0)));
    simpleButtons.forEach(b => pressed(b, !!prefs[b.name]));
    activeProfile.hidden = tabs.hidden = simple;
    pages.forEach((page,i) => { page.hidden = simple || i !== activeTab; });
    simplePage.hidden = !simple;
    refreshProfiles();
    for (const control of controls) {
      const value = String(prefs[control.name] ?? '');
      if (control.value !== value) control.value = value;
    }
    for (const [key, input] of switches) input.checked = !!prefs[key];
    for (const [key, group] of fields) group.hidden = !prefs[key];
    setText(summary, prefs.enabled ? 'Job Lens · Hidden ' + hidden : 'Job Lens · Off');
    setText(clear, 'Clear history (' + seen + ')');
    if (seen) cleared.hidden=true;
    setText(relatedInfo, related ? 'Workplace type · '+related.mode+'. '+(related.total ?
      'Hidden '+related.hidden+' of '+related.total+'.' : 'No related jobs yet.') : 'Job Lens is off.');
    setText(info, 'Descriptions not loaded for ' + unknown + ' of ' + total + ' jobs. Open a job to check its requirements.');
    warningBox.hidden = !warning;
    setText(warningBox, warning || '');
  }
  const footer = create(panel, 'footer');
  footer.className = 'jl-reset';
  const result = create(footer, 'span');
  result.setAttribute('role','status');
  const reset = create(footer, 'button', 'Reset all');
  reset.type = 'button';
  reset.name = 'resetAll';
  let feedbackTimer;
  function resetPanel() {
    dismiss();
    clearTimeout(feedbackTimer);
    position = drag = null;
    suppressClick = false;
    panel.style.removeProperty('left');
    panel.style.removeProperty('bottom');
    buttons[0].onclick();
    section.scrollTop = section.scrollLeft = 0;
    for (const node of [error, cleared, warningBox]) {
      node.hidden = true;
      setText(node, '');
    }
    setText(result, '');
    result.removeAttribute('data-error');
  }
  reset.onclick = () => {
    dismiss();
    if (!window.confirm('Reset all Job Lens data?\n\nAll tabs will return to the default settings and built-in profiles. This permanently deletes custom profiles, history, labels and interview records in Job Lens. You cannot undo this. Your LinkedIn data will stay intact.')) return;
    const success = resetAll();
    clearTimeout(feedbackTimer);
    result.toggleAttribute('data-error', !success);
    setText(result, success ? 'Reset complete' : 'Reset incomplete');
    feedbackTimer = setTimeout(() => setText(result, ''), 4000);
  };
  return {panel, update, resetPanel};
};
