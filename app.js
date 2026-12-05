const $ = (s) => document.querySelector(s);
const grid = $('#videoGrid');
const DB_NAME = 'pornxxx365-library';
const STORE = 'videos';
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
let db;
let videos = [];
let selectedCategory = 'Barchasi';
let cardUrls = [];
let playerUrl = null;

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Ma’lumotni o‘qib bo‘lmadi'));
  });
}
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB ochilmadi'));
    request.onblocked = () => reject(new Error('Boshqa oyna ma’lumotlar bazasini band qilgan. Boshqa sayt oynalarini yoping.'));
  });
}
function storeRequest(mode, method, value) {
  return new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const request = value === undefined ? store[method]() : store[method](value);
      let result;
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(request.error || new Error('Ma’lumot so‘rovi bajarilmadi'));
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error('Saqlash tranzaksiyasi bajarilmadi'));
      tx.onabort = () => reject(tx.error || new Error('Saqlash bekor qilindi'));
    } catch (error) { reject(error); }
  });
}
function clearCardUrls() {
  cardUrls.forEach(url => URL.revokeObjectURL(url));
  cardUrls = [];
}
function render() {
  const q = $('#searchInput').value.trim().toLocaleLowerCase();
  const shown = videos.filter(v =>
    (selectedCategory === 'Barchasi' || v.category === selectedCategory) &&
    v.title.toLocaleLowerCase().includes(q)
  );
  clearCardUrls();
  grid.replaceChildren();
  shown.forEach(v => {
    const card = document.createElement('article');
    card.className = 'video-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', v.title + ' videosini ko‘rish');
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (v.cover) {
      const img = document.createElement('img');
      const url = URL.createObjectURL(v.cover);
      cardUrls.push(url);
      img.src = url;
      img.alt = 'Video muqovasi';
      thumb.append(img);
    } else {
      const label = document.createElement('span');
      label.className = 'placeholder';
      label.textContent = 'XXX365';
      thumb.append(label);
    }
    const play = document.createElement('span');
    play.className = 'play';
    play.setAttribute('aria-hidden', 'true');
    play.textContent = '▶';
    thumb.append(play);
    const info = document.createElement('div');
    info.className = 'video-info';
    const h = document.createElement('h3');
    h.textContent = v.title;
    const p = document.createElement('p');
    p.textContent = v.category + ' · 18+';
    info.append(h, p);
    card.append(thumb, info);
    const open = () => openVideo(v);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
    grid.append(card);
  });
  $('#videoCount').textContent = shown.length + ' ta video';
  $('#emptyState').classList.toggle('hidden', shown.length !== 0);
  $('#emptyState').textContent = videos.length
    ? 'Bu bo‘limda video topilmadi. Boshqa kategoriya yoki qidiruv so‘zini tanlang.'
    : 'Hozircha video yo‘q. Admin bo‘limidan o‘zingizga tegishli videoni yuklang.';
}
function openVideo(v) {
  closePlayer();
  playerUrl = URL.createObjectURL(v.file);
  const player = $('#videoPlayer');
  player.src = playerUrl;
  $('#playerTitle').textContent = v.title;
  $('#playerModal').classList.remove('hidden');
  player.play().catch(() => {});
}
function closePlayer() {
  const p = $('#videoPlayer');
  p.pause();
  p.removeAttribute('src');
  p.load();
  $('#playerModal').classList.add('hidden');
  if (playerUrl) { URL.revokeObjectURL(playerUrl); playerUrl = null; }
}
function setCategory(category) {
  selectedCategory = category;
  document.querySelectorAll('.chip').forEach(b => b.classList.toggle('active', b.dataset.category === category));
  render();
}
$('#confirmAge').addEventListener('click', () => {
  try { sessionStorage.setItem('pornxxx365-age-confirmed', 'yes'); } catch (_) {}
  $('#ageGate').classList.add('hidden');
});
$('#leaveSite').addEventListener('click', () => {
  document.body.innerHTML = '<main style="padding:15vh 8vw;color:#63364d;font:16px sans-serif">Ushbu saytga kirish uchun 18 yosh yoki undan katta bo‘lishingiz kerak.</main>';
});
try {
  if (sessionStorage.getItem('pornxxx365-age-confirmed') === 'yes') $('#ageGate').classList.add('hidden');
} catch (_) {}
$('#searchInput').addEventListener('input', render);
$('#categoryChips').addEventListener('click', e => {
  const b = e.target.closest('button[data-category]');
  if (b) setCategory(b.dataset.category);
});
$('#closePlayer').addEventListener('click', closePlayer);
$('#playerModal').addEventListener('click', e => { if (e.target.id === 'playerModal') closePlayer(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePlayer(); });
$('#uploadForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = new FormData(form);
  const file = data.get('video');
  const cover = data.get('cover');
  if (!(file instanceof File) || !file.size || !['video/mp4','video/webm'].includes(file.type)) {
    alert('MP4 yoki WebM video faylini tanlang.');
    return;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    alert('Video hajmi 500 MB dan oshmasligi kerak.');
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Saqlanmoqda…';
  try {
    const item = {
      id: 'video-' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2)),
      title: String(data.get('title') || '').trim(),
      category: String(data.get('category') || 'Yangi'),
      file,
      cover: cover instanceof File && cover.size ? cover : null,
      createdAt: Date.now()
    };
    if (!item.title) throw new Error('Video nomini kiriting.');
    if (!db) throw new Error('Brauzer xotirasi tayyor emas. Sahifani qayta yuklang.');
    await storeRequest('readwrite', 'put', item);
    videos.unshift(item);
    form.reset();
    setCategory('Barchasi');
    alert('Video ushbu qurilmadagi brauzer xotirasiga saqlandi. Boshqa qurilmalarga avtomatik tarqalmaydi.');
  } catch (err) {
    console.error(err);
    alert(err.name === 'QuotaExceededError'
      ? 'Brauzer xotirasi yetarli emas. Kichikroq video tanlang.'
      : 'Videoni saqlab bo‘lmadi: ' + (err.message || 'Noma’lum xato'));
  } finally {
    button.disabled = false;
    button.textContent = 'Videoni katalogga qo‘shish';
  }
});
$('#year').textContent = new Date().getFullYear();
(async function init() {
  try {
    if (!('indexedDB' in window)) throw new Error('Ushbu brauzer IndexedDB xotirasini qo‘llamaydi');
    db = await openDatabase();
    videos = (await storeRequest('readonly', 'getAll')).sort((a, b) => b.createdAt - a.createdAt);
    render();
  } catch (err) {
    console.error(err);
    $('#emptyState').classList.remove('hidden');
    $('#emptyState').textContent = 'Brauzer xotirasini ochib bo‘lmadi: ' + (err.message || 'Sahifani yangilang.');
  }
})();
