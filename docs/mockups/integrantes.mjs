// Auluniva · GPL-3.0-or-later. Local visual exploration; no institutional requests.
const catalogs = JSON.parse(document.getElementById('messages').textContent);
let language = document.documentElement.lang;
let direction = 'apertura';
const rows = [...document.querySelectorAll('[data-person]')];
const dialog = document.querySelector('dialog');
const query = document.getElementById('search');
const text = (key, values = {}) => catalogs[language][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));

function filterPeople() {
  const needle = query.value.trim().toLocaleLowerCase(language);
  let count = 0;
  for (const row of rows) {
    const matches = row.querySelector('.person').textContent.toLocaleLowerCase(language).includes(needle);
    row.hidden = !matches;
    if (matches) count++;
  }
  document.getElementById('results').textContent = text('designPreview.count', { count: new Intl.NumberFormat(language).format(count) });
  document.getElementById('empty').hidden = count !== 0;
}

function translate() {
  document.documentElement.lang = language;
  document.title = text('designPreview.title');
  for (const element of document.querySelectorAll('[data-message]')) element.textContent = text(element.dataset.message);
  for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', text(element.dataset.label));
  for (const element of document.querySelectorAll('[data-label-person]')) element.setAttribute('aria-label', text('designPreview.reviewPerson', { name: element.dataset.labelPerson }));
  document.getElementById('direction-title').textContent = text(direction === 'apertura' ? 'designPreview.aTitle' : 'designPreview.bTitle');
  document.getElementById('direction-description').textContent = text(direction === 'apertura' ? 'designPreview.aDescription' : 'designPreview.bDescription');
  filterPeople();
}

document.querySelectorAll('[name=language]').forEach(input => input.addEventListener('change', () => {
  language = input.value;
  translate();
}));
document.querySelectorAll('[name=direction]').forEach(input => input.addEventListener('change', () => {
  direction = input.value;
  document.body.dataset.direction = direction;
  translate();
}));
query.addEventListener('input', filterPeople);
document.querySelectorAll('.review-person').forEach(button => button.addEventListener('click', () => {
  document.getElementById('review-name').textContent = button.dataset.labelPerson;
  dialog.showModal();
}));
translate();
