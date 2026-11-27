const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
function toggleMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন');
  menu.firstElementChild.dataset.icon = open ? 'x' : 'menu';
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const digits = new Intl.NumberFormat('bn-BD');
const taka = value => '৳' + digits.format(value);
document.querySelector('fieldset').addEventListener('change', event => {
  const packs = Number(event.target.value);
  document.querySelector('#price').textContent = taka(packs * 919);
  document.querySelector('#weight').textContent = 'মোট ' + digits.format(packs * 500) + ' গ্রাম · ডেলিভারি চার্জ আলাদা';
  document.querySelector('#merchant-count').textContent = digits.format(packs) + ' প্যাক';
});

const carousel = document.querySelector('.carousel');
const track = carousel.querySelector('.review-track');
const slides = Array.from(track.children);
const counter = carousel.querySelector('output');
const rotation = carousel.querySelector('.rotation');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let currentReview = 0;
let paused = motionPreference.matches;
let onScreen = false;
let timer;

function showReview(step) {
  slides[currentReview].inert = true;
  currentReview = (currentReview + step + slides.length) % slides.length;
  slides[currentReview].inert = false;
  track.style.transform = 'translateX(-' + currentReview * 100 + '%)';
  counter.textContent = digits.format(currentReview + 1) + ' / ' + digits.format(slides.length);
}

function updateRotation() {
  clearInterval(timer);
  rotation.textContent = paused ? 'চালু করুন' : 'থামান';
  rotation.setAttribute('aria-label', paused ? 'রিভিউ স্বয়ংক্রিয়ভাবে চালু করুন' : 'রিভিউ স্বয়ংক্রিয়ভাবে বদলানো থামান');
  counter.setAttribute('aria-live', paused ? 'polite' : 'off');
  if (onScreen && !paused && !document.hidden) {
    timer = setInterval(() => showReview(1), 5500);
  }
}

function manualStep(step) {
  paused = true;
  updateRotation();
  showReview(step);
}

carousel.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => manualStep(Number(button.dataset.step)));
});
rotation.addEventListener('click', () => {
  paused = !paused;
  updateRotation();
});
carousel.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    manualStep(event.key === 'ArrowRight' ? 1 : -1);
  }
});

const reviewWindow = carousel.querySelector('.review-window');
let startPoint;
reviewWindow.addEventListener('pointerdown', event => {
  startPoint = {x: event.clientX, y: event.clientY};
  reviewWindow.setPointerCapture(event.pointerId);
});
reviewWindow.addEventListener('pointercancel', () => { startPoint = null; });
reviewWindow.addEventListener('pointerup', event => {
  if (!startPoint) return;
  const dx = event.clientX - startPoint.x;
  const dy = event.clientY - startPoint.y;
  startPoint = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) manualStep(dx < 0 ? 1 : -1);
});

new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  updateRotation();
}).observe(carousel);
motionPreference.addEventListener('change', () => {
  paused = motionPreference.matches;
  updateRotation();
});
document.addEventListener('visibilitychange', updateRotation);
updateRotation();
