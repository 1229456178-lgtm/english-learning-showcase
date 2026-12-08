/* Vocabulary detail cards do not create or modify learning records. */
(function(){
  'use strict';
  window.speakSubmittedImmediately=function(w){
    if(!('speechSynthesis' in window))return;
    stopSpeech();refreshVoice();
    var utterance=buildUtterance(spokenFormForWord(w.word),.82);
    activeUtterance=utterance;
    utterance.onend=utterance.onerror=function(){if(activeUtterance===utterance)activeUtterance=null;};
    try{speechSynthesis.resume();speechSynthesis.speak(utterance);}catch(_){activeUtterance=null;}
  };
  var dialog=document.createElement('dialog');
  dialog.className='vocabulary-detail';dialog.setAttribute('aria-labelledby','detailWordTitle');document.body.append(dialog);
  function openWord(id){
    var w=wordById(id);if(!w)return;
    var parts=(w.syllable||w.word).split(/\s+/).filter(Boolean).join(' · ');
    dialog.innerHTML='<div class="detail-top"><button class="detail-close" aria-label="关闭单词详情">×</button></div><div class="card-rich"><div class="card-main-grid"><div class="card-word-zone"><div class="card-word" id="detailWordTitle">'+esc(w.word)+'</div><div class="card-syllable">'+esc(parts)+'</div><button class="listen-btn" id="detailSpeak">🔊 再听一遍</button></div><div class="card-visual-stage" aria-label="词义联想图"><div class="visual-picture"><span class="visual-spark one">✦</span><div class="visual-main">'+visualFor(w)+'</div><span class="visual-spark two">✧</span><div class="visual-caption">动态联想图 · 建立词形与词义联结</div></div></div></div><div class="card-info"><div class="card-info-item"><small>词性</small><b>'+esc(w.pos||'—')+'</b></div><div class="card-info-item meaning"><small>中文释义</small><b>'+esc(w.meaning)+'</b></div><div class="card-info-item"><small>音节 / 拼写拆分</small><b>'+esc(parts)+'</b></div></div></div>';
    dialog.querySelector('.detail-close').onclick=function(){dialog.close();};
    dialog.querySelector('#detailSpeak').onclick=function(){speak(spokenFormForWord(w.word));};
    dialog.showModal();
  }
  dialog.addEventListener('click',function(e){if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',stopSpeech);
  var renderRecords=renderProgressReport;
  renderProgressReport=function(){
    renderRecords();
    var words=groupedLearningWords(filteredLearningRecordWords(progressReportData().allWords)).flatMap(function(b){return b.units.flatMap(function(u){return u.items;});});
    document.querySelectorAll('.record-content .word-record-chip').forEach(function(card,index){
      var w=words[index];if(!w)return;
      card.dataset.wordId=w.id;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','查看 '+w.word+' 单词详情');
    });
  };
  document.addEventListener('click',function(e){var card=e.target.closest('.record-content [data-word-id]');if(card)openWord(Number(card.dataset.wordId));});
  document.addEventListener('keydown',function(e){var card=e.target.closest('.record-content [data-word-id]');if(card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openWord(Number(card.dataset.wordId));}});
  var originalSpell=renderSpell;
  renderSpell=function(){originalSpell();['spellSpeak','undoSpell'].forEach(function(id){var button=document.getElementById(id);if(button)button.remove();});};
  renderBook();
  var toolbar=document.querySelector('.book-top.single-toolbar');
  var note=document.createElement('span');note.className='algorithm-note';note.textContent='考频高、经常错、今天错的优先练';toolbar.append(note);
  [['startBatchBtn','先学后测'],['startQuickBtn','快速检测']].forEach(function(item){
    var button=document.getElementById(item[0]),hint=document.createElement('span');
    button.classList.add('entry-tip-target','entry-tip-intro');hint.className='entry-tip';hint.textContent=item[1];hint.id=item[0]+'Tip';hint.setAttribute('role','tooltip');button.setAttribute('aria-describedby',hint.id);
    button.append(hint);setTimeout(function(){button.classList.remove('entry-tip-intro');},3000);
  });
})();
