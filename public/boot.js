'use strict';
// Runs first: keeps the game sideways, remembers settings and your story, and plays the opening.
const DEFAULTS = { sound: true, station: 'afro', nature: 70, weather: 'changing', music: 60, effects: 90, quality: 'medium', fps: 60, showFps: false, look: 100, wheel: true };
const load_ = (key, base) => { try { return { ...base, ...JSON.parse(localStorage.getItem(key)) }; } catch { return { ...base }; } };
const store_ = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const settings = load_('maslahsettings', DEFAULTS);
const saveSettings = () => store_('maslahsettings', settings);
const story = load_('maslahstory', { since: Date.now(), visits: 0, seconds: 0, walked: 0, driven: 0, flown: 0, jobs: 0, failed: 0, thieves: 0, earned: 0, spent: 0, crashes: 0, log: [] });
const saveStory = () => store_('maslahstory', story);
const note = text => { story.log.unshift({ t: Date.now(), text }); story.log.length = Math.min(story.log.length, 120); saveStory(); };
story.visits++; saveStory();
setInterval(() => { if (!document.hidden && document.body.classList.contains('playing')) { story.seconds += 5; saveStory(); } }, 5000);

// The game is always drawn sideways. On a phone held upright the whole picture is turned, like other games.
let turned = false, W = innerWidth, H = innerHeight;
function orient() {
  turned = innerHeight > innerWidth && matchMedia('(pointer:coarse)').matches;
  W = turned ? innerHeight : innerWidth; H = turned ? innerWidth : innerHeight;
  const s = document.documentElement.style; s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px');
  document.body.classList.toggle('turned', turned); document.body.classList.toggle('short', H < 430);
  dispatchEvent(new Event('turned'));
}
// A finger position on the screen, turned into a position in the game picture.
const at = e => turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
addEventListener('resize', orient); orient();

// Opening: two title cards, then the start screen once the city is ready.
let cityReady = false;
(() => {
  const boot = document.querySelector('#boot'), cards = [...boot.querySelectorAll('.card3')], bar = boot.querySelector('.load i'), go = boot.querySelector('.go');
  const began = performance.now(); let shownCard = 0;
  const show = n => { shownCard = n; cards.forEach((c, i) => { c.classList.toggle('on', i === n); c.classList.toggle('gone', i < n); }); };
  show(0); setTimeout(() => show(1), 2200); setTimeout(() => show(2), 4600);
  const tick = setInterval(() => {
    const t = performance.now() - began, k = cityReady ? 1 : Math.min(.92, t / 9000);
    bar.style.width = k * 100 + '%';
    if (cityReady && shownCard === 2) { clearInterval(tick); boot.classList.add('ready'); go.disabled = false; go.textContent = 'Tap to start'; }
  }, 150);
})();
