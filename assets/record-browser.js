/* Navigation is collapsible; the adjacent learning records remain fully open. */
(function(){
  'use strict';
  function level(rate){return rate===null?'none':rate<.6?'low':rate<.8?'mid':'high';}
  function mastery(item,label){
    var rate=item?item.rate:null,percent=rate===null?null:Math.round(rate*100);
    return '<span class="directory-mastery '+level(rate)+'"><span class="directory-track"><i style="width:'+(percent||0)+'%"></i></span><b aria-label="'+esc(label)+'掌握率">'+(percent===null?'—':percent+'%')+'</b></span>';
  }
  renderGroupedLearningRecords=function(allWords){
    var books=groupedLearningWords(allWords),profile=quickProfileSnapshot(null);
    if(!books.length)return '<div class="empty">当前错误频次下没有符合的单词。</div>';
    var open=new Set(Array.from(document.querySelectorAll('.record-directory details[open]')).map(function(el){return el.dataset.book;}));
    var links=books.map(function(b,bi){
      var stats=profile.books.find(function(x){return x.book===b.book;});
      return '<details data-book="'+esc(b.book)+'" '+(open.has(b.book)?'open':'')+'><summary data-record-target="record-book-'+bi+'"><span>'+esc(b.book)+'</span>'+mastery(stats,b.book)+'</summary><div class="directory-units">'+b.units.map(function(u,ui){
        var item=profile.units.find(function(x){return x.book===b.book&&x.unit===u.unit;});
        return '<button type="button" data-record-target="record-unit-'+bi+'-'+ui+'"><span>'+esc(u.unit)+'</span>'+mastery(item,b.book+u.unit)+'</button>';
      }).join('')+'</div></details>';
    }).join('');
    var content=books.map(function(b,bi){return '<section class="record-book-content" id="record-book-'+bi+'"><h3>'+esc(b.book)+'</h3>'+b.units.map(function(u,ui){return '<section class="record-unit-content" id="record-unit-'+bi+'-'+ui+'"><h4>'+esc(b.book)+'｜'+esc(u.unit)+'<small>'+u.count+' 个词</small></h4><div class="unit-word-grid">'+u.items.map(function(w){var empty=!historyFor(w).length;return '<div class="word-record-chip '+(empty?'unlearned':'')+'" title="'+esc(w.meaning)+'"><div class="record-word">'+esc(w.word)+'</div><div class="record-circles">'+(empty?'<span class="record-placeholder" title="未学习"></span>':recordMarks(w))+'</div></div>';}).join('')+'</div></section>';}).join('')+'</section>';}).join('');
    return '<div class="record-browser"><nav class="record-directory" aria-label="册别与单元目录">'+links+'</nav><div class="record-content" tabindex="0" aria-label="单词卡片">'+content+'</div></div>';
  };
  var renderOriginal=renderProgressReport;
  renderProgressReport=function(){
    renderOriginal();
    var head=document.querySelector('#primaryReport>.report-head');if(head)head.remove();
    var title=document.querySelector('.learning-record-head>h3');if(title)title.remove();
    var tools=document.querySelector('.learning-record-tools'),filter=document.getElementById('recordErrorFilter');
    if(tools&&filter){
      filter.hidden=true;filter.style.display='none';
      var label=document.createElement('span');label.className='frequency-label';label.textContent='错误频次：';
      var group=document.createElement('div');group.className='frequency-options';group.setAttribute('role','radiogroup');group.setAttribute('aria-label','错误频次');
      group.innerHTML=[['all','不限'],['1-3','错过1–3次'],['4-7','错过4–7次']].map(function(item){return '<label class="frequency-pill"><input type="radio" name="recordFrequency" value="'+item[0]+'" '+(filter.value===item[0]?'checked':'')+'><span>'+item[1]+'</span></label>';}).join('');
      group.addEventListener('change',function(e){filter.value=e.target.value;filter.onchange();});
      tools.prepend(label,group);
      var meta=tools.querySelector('.record-filter-meta');if(meta)meta.textContent=meta.textContent.replace(/^全部/,'不限');
    }
    document.querySelectorAll('[data-record-target]').forEach(function(control){control.addEventListener('click',function(){
      var pane=document.querySelector('.record-content'),target=document.getElementById(control.dataset.recordTarget);
      if(!pane||!target)return;
      document.querySelectorAll('[data-record-target]').forEach(function(el){el.classList.toggle('active',el===control);});
      pane.scrollTo({top:pane.scrollTop+target.getBoundingClientRect().top-pane.getBoundingClientRect().top-12,behavior:'smooth'});
    });});
  };
  var originalDetect=renderDetect;
  renderDetect=function(){
    originalDetect();
    var head=document.getElementById('detectListHead');
    var text=document.createElement('span');text.className='meaning-question';text.textContent='我知道意思？';head.append(text);
  };
  recordErrorFilterByProgress[activeProgress]='all';
  ShowcaseVocabWorkspace.applySmartScope();
})();
