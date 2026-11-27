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
const taka = value => '৳ ' + digits.format(value);
document.querySelector('fieldset').addEventListener('change', event => {
  const packs = Number(event.target.value);
  document.querySelector('#price').textContent = taka(packs * 919);
  document.querySelector('#weight').textContent = 'মোট ' + digits.format(packs * 500) + ' গ্রাম · ডেলিভারি চার্জ আলাদা';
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

const cartDialog = document.querySelector('#cart');
const checkout = document.querySelector('#checkout');
const receipt = document.querySelector('#receipt');
const area = checkout.elements.area;
const confirmButton = document.querySelector('#confirm-order');
const cartMessage = document.querySelector('#cart-status');
const checkoutError = document.querySelector('#checkout-error');
const cartKey = 'khejur-cart-v1';
const unitPrice = 919;
let cartQuantity = 0;
let requestId = crypto.randomUUID();
let submitting = false;
try {
  const saved = JSON.parse(localStorage.getItem(cartKey));
  if (saved && Number.isInteger(saved.quantity) && saved.quantity >= 0 && saved.quantity <= 99) {
    cartQuantity = saved.quantity;
    if (typeof saved.requestId === 'string') requestId = saved.requestId;
  }
} catch {}
function saveCart() {
  try { localStorage.setItem(cartKey, JSON.stringify({quantity: cartQuantity, requestId})); } catch {}
}
function renderCart() {
  const deliveryFee = area.value === 'dhaka' ? 60 : 120;
  document.querySelectorAll('.cart-count').forEach(badge => { badge.textContent = digits.format(cartQuantity); });
  document.querySelector('#units').textContent = digits.format(cartQuantity);
  document.querySelector('#subtotal').textContent = taka(cartQuantity * unitPrice);
  document.querySelector('#fee').textContent = taka(deliveryFee);
  document.querySelector('#total').textContent = taka(cartQuantity * unitPrice + deliveryFee);
  document.querySelector('#more').disabled = cartQuantity >= 99;
  checkout.hidden = !cartQuantity;
  document.querySelector('#empty-cart').hidden = cartQuantity > 0;
  receipt.hidden = true;
}
function changeQuantity(value) {
  cartQuantity = Math.max(0, Math.min(99, value));
  requestId = crypto.randomUUID();
  checkoutError.textContent = '';
  saveCart();
  renderCart();
}
function openCart() {
  renderCart();
  cartDialog.showModal();
}
document.querySelector('#add-cart').addEventListener('click', () => {
  const quantity = Number(document.querySelector('input[name=count]:checked').value);
  if (cartQuantity + quantity > 99) {
    cartMessage.textContent = 'এক অর্ডারে সর্বোচ্চ ৯৯ প্যাক যোগ করা যায়।';
    return;
  }
  changeQuantity(cartQuantity + quantity);
  cartMessage.textContent = digits.format(quantity) + ' প্যাক কার্টে যোগ হয়েছে।';
});
document.querySelector('#header-cart').addEventListener('click', openCart);
document.querySelector('#view-cart').addEventListener('click', openCart);
document.querySelector('#less').addEventListener('click', () => changeQuantity(cartQuantity - 1));
document.querySelector('#more').addEventListener('click', () => changeQuantity(cartQuantity + 1));
area.addEventListener('change', renderCart);
for (const id of ['close-cart','choose-pack','finish']) {
  document.getElementById(id).addEventListener('click', () => { if (!submitting) cartDialog.close(); });
}
cartDialog.addEventListener('cancel', event => { if (submitting) event.preventDefault(); });
const phoneField = checkout.elements.phone;
const addressField = checkout.elements.address;
function normalizedPhone(value) {
  return value.replace(/[০-৯]/g, char => String(char.charCodeAt(0) - 0x9e6))
    .replace(/[\s()-]/g, '').replace(/^(?:\+88|88)(01)/, '$1');
}
checkout.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitting || cartQuantity === 0) return;
  const phone = normalizedPhone(phoneField.value);
  const address = addressField.value.trim();
  checkoutError.textContent = '';
  if (!/^01[3-9][0-9]{8}$/.test(phone)) {
    checkoutError.textContent = '১১ সংখ্যার সঠিক বাংলাদেশি মোবাইল নম্বর দিন।';
    phoneField.focus();
    return;
  }
  if (address.length < 5) {
    checkoutError.textContent = 'ডেলিভারির জন্য সম্পূর্ণ ঠিকানা দিন।';
    addressField.focus();
    return;
  }
  submitting = true;
  checkout.inert = true;
  confirmButton.disabled = true;
  confirmButton.textContent = 'অর্ডার পাঠানো হচ্ছে…';
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({requestId, quantity: cartQuantity, area: area.value, phone, address, payment:'cod'})
    });
    if (!response.ok) throw new Error('order');
    const result = await response.json();
    if (!result.orderId) throw new Error('receipt');
    changeQuantity(0);
    checkout.reset();
    document.querySelector('#empty-cart').hidden = true;
    receipt.hidden = false;
    document.querySelector('#order-reference').textContent = 'অর্ডার নম্বর ' + result.orderId;
    cartMessage.textContent = 'ক্যাশ অন ডেলিভারি · ২–৩ দিনের মধ্যে ডেলিভারি';
    receipt.focus();
  } catch {
    checkoutError.textContent = 'অর্ডার নিশ্চিত করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।';
  } finally {
    submitting = false;
    checkout.inert = false;
    confirmButton.disabled = false;
    confirmButton.textContent = 'অর্ডার নিশ্চিত করুন';
  }
});
renderCart();
