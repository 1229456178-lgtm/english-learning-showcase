(function () {
  'use strict';
  var catalog=window.SHOWCASE_CATALOG;
  var readingIds={'8s':'wu',junior_liu:'liu',junior_zhang:'zhang'};
  function json(key,fallback){try{return JSON.parse(ShowcaseStore.getItem(key)||'null')||fallback;}catch(_){return fallback;}}
  function normalize(text){return String(text||'').toLowerCase().replace(/[’‘]/g,"'").replace(/…/g,'...').replace(/\s+/g,' ').replace(/^[\s.,!?;:]+|[\s,!?;:]+$/g,'').trim();}
  function words(id){return (catalog.banks[catalog.profiles[id]]||[]).map(function(w){return {id:w[0],word:w[1],meaning:w[2],group:w[3],freq:w[4],order:w[5]};});}
  function findWord(id,text){
    var term=normalize(text),bank=words(id),exact=bank.find(function(w){return normalize(w.word)===term;});
    if(exact)return exact;
    // Only fall back to common inflections when no exact entry exists.
    if(!/^[a-z]+$/.test(term))return null;
    var variants=[];
    if(/ies$/.test(term))variants.push(term.slice(0,-3)+'y');
    if(/s$/.test(term)&&!/(ss|us|is)$/.test(term))variants.push(term.slice(0,-1));
    if(/(ches|shes|xes|zes|oes)$/.test(term))variants.push(term.slice(0,-2));
    if(/ed$/.test(term)){variants.push(term.slice(0,-1),term.slice(0,-2));if(/([a-z])\1ed$/.test(term))variants.push(term.slice(0,-3));}
    if(/ing$/.test(term)){variants.push(term.slice(0,-3),term.slice(0,-3)+'e');if(/([a-z])\1ing$/.test(term))variants.push(term.slice(0,-4));}
    return bank.find(function(w){return variants.indexOf(normalize(w.word))>=0;})||null;
  }
  function loadState(id){
    var raw=json(catalog.keys[id],{});
    raw.history=raw.history||{};raw.check=raw.check||{};raw.review=raw.review||{};raw.reveal=raw.reveal||{};raw.quickStats=raw.quickStats||{};
    if(id==='junior_liu')words(id).forEach(function(w){
      var marks=catalog.seed[normalize(w.word)];
      if(!marks||(raw.history[w.id]&&raw.history[w.id].length))return;
      raw.history[w.id]=Array.from(marks).slice(-7).map(function(r){return {r:r,s:'import',t:''};});
      raw.review[w.id]=Object.assign({},raw.review[w.id],{cleared:marks.slice(-1)==='√',lastSpellCorrect:marks.slice(-1)==='√'});
    });
    return raw;
  }
  function readingEntries(id){
    var entries=json('reading_wordbook_v1:'+id,[]);
    // Preserve bookmarks made before this shared wordbook existed.
    var legacy=json('reading_vocab_bank:'+(readingIds[id]||id),[]);
    legacy.forEach(function(item){
      var colon=item.indexOf(':'),text=item.slice(colon+1),key=normalize(text);
      if(!entries.some(function(e){return normalize(e.word)===key;}))entries.push({word:text,meaning:'',kind:colon>=0?item.slice(0,colon):'单词',legacy:true});
    });
    return entries;
  }
  function hasEvidence(raw,word){return !!(word&&((raw.history[word.id]||[]).length||raw.check[word.id]==='known'||raw.check[word.id]==='unknown'));}
  function isRecorded(id,text){var raw=loadState(id);return hasEvidence(raw,findWord(id,text))||readingEntries(id).some(function(e){return normalize(e.word)===normalize(text);});}
  function markUnfamiliar(id,item){
    var raw=loadState(id),word=findWord(id,item.text),now=new Date().toISOString(),added=!isRecorded(id,item.text);
    if(word){
      var history=raw.history[word.id]||[],last=history[history.length-1];
      if(!last||last.r!=='×'||last.s!=='reading')history.push({r:'×',s:'reading',t:now});
      raw.history[word.id]=history.slice(-7);
      raw.review[word.id]=Object.assign({},raw.review[word.id],{cleared:false,lastSpellCorrect:false});
      raw.reveal[word.id]=true;
      ShowcaseStore.setItem(catalog.keys[id],JSON.stringify(raw));
    }else{
      var entries=readingEntries(id),entry=entries.find(function(e){return normalize(e.word)===normalize(item.text);});
      var detail={word:item.text,meaning:item.meaning||'',context:item.ctx||'',kind:item.kind||'单词',updatedAt:now};
      if(entry)Object.assign(entry,detail);else entries.push(detail);
      ShowcaseStore.setItem('reading_wordbook_v1:'+id,JSON.stringify(entries));
    }
    return {added:added,word:word};
  }
  function unfamiliar(id){
    var raw=loadState(id),pending=words(id).filter(function(w){var h=raw.history[w.id]||[],last=h[h.length-1];return (raw.review[w.id]&&!raw.review[w.id].cleared)||(last&&last.r==='×')||(!last&&raw.check[w.id]==='unknown');});
    readingEntries(id).forEach(function(entry){if(!pending.some(function(w){return normalize(w.word)===normalize(entry.word);}))pending.push(entry);});
    return pending;
  }
  function summary(id){
    var raw=loadState(id),bank=words(id),done=0;
    var prefix='reading_flow_v1:'+(readingIds[id]||id)+':';
    var records=ShowcaseStore.exportData().records;
    Object.keys(records).filter(function(k){return k.indexOf(prefix)===0;}).forEach(function(k){var flow=json(k,{});done+=Object.values(flow.completedSections||{}).filter(Boolean).length;});
    return {learned:bank.filter(function(w){return hasEvidence(raw,w);}).length,records:bank.reduce(function(n,w){return n+(raw.history[w.id]||[]).length;},0),pending:unfamiliar(id).length,sections:done};
  }
  window.ShowcaseLearning={normalize:normalize,words:words,findWord:findWord,loadState:loadState,isRecorded:isRecorded,markUnfamiliar:markUnfamiliar,unfamiliar:unfamiliar,summary:summary};
})();
