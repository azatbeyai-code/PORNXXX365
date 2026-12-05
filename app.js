const $ = (s) => document.querySelector(s);
const grid = $('#videoGrid');
const demoVideos = [
  {title:'Tanlangan video 01',category:'Tanlangan',tag:'FEATURED'},
  {title:'Yangi video 02',category:'Yangi',tag:'NEW'},
  {title:'Mashhur video 03',category:'Mashhur',tag:'POPULAR'},
  {title:'Tanlangan video 04',category:'Tanlangan',tag:'FEATURED'},
  {title:'Yangi video 05',category:'Yangi',tag:'NEW'},
  {title:'Mashhur video 06',category:'Mashhur',tag:'POPULAR'},
  {title:'Yangi video 07',category:'Yangi',tag:'NEW'},
  {title:'Mashhur video 08',category:'Mashhur',tag:'POPULAR'}
];
let videos = demoVideos.map((v,i)=>({...v,id:'demo-'+i,src:'',cover:''}));
let selectedCategory = 'Barchasi';

function render(){
  const q = $('#searchInput').value.trim().toLowerCase();
  const shown = videos.filter(v=>(selectedCategory==='Barchasi'||v.category===selectedCategory)&&v.title.toLowerCase().includes(q));
  grid.innerHTML = '';
  shown.forEach(v=>{
    const card=document.createElement('article'); card.className='video-card'; card.tabIndex=0;
    const thumb=document.createElement('div'); thumb.className='thumb';
    if(v.cover){const img=document.createElement('img');img.src=v.cover;img.alt='Video muqovasi';thumb.append(img);}
    else {const label=document.createElement('span');label.className='placeholder';label.textContent='XXX365';thumb.append(label);}
    const play=document.createElement('span');play.className='play';play.textContent='▶';thumb.append(play);
    const info=document.createElement('div');info.className='video-info';
    const h=document.createElement('h3');h.textContent=v.title;
    const p=document.createElement('p');p.textContent=v.category+' · 18+';
    info.append(h,p);card.append(thumb,info);
    const open=()=>openVideo(v);card.addEventListener('click',open);card.addEventListener('keydown',e=>{if(e.key==='Enter')open()});
    grid.append(card);
  });
  $('#videoCount').textContent=shown.length+' ta video';
  $('#emptyState').classList.toggle('hidden',shown.length!==0);
}
function openVideo(v){
  if(!v.src){alert('Bu demo karta hali video biriktirilmagan. Admin bo‘limidan o‘z videongizni qo‘shing.');return;}
  $('#videoPlayer').src=v.src;$('#playerTitle').textContent=v.title;$('#playerModal').classList.remove('hidden');$('#videoPlayer').play().catch(()=>{});
}
function closePlayer(){const p=$('#videoPlayer');p.pause();p.removeAttribute('src');p.load();$('#playerModal').classList.add('hidden');}
$('#confirmAge').addEventListener('click',()=>$('#ageGate').classList.add('hidden'));
$('#leaveSite').addEventListener('click',()=>{document.body.innerHTML='<main style="padding:15vh 8vw;color:#eee;font:16px sans-serif">Ushbu saytga kirish uchun 18 yosh yoki undan katta bo‘lishingiz kerak.</main>';});
$('#searchInput').addEventListener('input',render);
$('#categoryChips').addEventListener('click',e=>{
  const b=e.target.closest('button[data-category]');if(!b)return;
  selectedCategory=b.dataset.category;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x===b));render();
});
$('#closePlayer').addEventListener('click',closePlayer);
$('#playerModal').addEventListener('click',e=>{if(e.target.id==='playerModal')closePlayer()});
$('#uploadForm').addEventListener('submit',e=>{
  e.preventDefault();const data=new FormData(e.currentTarget);const file=data.get('video');const cover=data.get('cover');
  if(!file||!file.type.startsWith('video/')){alert('MP4 yoki WebM video tanlang.');return;}
  const v={id:'local-'+Date.now(),title:String(data.get('title')).trim(),category:data.get('category'),src:URL.createObjectURL(file),cover:cover&&cover.size?URL.createObjectURL(cover):''};
  videos.unshift(v);selectedCategory='Barchasi';document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x.dataset.category==='Barchasi'));e.currentTarget.reset();render();alert('Video ushbu brauzer sessiyasidagi katalogga qo‘shildi.');
});
$('#year').textContent=new Date().getFullYear();
render();
