(function () {
  'use strict';
  var prefix = 'el.showcase.v1.';
  var memory = {};
  var available = true;
  try { localStorage.setItem(prefix + 'probe', '1'); localStorage.removeItem(prefix + 'probe'); } catch (_) { available = false; }
  window.ShowcaseStore = {
    available: available,
    getItem: function (key) { try { return available ? localStorage.getItem(prefix + key) : (memory[key] || null); } catch (_) { return memory[key] || null; } },
    setItem: function (key, value) {
      memory[key] = String(value);
      try { if (available) localStorage.setItem(prefix + key, String(value)); } catch (_) { available = false; this.available = false; }
      window.dispatchEvent(new CustomEvent('showcase:saved', { detail: { key: key } }));
    },
    removeItem: function (key) { delete memory[key]; if (available) localStorage.removeItem(prefix + key); },
    exportData: function () {
      var data = {};
      if (available) for (var i = 0; i < localStorage.length; i++) { var key = localStorage.key(i); if (key.indexOf(prefix) === 0) data[key.slice(prefix.length)] = localStorage.getItem(key); }
      return { format: 'english-learning-showcase', version: 1, exportedAt: new Date().toISOString(), records: Object.assign(data, memory) };
    }
  };
  window.ShowcaseVoice = {
    choose: function (voices, lang) {
      var chinese=/^zh|^cmn/i.test(lang||'');
      var candidates=voices.filter(function(v){return chinese?/^zh|^cmn/i.test(v.lang||''):/^en/i.test(v.lang||'');});
      var names=chinese?['Xiaoxiao','晓晓','Xiaoyi','Huihui','Google 普通话']:['Aria','Jenny','Ava','Google US English','Samantha','Zira'];
      return candidates.slice().sort(function(a,b){
        function rank(v){var n=names.findIndex(function(x){return (v.name||'').indexOf(x)>=0;});return (n<0?100:n)*10+(!chinese&&!/en-US/i.test(v.lang||'')?5:0);}
        return rank(a)-rank(b);
      })[0]||null;
    }
  };
})();
