/* Presentation and scope controls around the preserved vocabulary algorithms. */
(function(){
  'use strict';
  var originalScopeData=scopeOptionsData;
  scopeOptionsData=function(){return originalScopeData().reverse();};
  var originalScopeRender=renderScopeSelector,smartScope=false,recordsInitialized=false;
  var heading=document.querySelector('.scope-panel-head');
  heading.querySelector('b').textContent='选择学习范围';
  heading.querySelector('small').remove();
  var presets=document.createElement('div');presets.className='scope-presets';
  var clear=document.getElementById('scopeClearBtn'),smart=document.createElement('button');
  smart.type='button';smart.id='scopeSmartBtn';smart.className='scope-clear';smart.textContent='智能推荐范围';
  presets.append(clear,smart);heading.append(presets);
  function applySmartScope(){
    var keys=recommendedWeakUnitKeys(buildCumulativeVocabularyProfileReport());
    if(!keys.length){smartScope=true;scopeSelectionByProgress[activeProgress]=[];renderBook();positionScopePanel();return false;}
    scopeSelectionByProgress[activeProgress]=keys;smartScope=true;renderBook();positionScopePanel();return true;
  }
  smart.onclick=applySmartScope;
  clear.onclick=function(){smartScope=false;scopeSelectionByProgress[activeProgress]=[];renderBook();positionScopePanel();};
  document.addEventListener('change',function(e){if(e.target.matches('#scopeOptions input'))smartScope=false;},true);
  renderScopeSelector=function(){
    originalScopeRender();
    var scope=currentScopeSet();
    document.getElementById('scopeBtnText').textContent='选择学习范围'+(smartScope?' · 智能推荐':scope.size?' · '+scope.size+'个单元':'');
    document.getElementById('scopeSelectBtn').setAttribute('aria-label','选择学习范围，当前'+(smartScope?'智能推荐范围':scope.size?scope.size+'个单元':'全部范围'));
    clear.classList.toggle('active',!smartScope&&!scope.size);
    smart.classList.toggle('active',smartScope);
    smart.disabled=!hasVocabularyProfileEvidence();
  };
  function meter(data,label){
    var rate=data&&data.rate!==null?Math.round(data.rate*100):null;
    var tested=data?data.tested:0,population=data?data.population:0;
    return '<span class="record-mastery"><span class="record-mastery-track" role="progressbar" aria-label="'+esc(label)+'掌握率" aria-valuemin="0" aria-valuemax="100" '+(rate===null?'aria-valuetext="暂无学习证据"':'aria-valuenow="'+rate+'"')+'><i style="width:'+(rate===null?0:rate)+'%"></i></span><b>'+(rate===null?'—':rate+'%')+'</b><small>证据 '+tested+'/'+population+'</small></span>';
  }
  renderGroupedLearningRecords=function(allWords){
    var books=groupedLearningWords(allWords),profile=quickProfileSnapshot(null);
    var openBooks=new Set(recordsInitialized?Array.from(document.querySelectorAll('.book-record-group[open]')).map(function(el){return el.dataset.recordBook;}):[]);
    var openUnits=new Set(recordsInitialized?Array.from(document.querySelectorAll('.unit-record-group[open]')).map(function(el){return el.dataset.recordUnit;}):[]);
    recordsInitialized=true;
    if(!books.length)return '<div class="empty record-filter-empty">当前筛选条件下没有符合的单词。</div>';
    return books.map(function(b){
      var bookStats=profile.books.find(function(item){return item.book===b.book;});
      return '<details class="book-record-group" '+(openBooks.has(b.book)?'open':'')+' data-record-book="'+esc(b.book)+'"><summary class="book-record-summary"><span>'+esc(b.book)+'</span>'+meter(bookStats,b.book)+'<span class="book-count">显示 '+b.count+' 个</span></summary><div class="book-record-body">'+b.units.map(function(u){
        var unitStats=profile.units.find(function(item){return item.book===b.book&&item.unit===u.unit;});
        var key=b.book+'-'+u.unit;
        return '<details class="unit-record-group" '+(openUnits.has(key)?'open':'')+' data-record-unit="'+esc(key)+'"><summary class="unit-record-summary"><span>'+esc(b.book)+'｜'+esc(u.unit)+'</span>'+meter(unitStats,b.book+u.unit)+'<span class="unit-count">'+u.count+' 个</span></summary><div class="unit-record-body"><div class="unit-word-grid">'+u.items.map(function(w){
          var unlearned=historyFor(w).length===0;
          return '<div class="word-record-chip '+(unlearned?'unlearned':'')+'" title="'+esc(w.meaning)+'"><div class="record-word">'+esc(w.word)+'</div><div class="record-circles">'+(unlearned?'<span class="record-placeholder" title="未学习"></span>':recordMarks(w))+'</div></div>';
        }).join('')+'</div></div></details>';
      }).join('')+'</div></details>';
    }).join('');
  };
  var originalReportRender=renderProgressReport;
  renderProgressReport=function(){
    originalReportRender();
    var button=document.getElementById('openLatestProfileBtn');
    if(button)button.remove();
    var cards=document.querySelector('#primaryReport .book-stat-grid');
    if(cards)cards.remove();
    var description=document.querySelector('#primaryReport .report-head p');
    if(description)description.textContent='每词保留最近7次学习记录；掌握率按最近一次有效结果计算。';
  };
  document.getElementById('startBatchBtn').textContent='智能巩固';
  document.getElementById('batchSize').value='5';
  renderBook();
  window.ShowcaseVocabWorkspace={applySmartScope:applySmartScope};
})();
