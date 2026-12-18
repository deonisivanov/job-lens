// Keep writes small as the history grows. Each bucket retains its last 128 IDs.
const JobLensHistory = (load, save) => {
  'use strict';
  const prefix = 'job-lens:history:v1:', interviewKey = 'job-lens:interviews:v1';
  const buckets = Array.from({length:32}, () => new Map());
  const companies = new Map(), reposts = new Map();
  const clean = value => String(value ?? '').trim().replace(/\s+/g,' ').toLowerCase().slice(0,200);
  const signature = c => c.company && c.title && c.place && JSON.stringify([c.company,c.title,c.place]);
  const bucketFor = id => {
    let n = 0;
    for (const char of id) n = (n * 31 + char.charCodeAt(0)) % buckets.length;
    return n;
  };
  function adjust(c, delta) {
    if (!c.company) return;
    const counts = companies.get(c.company) || {seen:0, applied:0};
    counts.seen += delta;
    if (c.applied) counts.applied += delta;
    if (counts.seen) companies.set(c.company,counts);
    else companies.delete(c.company);
    const key = c.reposted && signature(c);
    if (!key) return;
    const n = (reposts.get(key) || 0) + delta;
    if (n) reposts.set(key,n);
    else reposts.delete(key);
  }
  function list(key,limit) {
    const rows = load(key,[]);
    return Array.isArray(rows) ? rows.slice(-limit) : [];
  }
  function refresh(i) {
    const bucket = buckets[i];
    for (const old of bucket.values()) adjust(old,-1);
    bucket.clear();
    for (const row of list(prefix+i,128)) {
      if (!Array.isArray(row)) continue;
      const [id,first,company,title,place,applied,reposted] = row;
      if (typeof id !== 'string' || !Number.isFinite(first) || bucketFor(id)!==i) continue;
      bucket.set(id,{id,first,company:clean(company),title:clean(title),place:clean(place),applied,reposted});
    }
    for (const c of bucket.values()) adjust(c,1);
  }
  const getInterviews = () => new Set(list(interviewKey,1000).map(clean));
  let interviews = getInterviews();
  buckets.forEach((_,i)=>refresh(i));
  globalThis.addEventListener?.('storage', ({key}) => {
    if (!key || key===interviewKey) interviews = getInterviews();
    if (!key) buckets.forEach((_,i)=>refresh(i));
    else if (key.startsWith(prefix)) {
      const i = Number(key.slice(prefix.length));
      if (Number.isInteger(i) && buckets[i]) refresh(i);
    }
  });

  function record(c) {
    const id = clean(c.id);
    if (!id) return false;
    const i = bucketFor(id), bucket = buckets[i];
    const changed = old => !old || (c.applied && !old.applied) || (c.reposted && !old.reposted) ||
      (!old.company && clean(c.company)) || (!old.title && clean(c.title)) || (!old.place && clean(c.place));
    if (!changed(bucket.get(id))) return false;
    // Another tab may have written before its storage event reached us.
    refresh(i);
    const old = bucket.get(id);
    if (!changed(old)) return false;
    if (old) adjust(old,-1);
    const next = {
      id, first:old?.first || Date.now(),
      company:old?.company || clean(c.company), title:old?.title || clean(c.title),
      place:old?.place || clean(c.place), applied:!!(old?.applied || c.applied),
      reposted:!!(old?.reposted || c.reposted)
    };
    bucket.set(id,next);
    adjust(next,1);
    if (bucket.size>128) {
      const oldest = bucket.values().next().value;
      adjust(oldest,-1);
      bucket.delete(oldest.id);
    }
    save(prefix+i,Array.from(bucket.values(), r=>[r.id,r.first,r.company,r.title,r.place,r.applied,r.reposted]));
    return true;
  }
  function read(c) {
    const id = clean(c.id), company = clean(c.company);
    const counts = companies.get(company);
    const key = signature({company,title:clean(c.title),place:clean(c.place)});
    return {
      first:buckets[bucketFor(id)].get(id)?.first || 0, reposts:reposts.get(key) || 0,
      seen:counts?.seen || 0, applied:counts?.applied || 0, interview:interviews.has(company)
    };
  }
  function toggleInterview(c) {
    const company = clean(c.company);
    if (!company) return false;
    interviews = getInterviews();
    if (!interviews.delete(company)) interviews.add(company);
    if (interviews.size>1000) interviews.delete(interviews.values().next().value);
    save(interviewKey,[...interviews]);
    return interviews.has(company);
  }
  function clear() {
    companies.clear();
    reposts.clear();
    buckets.forEach((bucket,i)=>{ bucket.clear(); save(prefix+i,[]); });
  }
  function reload() {
    interviews=getInterviews();
    buckets.forEach((_,i)=>refresh(i));
  }
  return {record,read,clear,reload,toggleInterview};
};
