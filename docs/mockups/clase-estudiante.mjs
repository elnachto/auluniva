// Auluniva · GPL-3.0-or-later. Demonstration state only; no network or storage.
const catalogs = JSON.parse(document.getElementById('messages').textContent);
let language = document.documentElement.lang;
let feedback = '';
let practiced = false;
let prepared = false;
let photograph = null;
const photos = {
  earthrise: { src: '/assets/earthrise.jpg', alt: 'classPreview.earthAlt', credit: 'Earthrise · NASA / Bill Anders · 1968' },
  marble: { src: '/assets/blue-marble.jpg', alt: 'classPreview.marbleAlt', credit: 'The Blue Marble · NASA Johnson Space Center · 1972' },
};
const t = key => catalogs[language][key];
const byId = id => document.getElementById(id);
function update() {
  document.documentElement.lang = language;
  document.title = t('classPreview.title');
  document.querySelectorAll('[data-message]').forEach(el => { el.textContent = t(el.dataset.message); });
  document.querySelectorAll('[data-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.label)); });
  document.querySelectorAll('[data-alt]').forEach(el => { el.alt = t(el.dataset.alt); });
  document.querySelectorAll('[data-date]').forEach(el => { el.textContent = new Intl.DateTimeFormat(language, { year:'numeric',month:'long',day:'numeric',timeZone:'UTC' }).format(new Date(el.dataset.date+'T00:00:00Z')); });
  byId('reading-state').textContent = t(byId('reading-done').checked ? 'classPreview.readFinished' : 'classPreview.readPending');
  byId('practice-state').textContent = t(practiced ? 'classPreview.practiceFinished' : 'classPreview.practicePending');
  byId('reading-state').dataset.complete = String(byId('reading-done').checked);
  byId('practice-state').dataset.complete = String(practiced);
  byId('quiz-feedback').textContent = feedback ? t(feedback) : '';
  byId('assignment-feedback').textContent = prepared ? t('classPreview.draftReady') : '';
  byId('download-guide').href = '/guia-observacion.txt?lang='+language;
  if (photograph) byId('enlarged-image').alt = t(photos[photograph].alt);
  updateLocation();
}
document.querySelectorAll('[name=language]').forEach(input => input.addEventListener('change', () => { language=input.value; update(); }));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function motion() {
  byId('motion').disabled = reduced.matches;
  if (reduced.matches) byId('motion').checked = false;
  document.documentElement.dataset.motion = byId('motion').checked && !reduced.matches ? 'on' : 'off';
}
byId('motion').addEventListener('change', motion);
reduced.addEventListener('change', motion);
motion();
byId('reading-done').addEventListener('change', update);
byId('quiz').addEventListener('submit', event => {
  event.preventDefault();
  const selected = document.querySelector('[name=answer]:checked');
  feedback = !selected ? 'classPreview.chooseAnswer' : selected.value==='observation' ? 'classPreview.correct' : 'classPreview.reconsider';
  practiced = !!selected;
  update();
});
byId('quiz').addEventListener('reset', () => { feedback=''; practiced=false; update(); });
document.querySelectorAll('[data-photo]').forEach(button => button.addEventListener('click', () => {
  photograph=button.dataset.photo;
  byId('enlarged-image').src=photos[photograph].src;
  byId('enlarged-image').alt=t(photos[photograph].alt);
  byId('image-credit').textContent=photos[photograph].credit;
  byId('image-dialog').showModal();
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
byId('prepare-answer').addEventListener('click', () => { byId('answer-dialog').showModal(); byId('draft').focus(); });
byId('answer-form').addEventListener('submit', event => { event.preventDefault(); prepared=true; byId('answer-dialog').close(); update(); });

// Active locations follow the reading position; they do not imply completion.
const navigation = ['.course-sidebar nav', '.unit-index'];
function updateLocation() {
  for (const selector of navigation) {
    const links = [...document.querySelectorAll(selector+' a[href^="#"]')];
    let current = links[0];
    for (const link of links) {
      const target = document.getElementById(link.hash.slice(1));
      if (target && target.getBoundingClientRect().top <= innerHeight * .35) current = link;
    }
    links.forEach(link => {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
}
let pendingLocation = false;
addEventListener('scroll', () => {
  if (pendingLocation) return;
  pendingLocation = true;
  requestAnimationFrame(() => { updateLocation(); pendingLocation=false; });
}, {passive:true});
addEventListener('resize', updateLocation);
update();
