(function () {
  'use strict';
  var profiles=[
    {id:'junior_liu',label:'初中（刘）',words:1004,range:'七上 Starter U1 — 八上 U4',passages:3},
    {id:'junior_zhang',label:'初中（张）',words:1266,range:'七上 Starter U1 — 八上 U8',passages:2}
  ];
  var activeProfile='junior_liu';
  if(!profiles.some(function(p){return p.id===activeProfile;}))activeProfile='junior_liu';
  var currentRoute='',currentCase='zhang',frame=null;
  var main=document.getElementById('main'),selector=document.getElementById('profileSelect');
  var paths={book:'<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4V4Zm16 0h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-3h3V4Z"/>',sound:'<path d="m10 5-5 4H2v6h3l5 4V5Zm5 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',article:'<path d="M5 3h14v18H5V3Zm4 5h6M9 12h6m-6 4h4"/>',camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3V7Z"/><circle cx="12" cy="13" r="4"/>'};
  function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';}
  paths.upload='<path d="M5 3h9l5 5v13H5V3Zm9 0v6h5M12 18v-6m-3 3 3-3 3 3"/>';
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function profile(){return profiles.find(function(p){return p.id===activeProfile;});}
  function toast(message){var el=document.getElementById('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(function(){el.classList.remove('visible');},2400);}
  function stopFrame(){if(frame)frame.contentWindow.postMessage({source:'english-showcase-parent',type:'stop'},location.protocol==='file:'?'*':location.origin);try{speechSynthesis.cancel();}catch(_){}}
  function setProfile(id){if(!profiles.some(function(p){return p.id===id;}))return;activeProfile=id;selector.value=id;ShowcaseStore.setItem('activeProfile',id);}
  profiles.forEach(function(p){selector.add(new Option(p.label,p.id));});selector.value=activeProfile;
  selector.addEventListener('change',function(){stopFrame();setProfile(selector.value);render();});
  document.querySelector('.skip-link').onclick=function(e){e.preventDefault();main.focus();};
  function openRoadmap(){document.getElementById('roadmapDialog').showModal();}
  document.querySelector('#roadmapDialog .dialog-close').onclick=document.getElementById('closeRoadmap').onclick=function(){document.getElementById('roadmapDialog').close();};
  document.getElementById('roadmapDialog').addEventListener('click',function(e){if(e.target===this)this.close();});
  document.getElementById('viewRealCases').onclick=function(){document.getElementById('roadmapDialog').close();location.hash='cases';};
  function showWordbook(){
    var entries=ShowcaseLearning.unfamiliar(activeProfile),dialog=document.getElementById('wordbookDialog');
    document.getElementById('wordbookTitle').textContent=profile().label+' · 生词本（'+entries.length+'）';
    document.getElementById('wordbookContent').innerHTML=entries.length?'<ul class="wordbook-list">'+entries.map(function(w){return '<li><b>'+esc(w.word)+'</b><span>'+esc(w.meaning||'—')+'</span></li>';}).join('')+'</ul>':'<p class="empty-note">暂无生词</p>';
    dialog.showModal();
  }
  document.getElementById('closeWordbook').onclick=function(){document.getElementById('wordbookDialog').close();};
  document.getElementById('wordbookStudy').onclick=function(){document.getElementById('wordbookDialog').close();};
  document.getElementById('wordbookDialog').addEventListener('click',function(e){if(e.target===this)this.close();});
  function home(){
    var p=profile(),s=ShowcaseLearning.summary(activeProfile),report=ShowcaseProfile.build(activeProfile,ShowcaseLearning.loadState(activeProfile));
    var pct=function(rate){return rate===null?'—':Math.round(rate*100)+'%';};
    var gaps=report.gaps;
    return '<div class="page home-page"><section class="home-utilities" aria-label="功能区"><button class="ui-btn" data-roadmap>'+icon('camera')+'拍照批改</button><button class="ui-btn utility-upload" aria-disabled="true" title="规划功能，仅作展示">'+icon('upload')+'上传篇章</button></section>'+
      '<div class="home-learning-layout"><section class="learning-profile" aria-labelledby="learningProfileTitle"><div class="profile-heading"><div><h1 id="learningProfileTitle">学习画像</h1></div><div class="home-consolidation"><label for="homeStudyCount">巩固数量</label><select id="homeStudyCount" aria-label="智能巩固数量">'+[5,10,15,20,30,50,80,100].map(function(n){return '<option value="'+n+'">'+n+'个</option>';}).join('')+'</select><button class="ui-btn primary" data-smart-study '+(report.sampleTotal?'':'disabled title="请先完成快速检测"')+'>智能巩固</button></div></div>'+
      '<div class="profile-metrics"><article class="profile-metric"><h2>已学词汇</h2><b>'+s.learned+'</b><p>词库共 '+p.words+' 个词 / 词组</p></article><article class="profile-metric good"><h2>当前掌握率</h2><b>'+pct(report.allRate)+'</b><p>'+report.allCorrect+' / '+report.sampleTotal+' 个有学习证据词已掌握</p></article><article class="profile-metric"><h2>核心高频词掌握率</h2><b>'+pct(report.highRate)+'</b><p>'+report.highCorrect+' / '+report.highSample+' 个已测高频词</p></article><article class="profile-metric"><h2>完成精读段落</h2><b>'+s.sections+'</b></article></div>'+
      '<section class="profile-book-section"><h2>册别掌握率总览</h2><div class="profile-books">'+report.profile.books.map(function(b){var rate=pct(b.rate);return '<div class="profile-book-row"><b>'+esc(b.book)+'</b><div class="profile-book-track" role="progressbar" aria-label="'+esc(b.book)+'掌握率" aria-valuemin="0" aria-valuemax="100" '+(b.rate===null?'aria-valuetext="暂无学习证据"':'aria-valuenow="'+Math.round(b.rate*100)+'"')+'><i style="width:'+(b.rate===null?0:Math.round(b.rate*100))+'%"></i></div><strong>'+rate+'</strong><span>证据 '+b.tested+'/'+b.population+'</span></div>';}).join('')+'</div></section></section>'+
      '<section class="module-grid" aria-label="学习入口">'+[
        ['vocab','book','单词速记','检测 · 记忆 · 拼写',p.words+' 个词 / 词组'],
        ['phonics','sound','自然拼读','听音 · 分块 · 拼读','8 章 · 20 道巩固题'],
        ['reading','article','篇章精读','听读 · 积累 · 表达',p.passages+' 篇']
      ].map(function(m){return '<a class="module-card" href="#'+m[0]+'"><div class="module-icon">'+icon(m[1])+'</div><h2>'+m[2]+'</h2><p>'+m[3]+'</p><div class="card-bottom"><span>'+m[4]+'</span><b aria-hidden="true">→</b></div></a>';}).join('')+'</section></div></div>';
  }
  function caseData(){return SHOWCASE_CASES.find(function(c){return c.id===currentCase;})||SHOWCASE_CASES[0];}
  function caseViewed(id){return !!ShowcaseStore.getItem('case:viewed:'+id);}
  function statusCounts(){var viewed=SHOWCASE_CASES.filter(function(c){return caseViewed(c.id);}).length;return '<span>待查看 <b>'+(SHOWCASE_CASES.length-viewed)+'</b></span><i>|</i><span>生成中 <b>0</b></span><i>|</i><span>已查看 <b>'+viewed+'</b></span>';}
  function markCaseViewed(){var c=caseData();if(!caseViewed(c.id))ShowcaseStore.setItem('case:viewed:'+c.id,new Date().toISOString());var counts=document.getElementById('caseCounts');if(counts)counts.innerHTML=statusCounts();}
  function casesPage(){
    var c=caseData();
    return '<div class="page cases-page"><div class="case-toolbar"><button class="ui-btn" data-roadmap>'+icon('camera')+'拍照批改<small class="planned-label">规划功能</small></button><label class="sr-only" for="caseSelect">学习单日期</label><select id="caseSelect" aria-label="学习单日期">'+SHOWCASE_CASES.map(function(item){return '<option value="'+item.id+'"'+(item.id===c.id?' selected':'')+'>'+item.date+' · '+item.student+'</option>';}).join('')+'</select><div class="case-counts" id="caseCounts" aria-live="polite">'+statusCounts()+'</div><div class="pdf-actions"><a class="ui-btn compact" data-view-pdf href="'+c.pdf+'" target="_blank" rel="noopener">打开 PDF</a><a class="ui-btn compact" data-view-pdf href="'+c.pdf+'" download="'+c.student+'_'+c.date+'英语订正学习单.pdf">下载</a><button class="ui-btn compact" id="printPdf">打印</button></div></div><div class="worksheet-viewer" id="casePreview" role="document" aria-label="'+esc(c.student)+' '+c.date+'原始学习单">'+c.pages.map(function(page,i){return '<img src="'+page+'" alt="'+esc(c.student)+'原始学习单第'+(i+1)+'页" '+(i?'loading="lazy"':'fetchpriority="high"')+'>';}).join('')+'</div></div>';
  }
  function bindPage(){
    var homeLayout=main.querySelector('.home-learning-layout');
    if(homeLayout){
      var actions=document.createElement('section');actions.className='home-actions';actions.setAttribute('aria-label','学习操作');
      var row=document.createElement('div');row.className='home-action-row';
      row.append(main.querySelector('.home-utilities'),main.querySelector('.home-consolidation'));
      actions.append(row,homeLayout.querySelector('.module-grid'));
      homeLayout.before(actions);
      main.querySelector('#homeStudyCount').value='10';
      main.querySelectorAll('.module-card').forEach(function(card){
        var motto=document.createElement('span');motto.className='module-motto';
        motto.textContent=card.hash==='#vocab'?'轻松趣味':card.hash==='#phonics'?'AI互动':'内化吸收';
        card.append(motto);
      });
    }
    main.querySelectorAll('[data-roadmap]').forEach(function(b){b.onclick=openRoadmap;});
    main.querySelectorAll('[data-wordbook]').forEach(function(b){b.onclick=showWordbook;});
    main.querySelectorAll('[data-smart-study]').forEach(function(b){b.onclick=function(){location.hash='vocab/consolidate/'+document.getElementById('homeStudyCount').value;};});
    var select=document.getElementById('caseSelect');if(select)select.onchange=function(){currentCase=select.value;location.hash='cases/'+currentCase;};
    var firstPage=main.querySelector('#casePreview img');
    if(firstPage){if(firstPage.complete&&firstPage.naturalWidth)markCaseViewed();else firstPage.addEventListener('load',markCaseViewed,{once:true});}
    main.querySelectorAll('[data-view-pdf]').forEach(function(a){a.addEventListener('click',markCaseViewed);});
    var print=document.getElementById('printPdf');if(print)print.onclick=function(){markCaseViewed();window.open(caseData().pdf,'_blank','noopener');toast('在 PDF 预览中选择打印');};
  }
  function render(){
    var bits=(location.hash.slice(1)||'home').split('/'),route=bits[0];
    if(['home','vocab','phonics','reading','cases'].indexOf(route)<0)route='home';
    if(route==='vocab'&&bits[1]==='profile')route='home';
    stopFrame();frame=null;
    if(route==='cases')currentCase=SHOWCASE_CASES.some(function(c){return c.id===bits[1];})?bits[1]:'zhang';
    currentRoute=route;
    document.querySelectorAll('[data-route]').forEach(function(a){a.classList.toggle('active',a.dataset.route===route);if(a.dataset.route===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.title=({home:'首页',vocab:'单词速记',phonics:'自然拼读',reading:'篇章精读',cases:'个性化作业'})[route]+' · 英语学习工作台';
    if(['vocab','phonics','reading'].indexOf(route)>=0){
      var action=route==='vocab'&&bits[1]==='consolidate'?'&action=consolidate&count='+([5,10,15,20,30,50,80,100].indexOf(Number(bits[2]))>=0?Number(bits[2]):10):'';
      main.innerHTML='<iframe class="module-host" id="moduleFrame" title="'+document.title+'" src="modules/'+route+'.html?v=20261209d&profile='+encodeURIComponent(activeProfile)+action+'"></iframe><div class="frame-state" id="frameState" role="status"></div>';
      frame=document.getElementById('moduleFrame');
    }else{main.innerHTML=route==='home'?home():casesPage();bindPage();window.scrollTo(0,0);}
  }
  function download(data){var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='英语学习记录_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);toast('本机学习记录已导出');}
  function exportData(){var data=ShowcaseStore.exportData();if(frame){window.pendingShowcaseExport=data;frame.contentWindow.postMessage({source:'english-showcase-parent',type:'export'},location.protocol==='file:'?'*':location.origin);setTimeout(function(){if(window.pendingShowcaseExport){download(window.pendingShowcaseExport);window.pendingShowcaseExport=null;}},1000);}else download(data);}
  document.getElementById('backupButton').onclick=exportData;
  window.addEventListener('message',function(event){
    if(!frame||event.source!==frame.contentWindow||!event.data||event.data.source!=='english-showcase')return;
    if(location.protocol!=='file:'&&event.origin!==location.origin)return;
    var m=event.data;
    if(m.type==='profile')setProfile(m.payload);
    if(m.type==='notice')toast(m.payload);
    if(m.type==='saved'){var status=document.getElementById('frameState');if(status){status.textContent=m.payload.available?'已保存':'本次记录仅保留在当前页面';status.classList.add('visible');clearTimeout(status.timer);status.timer=setTimeout(function(){status.classList.remove('visible');},1800);}}
    if(m.type==='export'&&window.pendingShowcaseExport){var data=window.pendingShowcaseExport;data.records=Object.assign(data.records,m.payload.records);window.pendingShowcaseExport=null;download(data);}
  });
  window.addEventListener('hashchange',render);window.addEventListener('pagehide',stopFrame);render();
})();
