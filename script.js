const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const highlightLayer = document.getElementById('highlightLayer');
const highlightCode = highlightLayer.querySelector('code');

window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('markdown-draft');
  if (saved) {
    editor.value = saved;
    preview.innerHTML = parseMarkdown(saved);
    updateHighlight();
  }
});

function parseMarkdown(text) {
  let html = text;

  // Escape HTML first so raw < > don't break the page
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks: ```code```
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    return '<pre><code>' + code.trim() + '</code></pre>';
  });

  // Headers: # H1, ## H2, ### H3
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold: **text**
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Italic: *text*
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Links: [text](url)
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');

  // Unordered list items: - item
  html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');

  // Line breaks: turn remaining newlines into <br>
  html = html.replace(/\n/g, '<br>');

  return html;
}

function highlightSyntax(text) {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, (match) => {
    return '<span class="syn-code">' + match + '</span>';
  });

  // Headers
  html = html.replace(/^(#{1,3} .*)$/gim, '<span class="syn-header">$1</span>');

  // Bold
  html = html.replace(/(\*\*.*?\*\*)/g, '<span class="syn-bold">$1</span>');

  // Italic (lookbehind/lookahead avoid matching inside **bold**)
  html = html.replace(/(?<!\*)(\*[^*]+\*)(?!\*)/g, '<span class="syn-italic">$1</span>');

  // Links
  html = html.replace(/(\[.*?\]\(.*?\))/g, '<span class="syn-link">$1</span>');

  // List items
  html = html.replace(/^(- .*)$/gim, '<span class="syn-list">$1</span>');

  return html;
}

function updateHighlight() {
  highlightCode.innerHTML = highlightSyntax(editor.value);
}

// Keep the highlight layer scrolled to match the textarea
editor.addEventListener('scroll', () => {
  highlightLayer.scrollTop = editor.scrollTop;
  highlightLayer.scrollLeft = editor.scrollLeft;
});

editor.addEventListener('input', () => {
  preview.innerHTML = parseMarkdown(editor.value);
  updateHighlight();
  localStorage.setItem('markdown-draft', editor.value);
});

const buttons = document.querySelectorAll('.toolbar button');

const syntaxMap = {
  bold: { before: '**', after: '**' },
  italic: { before: '*', after: '*' },
  header: { before: '# ', after: '' },
  link: { before: '[', after: '](url)' },
  list: { before: '- ', after: '' }
};

buttons.forEach(button => {
  button.addEventListener('click', () => {
    const type = button.dataset.syntax;
    const syntax = syntaxMap[type];
    if (!syntax) return; // downloadBtn and themeToggle have no data-syntax, so skip safely

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);

    const newText =
      editor.value.substring(0, start) +
      syntax.before + selectedText + syntax.after +
      editor.value.substring(end);

    editor.value = newText;

    // Move the cursor to right after the (wrapped) selected text,
    // instead of letting it default to the end of the whole textarea
    const cursorPos = start + syntax.before.length + selectedText.length;
    editor.selectionStart = editor.selectionEnd = cursorPos;

    editor.dispatchEvent(new Event('input'));
    editor.focus();
  });
});

const downloadBtn = document.getElementById('downloadBtn');
downloadBtn.addEventListener('click', () => {
  const fileBlob = new Blob([editor.value], { type: 'text/markdown' });
  const url = URL.createObjectURL(fileBlob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'document.md';
  a.click();

  URL.revokeObjectURL(url);
});

const themeToggle = document.getElementById('themeToggle');
const htmlEl = document.documentElement;
const savedTheme = localStorage.getItem('theme');

if (savedTheme === 'light') {
  htmlEl.setAttribute('data-theme', 'light');
  themeToggle.textContent = '🌙';
}

themeToggle.addEventListener('click', () => {
  const isLight = htmlEl.getAttribute('data-theme') === 'light';

  if (isLight) {
    htmlEl.removeAttribute('data-theme');
    themeToggle.textContent = '☀';
    localStorage.setItem('theme', 'dark');
  } else {
    htmlEl.setAttribute('data-theme', 'light');
    themeToggle.textContent = '🌙';
    localStorage.setItem('theme', 'light');
  }
});