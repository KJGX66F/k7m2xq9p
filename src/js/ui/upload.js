/* File upload + drag-and-drop for tool inputs.
 * Files are read with FileReader in the browser only — never uploaded. */
(function () {
  'use strict';
  var NT = window.NT;
  var ACCEPT = '.txt,.yaml,.yml,.json,.conf,.list,.text,text/plain,application/json';

  function readFiles(files, onText) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    var texts = [], pending = list.length;
    list.forEach(function (file, i) {
      var reader = new FileReader();
      reader.onload = function () {
        texts[i] = String(reader.result || '');
        if (--pending === 0) onText(texts.join('\n\n'), list);
      };
      reader.onerror = function () {
        texts[i] = '';
        if (--pending === 0) onText(texts.join('\n\n'), list);
      };
      reader.readAsText(file);
    });
  }

  /* Wire a button to a hidden file picker; picked text goes to onText. */
  function attachButton(btn, onText) {
    if (!btn) return;
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = ACCEPT;
    input.multiple = true;
    input.style.display = 'none';
    input.setAttribute('aria-hidden', 'true');
    document.body.appendChild(input);
    btn.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      readFiles(input.files, onText);
      input.value = '';
    });
  }

  /* Allow dropping files onto an element; dropped text goes to onText. */
  function attachDrop(el, onText) {
    if (!el) return;
    ['dragenter', 'dragover'].forEach(function (ev) {
      el.addEventListener(ev, function (e) {
        e.preventDefault(); el.classList.add('drop-over');
      });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      el.addEventListener(ev, function (e) {
        e.preventDefault(); el.classList.remove('drop-over');
      });
    });
    el.addEventListener('drop', function (e) {
      if (e.dataTransfer) readFiles(e.dataTransfer.files, onText);
    });
  }

  /* Common case: button + textarea. Text fills the textarea (appending
   * with a blank line when it already has content) and fires 'input'. */
  function attachToTextarea(btn, textarea, append) {
    function fill(text) {
      if (append && textarea.value.trim()) {
        textarea.value = textarea.value.replace(/\s+$/, '') + '\n\n' + text;
      } else {
        textarea.value = text;
      }
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    attachButton(btn, fill);
    attachDrop(textarea, fill);
  }

  NT.upload = { attachButton: attachButton, attachDrop: attachDrop,
    attachToTextarea: attachToTextarea, readFiles: readFiles };
})();
