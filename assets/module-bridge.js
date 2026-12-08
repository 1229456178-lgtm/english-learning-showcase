(function () {
  'use strict';
  var module = document.body.dataset.module;
  var requested = new URLSearchParams(location.search).get('profile') || 'junior_liu';
  var toReading = { '8s': 'wu', junior_liu: 'liu', junior_zhang: 'zhang' };
  var fromReading = { wu: '8s', liu: 'junior_liu', zhang: 'junior_zhang' };
  function send(type, payload) {
    if (parent !== window) parent.postMessage({ source: 'english-showcase', type: type, module: module, payload: payload }, location.protocol === 'file:' ? '*' : location.origin);
  }
  function stop() {
    try { speechSynthesis.cancel(); } catch (_) {}
    if (module === 'phonics') { pageRunToken++; safeCancel(); }
    document.querySelectorAll('audio,video').forEach(function (a) { a.pause(); });
  }
  window.addEventListener('pagehide', stop);
  window.addEventListener('message', function (event) {
    if (event.source !== parent || !event.data || event.data.source !== 'english-showcase-parent') return;
    if (location.protocol !== 'file:' && event.origin !== location.origin) return;
    if (event.data.type === 'stop') stop();
    if (event.data.type === 'export') send('export', ShowcaseStore.exportData());
  });
  var savedTimer;
  window.addEventListener('showcase:saved', function () { clearTimeout(savedTimer); savedTimer = setTimeout(function () { send('saved', { available: ShowcaseStore.available }); }, 200); });
  if (module === 'vocab') {
    var originalUtterance=buildUtterance;
    buildUtterance=function(){var u=originalUtterance.apply(this,arguments);var voice=ShowcaseVoice.choose(speechSynthesis.getVoices(),'en-US');if(u&&voice)u.voice=voice;return u;};
    var oldSwitch = switchProgress;
    switchProgress = function (next) { oldSwitch(next); send('profile', next); };
    document.getElementById('progressSelect').onchange = function () { switchProgress(this.value); };
    if (new URLSearchParams(location.search).get('action') === 'consolidate') {
      var count=Number(new URLSearchParams(location.search).get('count'))||10;
      if([5,10,15,20,30,50,80,100].indexOf(count)<0)count=10;
      document.getElementById('batchSize').value=String(count);
      if(ShowcaseVocabWorkspace.applySmartScope())startBatch();
    }
    send('ready', { profile: activeProgress, words: WORDS.length });
  }
  if (module === 'reading') {
    var originalNaturalVoice=applyNaturalVoice;
    applyNaturalVoice=function(u,lang){originalNaturalVoice(u,lang);var voice=ShowcaseVoice.choose(speechSynthesis.getVoices(),lang);if(voice)u.voice=voice;};
    var select = document.getElementById('progressSelect');
    Object.keys(studentProgress).forEach(function (id) {
      if (!Array.from(select.options).some(function (o) { return o.value === id; })) select.add(new Option(studentProgress[id].label, id));
    });
    select.value = activeProgress;
    function syncPassageTitle(){var passage=currentPassage();document.querySelector('.title h1').textContent=passage?passage.name:'暂无精读篇章';}
    var originalArticle=renderArticle;
    renderArticle=function(){var result=originalArticle.apply(this,arguments);syncPassageTitle();return result;};
    renderSectionFlowFooter=function(){return '';};
    document.querySelectorAll('.sectionFlowFooter').forEach(function(el){el.remove();});
    syncPassageTitle();
    var originalMemory=renderMemory;
    renderMemory=function(){
      state.memoryTab='post';
      if(state.memoryMode==='practice')state.practiceTab='post';
      originalMemory();
      document.querySelectorAll('#memory .memoryHead p,#memory .memoryTabs,#memory .memoryHead .memoryModeTip').forEach(function(el){el.remove();});
      var practiceButton=document.querySelector('#memory .memoryHead>button[onclick="startMemoryPractice()"]');
      if(practiceButton){practiceButton.textContent='在线检测';practiceButton.parentElement.classList.add('memory-entry-head');}
    };
    renderMemory();
    var upload=document.createElement('button');
    upload.type='button';upload.className='ghost passage-upload';upload.setAttribute('aria-disabled','true');
    upload.innerHTML='拍照上传篇章 <small>规划功能</small>';
    upload.title='规划功能，仅作展示';
    document.querySelector('.modeActions').prepend(upload);
    updateSaveBtn=function(){
      if(!state.currentSheet)return;
      var id=fromReading[activeProgress]||activeProgress;
      var recorded=ShowcaseLearning.isRecorded(id,state.currentSheet.text),button=document.getElementById('saveWordBtn');
      button.innerHTML=(recorded?'':'<svg class="add-word-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>')+'不熟悉';
      button.dataset.recorded=String(recorded);
      button.title=recorded?'标记为不熟悉':'添加到生词本并标记为不熟悉';
    };
    saveCurrentWord=function(){
      if(!state.currentSheet)return;
      var result=ShowcaseLearning.markUnfamiliar(fromReading[activeProgress]||activeProgress,state.currentSheet);
      updateSaveBtn();send('notice',result.added?'已加入生词本':'已标记为不熟悉');
    };
    renderFlowPanel=function(){
      var p=currentPassage(),box=document.getElementById('flowPanel');
      if(!p){box.innerHTML='';return;}
      ensureFlowState();
      var completed=completedSectionCount(),total=p.sections.length,allDone=completed===total;
      box.innerHTML='<div class="flowCompact"><div class="flowStages"><span class="flowStage active">整体感知</span><span class="flowStage '+(allDone?'done':'active')+'">段落精读 '+completed+'/'+total+'</span><span class="flowStage '+(state.flow.memoryDone?'done':'')+'">日积月累</span><span class="flowStage '+(state.flow.outputDone?'done':'')+'">篇章输出</span></div><div class="flowActions"><button class="flowBtn blue" onclick="scrollToFlowSection('+firstIncompleteSection()+')">继续精读</button><button class="flowBtn" onclick="scrollToMemory()">日积月累</button><button class="flowBtn" id="finishHereBtn" onclick="finishHere()">保存位置</button></div></div>';
    };
    var oldSwitchReading = switchProgress;
    switchProgress = function (id) { oldSwitchReading(id); send('profile', fromReading[id] || id); };
    // Keep the last passage and the active recall draft, independently per profile.
    var stateKey = function () { return 'reading_ui_v1:'+activeProgress; };
    var oldRenderReading = render;
    var savedUI;
    try { savedUI = JSON.parse(ShowcaseStore.getItem(stateKey()) || 'null'); } catch (_) {}
    if (savedUI && passages.length) {
      state.passage = Math.min(savedUI.passage || 0, passages.length - 1);
      if (savedUI.memoryWork) Object.assign(state, { memoryWork: savedUI.memoryWork, memoryMode: savedUI.memoryMode || 'review', memoryTab: savedUI.memoryTab || 'pre', practiceTab: savedUI.practiceTab || 'pre', memorySubmitted: !!savedUI.memorySubmitted, memoryResults: savedUI.memoryResults || null });
      state.flowKey = null;
      render();
    }
    var oldPassage = switchPassageBySelect;
    switchPassageBySelect = function (v) { synth.cancel(); oldPassage(v); saveReadingUI(); };
    function saveReadingUI() {
      ShowcaseStore.setItem(stateKey(), JSON.stringify({ passage:state.passage, memoryWork:state.memoryWork, memoryMode:state.memoryMode, memoryTab:state.memoryTab, practiceTab:state.practiceTab, memorySubmitted:state.memorySubmitted, memoryResults:state.memoryResults }));
    }
    var readTimer;
    ['input','click','change'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(readTimer); readTimer=setTimeout(saveReadingUI,300); }); });
    window.addEventListener('pagehide', saveReadingUI);
    renderFlowPanel();
    send('ready', { profile: fromReading[activeProgress] || activeProgress, passages: passages.length });
  }
  if (module === 'phonics') {
    pickVoice=function(){return ShowcaseVoice.choose(speechSynthesis.getVoices(),'zh-CN');};
    pickEnglishVoice=function(){return ShowcaseVoice.choose(speechSynthesis.getVoices(),'en-US');};
    if(typeof pickSmoothLessonVoice==='function')pickSmoothLessonVoice=function(){return ShowcaseVoice.choose(speechSynthesis.getVoices(),'en-US');};
    // These four original remote combination clips return 404. Demonstrate the
    // combination inside its actual example word instead of reading IPA as text.
    var nativePhoneme=playNativePhoneme;
    playNativePhoneme=async function(key){var words={ph_tr:'tree',ph_dr:'drive',ph_ts:'cats',ph_dz:'beds'};if(words[key]){showAudio('组合音随例词示范：'+words[key],true);return speakEnglishWord(words[key]);}return nativePhoneme(key);};
    var courseKey = 'phonics_progress_v1:' + requested;
    var practiceKey = 'phonics_practice_v1:'+requested;
    var practice = {};
    try { practice=JSON.parse(ShowcaseStore.getItem(practiceKey)||'{}'); } catch (_) {}
    function savePractice(){ShowcaseStore.setItem(practiceKey,JSON.stringify(practice));}
    var oldStepQuiz=renderStepQuiz;
    renderStepQuiz=function(s,n){
      if(scenes[idx]!==s)return;
      var key='scene:'+idx,record=practice[key]||{};
      if(n===0&&record.question)n=Math.min(record.question,s.quiz.length-1);
      record.question=n;practice[key]=record;savePractice();oldStepQuiz(s,n);
      var box=stage.querySelector('#stepQuiz');
      box.querySelectorAll('.opt').forEach(function(button){
        var oldClick=button.onclick;
        button.onclick=function(){record.selected=Number(button.dataset.i);if(record.selected===s.quiz[n].ok){record.completedCount=Math.max(record.completedCount||0,n+1);record.completed=n===s.quiz.length-1;savePractice();}return oldClick.apply(this,arguments);};
      });
      if(record.completed){box.querySelector('.qFeedback').textContent='这一组已完成（本机记录）。';interactionFinished=true;updateContinue();}
    };
    var oldSpellQuiz=renderSpellQuiz;
    renderSpellQuiz=function(s,n){
      if(scenes[idx]!==s)return;
      var key='scene:'+idx,record=practice[key]||{};
      if(n===0&&record.question)n=Math.min(record.question,s.quiz.length-1);
      record.question=n;practice[key]=record;savePractice();oldSpellQuiz(s,n);
      var box=stage.querySelector('#spellQuiz');
      if(record.inputs&&record.inputs.question===n)box.querySelectorAll('.slotInput').forEach(function(input){input.value=record.inputs.values[input.dataset.i]||'';});
      box.addEventListener('input',function(){var values={};var inputs=Array.from(box.querySelectorAll('.slotInput'));inputs.forEach(function(input){values[input.dataset.i]=input.value;});record.inputs={question:n,values:values};if(inputs.length&&inputs.every(function(input){return input.disabled&&input.classList.contains('done');})){record.completedCount=Math.max(record.completedCount||0,n+1);record.completed=n===s.quiz.length-1;}savePractice();});
      if(record.completed){box.querySelector('.qFeedback').textContent='这一组已完成（本机记录）。';interactionFinished=true;updateContinue();}
    };
    var savedCourse;
    try { savedCourse = JSON.parse(ShowcaseStore.getItem(courseKey) || 'null'); } catch (_) {}
    if (savedCourse) idx = Math.max(0, Math.min(scenes.length - 1, savedCourse.scene || 0));
    var originalRender = render;
    function fitCourse() {
      document.documentElement.style.setProperty('--course-top', document.querySelector('.top').getBoundingClientRect().height+'px');
      var shell = document.querySelector('.shell'); shell.style.transform = 'none';
    }
    fitStageToViewport = fitCourse;
    render = function () {
      originalRender();
      var footer = stage.querySelector(':scope > .controls');
      if (footer) {
        var content = document.createElement('div'); content.className = 'course-content';
        while (stage.firstChild && stage.firstChild !== footer) content.appendChild(stage.firstChild);
        stage.insertBefore(content, footer);
      }
      path.querySelectorAll('span').forEach(function (el, chapter) {
        el.tabIndex = 0; el.setAttribute('role','button'); el.setAttribute('aria-label','前往'+chapters[chapter].name);
        el.onclick=function(){idx=scenes.findIndex(function(s){return s.c===chapter;});render();};
        el.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}};
      });
      ShowcaseStore.setItem(courseKey, JSON.stringify({scene:idx,chapter:scenes[idx].c,updatedAt:new Date().toISOString()}));
      fitCourse();
    };
    window.addEventListener('resize', fitCourse);
    send('ready', { profile:requested, chapters:chapters.length, scenes:scenes.length });
  }
  if (!ShowcaseStore.available) {
    var note=document.createElement('div');note.className='showcase-course-note';note.textContent='当前浏览器未开放本地存储，本次记录仅保留在当前页面。';document.body.appendChild(note);
  }
})();
