const button = document.querySelector('#copy-citation');
const citation = document.querySelector('#bibtex');
const statusLine = document.querySelector('#copy-status');
const chinese = document.documentElement.lang.startsWith('zh');

button.hidden = false;
button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent);
    statusLine.textContent = chinese ? '已复制' : 'Copied';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(citation);
    selection.removeAllRanges();
    selection.addRange(range);
    statusLine.textContent = chinese ? '已选中，请手动复制。' : 'Text selected. Copy it manually.';
  }
});

document.querySelector('details').addEventListener('toggle', () => {
  statusLine.textContent = '';
});
