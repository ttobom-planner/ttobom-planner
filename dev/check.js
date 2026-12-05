// 계획 생성 로직 전수 검사: node test/check.js [planner.html]
const fs = require('fs'), vm = require('vm'), path = require('path');
const file = process.argv[2] || path.join(__dirname, 'planner.html');
const html = fs.readFileSync(file, 'utf8');
const js = html.split('<script>')[1].split('var EX=')[0];
const ctx = { document: { querySelector() {} }, localStorage: {} };
vm.createContext(ctx); vm.runInContext(js, ctx);
const { parseStudyScope, build, addD, pd, today, skipCount, lab } = ctx;

const fails = {}; let checked = 0;
function bad(kind, info) { (fails[kind] = fails[kind] || []).push(info); }

// ---------- 1. 범위 인식 ----------
const scopeCases = [
  ['78', 78], ['1~100p', 100], ['1-100p', 100], ['50~1p', 50], ['1단원, 2단원, 3단원', 3],
  ['파트1(챕터6), 파트2(챕터5)', 11], ['파트1(챕터6)', 6], ['1부(3장), 2부(4장), 3부(2장)', 9],
  ['파트1(챕터1~6), 파트2(챕터1~5)', 11], ['파트1(6), 파트2(5)', 11],
  ['기출 10회', 10], ['2026 기출 10회', 10], ['챕터12', 12], ['행정법 1~500p', 500],
  ['서론, 파트1(챕터3)', 4], ['1단원\n2단원', 2], ['민법', 1], ['', 0],
];
scopeCases.forEach(([t, n]) => {
  checked++; const sc = parseStudyScope(t);
  if (sc.items.length !== n) bad('범위 인식', `"${t.replace(/\n/g, '\\n')}" → ${sc.items.length}개 (기대 ${n})`);
});

// ---------- 1-2. 이미 공부한 곳 ----------
[['78','5',5,'6~78'],['1~100p','30',30,'31~100p'],['50~100p','60',11,'61~100p'],['50~100p','49',-1],['78','78',-2],['78','',0],['78','abc',-1],
 ['파트1(챕터6), 파트2(챕터5)','6',6,'파트2 챕터1~5'],['파트1(챕터6), 파트2(챕터5)','5',5,'파트1 챕터6 ~ 파트2 챕터5'],['챕터12','3',3,'챕터4~12']].forEach(([t,v,k,rest])=>{
  checked++;const sc=parseStudyScope(t),c=skipCount(sc,v);
  if(c!==k)bad('이미 공부한 곳 해석',`"${t}" + "${v}" → ${c} (기대 ${k})`);
  else if(rest&&lab(sc,[c,sc.items.length])!==rest)bad('이미 공부한 곳 라벨',`"${t}" + "${v}" → ${lab(sc,[c,sc.items.length])} (기대 ${rest})`);
});

// ---------- 2. 계획 생성 전수 검사 ----------
const START = '2026-12-07'; // 월요일
const wdSets = []; for (let m = 1; m < 128; m++) wdSets.push([0,1,2,3,4,5,6].filter(d => m >> d & 1));
const spans = [0, 1, 2, 3, 6, 7, 10, 14, 15, 20, 29, 30, 31, 45, 60, 90, 120, 180, 365, 900];
const Ns = ['1', '2', '3', '7', '15', '30', '31', '100', '파트1(챕터6), 파트2(챕터5)'];
const methods = [
  { method: 'x16', cyc: 'shrink' }, { method: 'x16', cyc: 'shift' },
  ...[1, 3, 7, 30, 50].flatMap(d => ['', '1', '3', '-1', '0'].map(r => ({ method: 'simple', days: String(d), rounds: r }))),
  { method: 'simple', days: '0', rounds: '' }, { method: 'simple', days: '2.5', rounds: '' },
  { method: 'forget' },
  ...[['20-10-5-3','day'],['3-1','day'],['1','day'],['50','day'],['1-2-4','per'],['2','per'],['100-1','per']].flatMap(([seq,unit]) => ['last','loop'].map(rep => ({ method: 'custom', seq, unit, rep }))),
];
const ex = {};
for (const m of methods) for (const [wi, wd] of wdSets.entries()) for (const sp of spans) for (const scope of Ns) for (const sk of ['', '1', 'half', 'last']) {
  const N0 = parseStudyScope(scope).items.length;
  if (sk && (wi % 9 || N0 < 2)) continue; // 이미 공부한 곳 조합은 요일 일부만 표본으로
  const skip = sk === '1' ? '1' : sk === 'half' ? String(Math.floor(N0 / 2)) : sk === 'last' ? String(N0 - 1) : '';
  const K = skip ? +skip : 0;
  const p = Object.assign({ cyc: 'shrink', days: '30', rounds: '' }, m, { scope, skip, start: START, target: addD(START, sp), wd });
  checked++;
  const key = `${m.method}/${m.cyc || ''}${m.seq ? '/' + m.seq + m.unit + m.rep : ''}/d${m.days || ''}/r${m.rounds || ''}/wd${wd.join('')}/+${sp}일/N=${scope}/skip${skip}`;
  let s; try { s = build(p); } catch (e) { bad('예외', key + ' ' + e.message); continue; }
  const N = parseStudyScope(scope).items.length;
  const avail = []; for (let d = START; d <= p.target; d = addD(d, 1)) if (wd.includes(pd(d).getDay())) avail.push(d);
  if (!s.length) { if (avail.length) bad('일정 0개(가능한 날 있음)', key); continue; }
  for (const x of s) {
    if (x.d < START || x.d > p.target) bad('기간 밖 날짜', key + ' ' + x.d);
    if (!wd.includes(pd(x.d).getDay())) bad('선택 안 한 요일', key + ' ' + x.d);
    if (!x.l) bad('빈 라벨', key);
  }
  if (avail.length > 800 && s[s.length - 1].d < avail[avail.length - 1] && m.method !== 'forget' && !(m.method === 'simple' && +m.rounds > 0))
    { const k = '800일 넘는 기간 잘림'; if (!ex[k]) { ex[k] = 1; bad(k, key + ' 마지막 ' + s[s.length - 1].d + ' / 목표 ' + p.target); } }
  if (m.method === 'forget') {
    const byL = {};
    s.forEach(x => { const g = x.l.split(' · ').pop(); (byL[g] = byL[g] || []).push(x); });
    for (const g in byL) {
      const a = byL[g];
      if (a[0].r !== 0 && !(K && a[0].i[0] === 0 && a[0].i[1] === K)) bad('망각곡선: 학습 전 복습', key + ' ' + g);
      for (let i = 1; i < a.length; i++) if (a[i].d <= a[i - 1].d) { bad('망각곡선: 복습이 같은 날/역순', key + ' ' + g + ' ' + a[i].d); break; }
    }
    continue;
  }
  // 회독형: 하루 1개, 날짜 증가, 각 회독이 전체 범위를 덮는지
  for (let i = 1; i < s.length; i++) if (s[i].d <= s[i - 1].d) { bad('같은 날 2개 이상', key); break; }
  const rounds = {}; s.forEach(x => (rounds[x.r] = rounds[x.r] || []).push(x));
  const rs = Object.keys(rounds).map(Number);
  for (const r of rs) {
    const cnt = rounds[r].length, full = rounds[r][0].p;
    if (cnt !== full) bad('마지막 회독이 범위 일부만 다룸', `${key} ${r}회독 ${cnt}/${full}일`);
    const iv = rounds[r].map(x => x.i), st = r === 1 ? K : 0;
    if (iv[0][0] !== st || iv[iv.length - 1][1] !== N || iv.some((v, j) => j && v[0] !== iv[j - 1][1]))
      bad('회독 범위가 빈틈/겹침', `${key} ${r}회독 ${JSON.stringify(iv).slice(0, 60)}`);
  }
  if (m.method === 'simple' && /^\d+$/.test(m.rounds) && +m.rounds > 0 && rs.length > +m.rounds) bad('목표 회독 수 초과', key);
}

// ---------- 결과 ----------
console.log(`검사 ${checked.toLocaleString()}건`);
const kinds = Object.keys(fails);
if (!kinds.length) console.log('문제 없음');
kinds.forEach(k => {
  console.log(`\n✗ ${k}: ${fails[k].length.toLocaleString()}건`);
  fails[k].slice(0, 4).forEach(x => console.log('   ' + x));
});
process.exit(kinds.length ? 1 : 0);
