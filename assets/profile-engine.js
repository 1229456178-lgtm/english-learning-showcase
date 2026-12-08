/* Generated from the original vocabulary profile implementation. Do not edit calculation functions here. */
(function(){
const REPORT_CONFIG=SHOWCASE_CATALOG.reportConfig,PROGRESS_META=SHOWCASE_CATALOG.meta,MAX_HISTORY_PER_WORD=7;
let WORDS=[],activeProgress,state;
function reportConfig(){
  return REPORT_CONFIG[activeProgress]||{title:`${PROGRESS_META[activeProgress].label}学习进度册别学情`,order:[]}
}
function historyFor(w){const arr=state.history[String(w.id)]||[];return arr.length>MAX_HISTORY_PER_WORD?arr.slice(-MAX_HISTORY_PER_WORD):arr}
function latestLearningEvidenceFor(w){
  const h=historyFor(w);
  if(h.length){const e=h[h.length-1];return{choice:e.r==="√"?"known":"unknown",source:e.s||"history",at:e.t||""}}
  const c=state.check[w.id];
  if(c==="known"||c==="unknown")return{choice:c,source:"quick",at:""};
  return null
}
function currentMasteryChoiceFor(w){return latestLearningEvidenceFor(w)?.choice||null}
function reportBookOf(w){return String(w.group||"").trim().split(/\s+/)[0]||"其他"}
function unitLabelOf(w){
  const g=String(w.group||"");
  const starter=/Starter\s*Unit\s*(\d+)/i.exec(g),normal=/Unit\s*(\d+)/i.exec(g);
  if(starter)return `starter unit${starter[1]}`;
  if(normal)return `unit${normal[1]}`;
  return "其他";
}
function unitRank(w){
  const g=String(w.group||"");
  const m=g.match(/Unit\s*(\d+)/i),n=m?Number(m[1]):99;
  return /Starter/i.test(g)?n:n+20
}
function unitKeyOf(w){return `${reportBookOf(w)}|${unitLabelOf(w)}`}
function compactScopeLabel(key){
  const [book,unitRaw]=String(key).split("|"),unit=String(unitRaw||"");
  const starter=/starter\s*unit\s*(\d+)/i.exec(unit),normal=/unit\s*(\d+)/i.exec(unit);
  return starter?`${book}SU${starter[1]}`:normal?`${book}U${normal[1]}`:`${book}${unit}`
}
function quickUnitShortLabel(unit){
  const s=/starter\s*unit\s*(\d+)/i.exec(String(unit||"")),u=/unit\s*(\d+)/i.exec(String(unit||""));
  return s?`SU${s[1]}`:u?`U${u[1]}`:String(unit||"其他")
}
function quickFreqBand(w){return Number(w.freq)>=9?"高频":"一般"}
function quickWeightedEstimate(targetWords,sampleWords,answers){
  if(!targetWords.length||!sampleWords.length)return{rate:0,estimated:0,coveredStrata:0,totalStrata:0};
  const strata=new Map();
  targetWords.forEach(w=>{const k=`${reportBookOf(w)}|${quickFreqBand(w)}`;if(!strata.has(k))strata.set(k,{population:0,sample:0,correct:0});strata.get(k).population++});
  sampleWords.forEach(w=>{const k=`${reportBookOf(w)}|${quickFreqBand(w)}`;if(!strata.has(k))return;const d=strata.get(k);d.sample++;if(answers[w.id]==="known")d.correct++});
  const raw=sampleWords.filter(w=>answers[w.id]==="known").length/sampleWords.length;
  let weighted=0,covered=0;
  strata.forEach(d=>{const pr=d.sample?d.correct/d.sample:raw;weighted+=d.population*pr;if(d.sample)covered++});
  const rate=weighted/targetWords.length;
  return{rate,estimated:Math.round(targetWords.length*rate),coveredStrata:covered,totalStrata:strata.size}
}
function quickProfileSnapshot(task){
  const answers=task?.answers||{},currentIds=new Set(task?.ids||[]),cfg=reportConfig(),bookOrder=[...cfg.order],extraBooks=[...new Set(WORDS.map(reportBookOf).filter(x=>!bookOrder.includes(x)))],order=[...bookOrder,...extraBooks];
  const books=new Map(order.map(book=>[book,{book,population:0,tested:0,known:0,currentSample:0,currentKnown:0,units:new Map()}]));
  WORDS.forEach(w=>{
    const book=reportBookOf(w),unit=unitLabelOf(w),key=unitKeyOf(w);if(!books.has(book))books.set(book,{book,population:0,tested:0,known:0,currentSample:0,currentKnown:0,units:new Map()});
    const b=books.get(book);if(!b.units.has(key))b.units.set(key,{key,book,unit,label:compactScopeLabel(key),short:quickUnitShortLabel(unit),population:0,tested:0,known:0,currentSample:0,currentKnown:0,rank:unitRank(w)});
    const d=b.units.get(key),choice=currentMasteryChoiceFor(w);b.population++;d.population++;
    if(choice==="known"||choice==="unknown"){b.tested++;d.tested++;if(choice==="known"){b.known++;d.known++}}
    if(currentIds.has(w.id)){b.currentSample++;d.currentSample++;if(answers[w.id]==="known"){b.currentKnown++;d.currentKnown++}}
  });
  const rows=[...books.values()].filter(b=>b.population>0).map(b=>{
    const units=[...b.units.values()].sort((a,z)=>a.rank-z.rank).map(u=>({...u,rate:u.tested?u.known/u.tested:null,coverage:u.population?u.tested/u.population:0,currentRate:u.currentSample?u.currentKnown/u.currentSample:null}));
    return{...b,rate:b.tested?b.known/b.tested:null,coverage:b.population?b.tested/b.population:0,currentRate:b.currentSample?b.currentKnown/b.currentSample:null,units}
  });
  return{books:rows,units:rows.flatMap(b=>b.units)}
}
function quickGapDiagnosis(profile){
  const tested=profile.units.filter(u=>u.tested>0),confirmed=tested.filter(u=>u.tested>=3&&u.rate<.6).sort((a,b)=>a.rate-b.rate||b.tested-a.tested),suspected=tested.filter(u=>!(u.tested>=3&&u.rate<.6)&&u.rate<.6).sort((a,b)=>a.rate-b.rate||b.tested-a.tested),uncovered=profile.units.filter(u=>u.tested===0);
  const fmt=arr=>arr.length?arr.slice(0,3).map(u=>`${u.label} ${Math.round(u.rate*100)}%`).join("、"):"暂无";
  return{confirmed,suspected,uncovered,confirmedText:fmt(confirmed),suspectedText:fmt(suspected)}
}
function recommendedWeakUnitKeys(report){
  return (report?.profile?.units||[]).filter(u=>u.tested>0&&u.rate!==null).sort((a,b)=>a.rate-b.rate||b.tested-a.tested||a.rank-b.rank).slice(0,3).map(u=>u.key)
}
function buildCumulativeVocabularyProfileReport(){
  const answers={},testedWords=WORDS.filter(w=>{
    const choice=currentMasteryChoiceFor(w);
    if(choice==="known"||choice==="unknown"){answers[w.id]=choice;return true}
    return false
  });
  if(!testedWords.length)return null;
  const allCorrect=testedWords.filter(w=>answers[w.id]==="known").length,allRate=allCorrect/testedWords.length;
  const estimate=quickWeightedEstimate(WORDS,testedWords,answers);
  const highSample=testedWords.filter(w=>Number(w.freq)>=9),highCorrect=highSample.filter(w=>answers[w.id]==="known").length,highRate=highSample.length?highCorrect/highSample.length:null;
  const profile=quickProfileSnapshot(null),gaps=quickGapDiagnosis(profile),cfg=reportConfig();
  const books=cfg.order.map(book=>{
    const population=WORDS.filter(w=>reportBookOf(w)===book).length,items=testedWords.filter(w=>reportBookOf(w)===book);
    if(!population)return null;
    const correct=items.filter(w=>answers[w.id]==="known").length,rate=items.length?correct/items.length:null;
    return{book,population,sample:items.length,correct,rate,estimated:rate===null?null:Math.round(population*rate)}
  }).filter(Boolean);
  const totalUnits=new Set(WORDS.map(unitKeyOf)).size,coveredUnits=new Set(testedWords.map(unitKeyOf)).size,coverage=testedWords.length/WORDS.length;
  return{
    cumulative:true,scopeActive:false,scopeLabels:[],scopeWords:WORDS.length,
    sampleTotal:testedWords.length,reportSampleTotal:testedWords.length,fallback:0,
    coveredUnits,totalUnits,allCorrect,allRate,targetCorrect:allCorrect,targetRate:allRate,
    estimate,highSample:highSample.length,highCorrect,highRate,books,profile,gaps,
    level:{label:"累计词汇画像",note:`已覆盖 ${Math.round(coverage*100)}% 词库 · ${coveredUnits}/${totalUnits} 个单元`},
    totalVocabulary:WORDS.length,progressLabel:PROGRESS_META[activeProgress]?.label||activeProgress,
    createdAt:new Date().toISOString(),coverage
  }
}
function build(id,records){activeProgress=id;WORDS=ShowcaseLearning.words(id);state=records;const report=buildCumulativeVocabularyProfileReport();if(report)return report;const profile=quickProfileSnapshot(null);return {sampleTotal:0,totalVocabulary:WORDS.length,coveredUnits:0,totalUnits:profile.units.length,allCorrect:0,allRate:null,estimate:{estimated:null,rate:null},highSample:0,highCorrect:0,highRate:null,profile:profile,gaps:quickGapDiagnosis(profile)};}
window.ShowcaseProfile={build:build,recommended:recommendedWeakUnitKeys};
})();
