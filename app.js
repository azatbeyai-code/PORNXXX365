const $ = (s) => document.querySelector(s);
const grid = $('#videoGrid');
const DB_NAME = 'pornxxx365-library';
const STORE = 'videos';
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
let db;
let videos = [];
let selectedCategory = 'Barchasi';
let objectUrls = [];

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function openDatabase() {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE)) {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    }
  };
  return requestResult(request);
}
async function storeRequest(mode, method, value) {
  const tx = db.transaction(STORE, mode);
  const request = value === undefined ? tx.objectStore(STORE)[method]() : tx.objectStore(STORE)[method](value);
  const result = await requestResult(request);
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Saqlash bekor qilindi'));
  });
  return result;
}
function clearObjectUrls() {
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls = [];
}
function render() {
  const q = $('#searchInput').value.trim().toLocaleLowerCase();
  const shown = videos.filter(v =>
    (selectedCategory === 'Barchasi' || v.category === selectedCategory) &&
    v.title.toLocaleLowerCase().includes(q)
  );
  clearObjectUrls();
  $('#videoGrid').innerHTML = '';
  shown.forEach(v => {
    const card = document.createElement('article');
    card.className = 'video-card';
    card.tabIndex = 0;
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if (v.cover) {
      const img = document.createElement('img');
      const url = URL.createObjectURL(v.cover);
      objectUrls.push(url);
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
    $('#videoGrid').append(card);
  });
  $('#videoCount').textContent = shown.length + ' ta video';
  $('#emptyState').classList.toggle('hidden', shown.length !== 0);
  $('#emptyState').textContent = videos.length
    ? 'Bu bo‘limda video topilmadi. Boshqa kategoriya yoki qidiruv so‘zini tanlang.'
    : 'Hozircha video yo‘q. Admin bo‘limidan o‘zingizga tegishli videoni yuklang.';
}
function openVideo(v) {
  const url = URL.createObjectURL(v.file);
  objectUrls.push(url);
  const player = $('#videoPlayer');
  player.src = url;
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
  document.body.innerHTML = '<main style="padding:15vh 8vw;color:#eee;font:16px sans-serif">Ushbu saytga kirish uchun 18 yosh yoki undan katta bo‘lishingiz kerak.</main>';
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
  if (!(file instanceof File) || !file.size || !file.type.startsWith('video/')) {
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
      id: 'video-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2)),
      title: String(data.get('title') || '').trim(),
      category: String(data.get('category') || 'Yangi'),
      file,
      cover: cover instanceof File && cover.size ? cover : null,
      createdAt: Date.now()
    };
    if (!item.title) throw new Error('Video nomini kiriting.');
    await storeRequest('readwrite', 'put', item);
    videos.unshift(item);
    form.reset();
    setCategory('Barchasi');
    alert('Video ushbu qurilmadagi brauzer xotirasiga saqlandi.');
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
    if (!('indexedDB' in window)) throw new Error('IndexedDB mavjud emas');
    db = await openDatabase();
    videos = (await storeRequest('readonly', 'getAll')).sort((a, b) => b.createdAt - a.createdAt);
    render();
  } catch (err) {
    console.error(err);
    $('#emptyState').classList.remove('hidden');
    $('#emptyState').textContent = 'Brauzer xotirasini ochib bo‘lmadi. Sahifani yangilang.';
  }
})();
