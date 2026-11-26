'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const ranks=[1,3,5,7], palette={1:'#7ad963',3:'#1f8f88',5:'#31698b',7:'#423d84'};
const fallbackCases=[{id:'v01',title:'Revolving doors',type:'Real video',frames:90,fps:16},{id:'m07',title:'Glass entrance',type:'Real video',frames:45,fps:16},{id:'n43893',title:'Pouring glass',type:'Real video',frames:45,fps:16},{id:'b0151_water_tumbler',title:'Drinking vessels',type:'TransLayers-Vid',frames:45,fps:16},{id:'b0487_handled_storage',title:'Storage containers',type:'TransLayers-Vid',frames:45,fps:16}];
let cases=fallbackCases, selectedCase=cases[0], generation=0, mediaLoaded=false, mediaPromise=null, isPlaying=false, raf=0;
const master=$('#rgb-master'), slider=$('#frame-seek'), playButton=$('#play'), status=$('#viewer-status');
function videos(){return [master,...$$('.layer-card video')];}
const togglePlayback = $('#comparison-toggle');
const autoMotion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let comparisonVisible = false;
let wantsPlayback = autoMotion;
let playRequest = 0;

function setPlayState(playing) {
  isPlaying = playing;
  togglePlayback.textContent = playing ? 'Pause' : 'Resume';
  togglePlayback.setAttribute('aria-label', togglePlayback.textContent + ' synchronized videos');
}
function frameLabel(frame){$('#frame-label').textContent=`F${frame+1} / ${selectedCase.frames}`;slider.value=frame;slider.setAttribute('aria-valuetext',`Frame ${frame+1} of ${selectedCase.frames}`);}
function pauseOnly(){playRequest++;cancelAnimationFrame(raf);videos().forEach(v=>v.pause());setPlayState(false);}
function metadataReady(video){return new Promise((resolve,reject)=>{if(video.readyState>=2){resolve();return;}const timer=setTimeout(()=>finish(new Error('Video loading timed out.')),25000);function finish(error){clearTimeout(timer);video.removeEventListener('loadeddata',loaded);video.removeEventListener('error',failed);error?reject(error):resolve();}const loaded=()=>finish(),failed=()=>finish(new Error('A comparison video could not be loaded.'));video.addEventListener('loadeddata',loaded,{once:true});video.addEventListener('error',failed,{once:true});video.src=video.dataset.src;video.preload='auto';video.load();});}
async function loadMedia(){if(mediaLoaded)return;if(mediaPromise)return mediaPromise;status.textContent='Loading synchronized videos…';const g=generation;mediaPromise=Promise.all(videos().map(metadataReady)).then(()=>{if(g!==generation)throw new Error('Scene changed.');mediaLoaded=true;status.textContent=`${selectedCase.frames} recorded frames · ${selectedCase.fps} fps · synchronized RGB and four-layer predictions`;}).catch(error=>{if(g===generation)mediaPromise=null;throw error;});return mediaPromise;}
let seekRequest=0;
async function seekFrame(frame,load=true){wantsPlayback=false;const request=++seekRequest,g=generation;frame=Math.max(0,Math.min(selectedCase.frames-1,frame));pauseOnly();frameLabel(frame);if(load){try{await loadMedia();}catch(e){if(g===generation&&request===seekRequest)throw e;return;}}if(g!==generation||request!==seekRequest)return;const time=frame/selectedCase.fps+.001;await Promise.all(videos().map(v=>new Promise(resolve=>{if(!mediaLoaded||Math.abs(v.currentTime-time)<.001){resolve();return;}const timer=setTimeout(done,2000);function done(){clearTimeout(timer);v.removeEventListener('seeked',done);resolve();}v.addEventListener('seeked',done,{once:true});v.currentTime=Math.min(time,v.duration-.001);})));if(request===seekRequest&&g===generation&&Math.abs(master.currentTime-time)>.5/selectedCase.fps){frameLabel(Math.floor(master.currentTime*selectedCase.fps));throw new Error('That frame is not available yet.');}}
function animate(){if(!isPlaying)return;const frame=Math.min(selectedCase.frames-1,Math.floor(master.currentTime*selectedCase.fps));frameLabel(frame);const time=master.currentTime;videos().slice(1).forEach(v=>{if(v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-time)>.04)v.currentTime=time;});raf=requestAnimationFrame(animate);}
function showError(error){pauseOnly();status.textContent=error.message+' Try playing again.';console.warn('Comparison media:',error.message);}
async function startComparison(restart = false) {
  const request = ++playRequest;
  ++seekRequest;
  cancelAnimationFrame(raf);
  try {
    await loadMedia();
    if (request !== playRequest) return;
    const time = restart ? 0 : master.currentTime;
    for (const video of videos()) {
      video.playbackRate = Number($('#speed').value);
      if (Math.abs(video.currentTime - time) > 0.015) video.currentTime = time;
    }
    await Promise.all(videos().map(video => video.play()));
    if (request !== playRequest) return;
    setPlayState(true);
    raf = requestAnimationFrame(animate);
  } catch (error) {
    if (request === playRequest) showError(error);
  }
}

function updateComparisonPlayback() {
  if (wantsPlayback && comparisonVisible && !document.hidden) startComparison();
  else pauseOnly();
}
let splitPercent = 50;
const comparisonGrid = $('#comparison-grid');

function setSplit(percent) {
  splitPercent = percent;
  comparisonGrid.style.setProperty('--split', percent + '%');
  for (const input of comparisonGrid.querySelectorAll('.split-input')) {
    input.value = percent;
    input.setAttribute('aria-valuetext', percent + '% SeeGroup, ' + (100 - percent) + '% TransLayers');
  }
}
comparisonGrid.addEventListener('input', event => {
  if (event.target.matches('.split-input')) setSplit(Number(event.target.value));
});

function predictionVideo(base, method, rank) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.loop = true;
  video.preload = 'none';
  video.poster = base + method + '_' + rank + '.jpg';
  video.dataset.src = base + method + '_' + rank + '.mp4';
  video.setAttribute('aria-label', (method === 'sg' ? 'SeeGroup' : 'TransLayers') + ' L' + rank);
  return video;
}

function layerComparison(base, rank) {
  const card = document.createElement('figure');
  card.className = 'layer-card';
  card.dataset.rank = rank;
  card.style.setProperty('--layer', palette[rank]);
  card.innerHTML = `<figcaption><span class="layer-dot" aria-hidden="true"></span>L${rank}</figcaption>
    <div class="split-view"><span class="split-line" aria-hidden="true"></span>
    <span class="split-grip" aria-hidden="true">↔</span>
    <input type="range" min="0" max="100" value="50" class="split-input"
      aria-label="Compare SeeGroup and TransLayers at L${rank}"></div>`;
  const left = predictionVideo(base, 'sg', rank);
  left.className = 'split-left';
  card.querySelector('.split-view').prepend(predictionVideo(base, 'ours', rank), left);
  return card;
}

function switchCase(id) {
  const next = cases.find(item => item.id === id) || fallbackCases.find(item => item.id === id);
  if (!next) return;
  pauseOnly();
  generation++;
  videos().forEach(video => { video.removeAttribute('src'); video.load(); });
  selectedCase = next;
  mediaLoaded = false;
  mediaPromise = null;
  const base = selectedCase.base || `assets/comparisons/${id}/`;
  const viewer = $('.viewer');
  viewer.toggleAttribute('data-native-aspect', Boolean(selectedCase.display_aspect));
  viewer.toggleAttribute('data-portrait', selectedCase.display_aspect < 1);
  viewer.style.setProperty('--comparison-aspect', selectedCase.display_aspect || 1.6);
  comparisonGrid.style.setProperty('--frame-aspect', selectedCase.display_aspect || 1.6);
  const poster = new Image();
  const sceneGeneration = generation;
  poster.onload = () => {
    if (sceneGeneration === generation) comparisonGrid.style.setProperty('--frame-aspect', poster.naturalWidth / poster.naturalHeight);
  };
  poster.src = base + 'sg_1.jpg';
  $('#case-title').textContent = selectedCase.title;
  $('#case-type').textContent = selectedCase.type;
  master.dataset.src = base + 'rgb.mp4';
  master.poster = base + 'rgb.jpg';
  slider.max = selectedCase.frames - 1;
  frameLabel(0);
  comparisonGrid.replaceChildren(...ranks.map(rank => layerComparison(base, rank)));
  setSplit(splitPercent);
  applyLayer($('.layer-options .active').dataset.layer);
  $$('[data-case]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.case === id)));
  status.textContent = '';
  $('#comparison-normalization').textContent = selectedCase.normalization === 'all-layer-full-clip'
    ? '45 frames at 16 fps. Each method uses one display range fitted across all frames and four layers; the range stays fixed throughout the clip. Colors show relative inverse depth.'
    : 'Recorded predictions at 16 fps. Each method uses full-clip L1 normalization; both methods and all layers share the final color range.';
  wantsPlayback = autoMotion;
  updateComparisonPlayback();
}
function applyLayer(value){$$('[data-layer]').forEach(b=>{b.classList.toggle('active',b.dataset.layer===value);b.setAttribute('aria-pressed',String(b.dataset.layer===value));});$$('.layer-card').forEach(f=>f.hidden=value!=='all'&&f.dataset.rank!==value);$$('.layer-grid').forEach(g=>g.classList.toggle('single',value!=='all'));}
$$('[data-case]').forEach(b=>b.addEventListener('click',()=>switchCase(b.dataset.case)));$$('[data-layer]').forEach(b=>b.addEventListener('click',()=>applyLayer(b.dataset.layer)));
playButton.addEventListener('click', () => {
  wantsPlayback = true;
  startComparison(true);
});
togglePlayback.addEventListener('click', () => {
  wantsPlayback = !isPlaying;
  if (wantsPlayback) startComparison();
  else pauseOnly();
});
new IntersectionObserver(([entry]) => {
  comparisonVisible = entry.isIntersecting;
  updateComparisonPlayback();
}).observe($('.viewer'));
document.addEventListener('visibilitychange', updateComparisonPlayback);
$('#previous').addEventListener('click',()=>seekFrame(Number(slider.value)-1).catch(showError));$('#next').addEventListener('click',()=>seekFrame(Number(slider.value)+1).catch(showError));slider.addEventListener('input',()=>seekFrame(Number(slider.value)).catch(showError));$('#speed').addEventListener('change',()=>videos().forEach(v=>v.playbackRate=Number($('#speed').value)));
switchCase('m07');
fetch('cases-v3.json')
  .then(response => {
    if (!response.ok) throw new Error('Comparison index unavailable');
    return response.json();
  })
  .then(rows => { cases = rows; })
  .catch(() => {
    $$('[data-case]').forEach(tab => {
      tab.disabled = !fallbackCases.some(scene => scene.id === tab.dataset.case);
    });
  });
// Original dataset views, grouped by the scene categories in the paper.
const descriptions = {
  everyday: 'Glass dispensers stand in front of a bathroom mirror. In the cooler, glass doors reveal bottles on the shelves behind them.',
  labs: 'Compare the glass front of a glovebox with flasks and reagent bottles on a sunlit laboratory bench.',
  retail: 'Goblets and jewelry sit behind glass in two different display cases.',
  architecture: 'Approach a revolving hotel door, then view a hinged glass partition from across a classroom.',
  transport: 'View the glass from inside one vehicle and outside another.'
};
const datasetVideos = $$('.dataset-video');
const datasetVisible = new Set();
const resumeDataset = new Set(autoMotion ? datasetVideos : []);
function updateDatasetVideo(video) {
  if (datasetVisible.has(video) && !document.hidden) {
    if (resumeDataset.delete(video)) video.play().catch(() => {});
  } else if (!video.paused) {
    resumeDataset.add(video);
    video.pause();
  }
}

const sceneTitles = {
  "everyday": [
    "Glass dispensers on a bathroom vanity",
    "Bottles behind glass cooler doors"
  ],
  "labs": [
    "Glovebox on a laboratory bench",
    "Glassware on a sunlit lab bench"
  ],
  "retail": [
    "Glassware in a museum case",
    "Jewelry beneath a glass counter"
  ],
  "architecture": [
    "Revolving hotel entrance",
    "Hinged classroom glass partition"
  ],
  "transport": [
    "Through a car windshield",
    "Vehicle glazing from the street"
  ]
};
function datasetCategory(category) {
  const architecture = category === 'architecture';
  $('#category-description').textContent = descriptions[category];
  $('#trajectory-note').textContent = architecture
    ? 'Hotel entrance: the 12-second camera path from the project film. Classroom: the full 385-frame dataset trajectory.'
    : 'Each video shows a complete 385-frame camera trajectory at 16 fps.';
  $$('[data-category]').forEach(button => {
    button.setAttribute('aria-selected', String(button.dataset.category === category));
  });
  for (let j = 1; j <= 2; j++) {
    const video = $('#dataset-video-' + j);
    const path = `assets/scene-films/${category}-${j}`;
    const revision = '?v=scenes3';
    const posterType = architecture && j === 1 ? '.png' : '.jpg';
    video.pause();
    $('#scene-title-' + j).textContent = sceneTitles[category][j - 1];
    video.poster = path + posterType + revision;
    video.src = path + '.mp4' + revision;
    video.preload = 'metadata';
    video.load();
    if (autoMotion) resumeDataset.add(video);
    updateDatasetVideo(video);
  }
}
$$('[data-category]').forEach(button => button.addEventListener('click', () => datasetCategory(button.dataset.category)));
const datasetObserver = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting) datasetVisible.add(target);
    else datasetVisible.delete(target);
    updateDatasetVideo(target);
  }
});
datasetVideos.forEach(video => datasetObserver.observe(video));
document.addEventListener('visibilitychange', () => datasetVideos.forEach(updateDatasetVideo));
$$('.scene-replay').forEach(button => button.addEventListener('click', () => {
  const video = document.getElementById(button.dataset.replay);
  video.currentTime = 0;
  video.play().catch(() => {});
}));
// Complete-video transparent-scene improvements from the fixed paper results.
const headlineMetrics=[{"value": 48.7, "label": "Reduction in relative depth error", "metric": "REL"}, {"value": 36.7, "label": "Reduction in root mean squared depth error", "metric": "RMSE"}, {"value": 35.0, "label": "Reduction in temporal depth-change error", "metric": "DTCE"}];
for(const metric of headlineMetrics){const card=document.createElement('article');card.className='summary-card';const value=document.createElement('strong');value.className='summary-value';value.textContent=metric.value.toFixed(1)+'%';const label=document.createElement('span');label.className='summary-label';label.textContent=metric.label;const name=document.createElement('span');name.className='summary-scope';name.textContent=metric.metric;card.append(value,label,name);document.querySelector('#result-summary').append(card);}
// Accessible figure enlargement and compact navigation.
const dialog=$('#lightbox');let figureZoom=1;function setFigureZoom(value){figureZoom=Math.max(1,Math.min(4,value));$('#lightbox-image').style.width=(100*figureZoom)+'%';$('#zoom-level').textContent=Math.round(100*figureZoom)+'%';}function openFigure(src,caption){setFigureZoom(1);$('#lightbox-image').src=src;$('#lightbox-caption').textContent=caption;dialog.showModal();document.body.classList.add('dialog-open');}
$$('[data-zoom]').forEach(b=>b.addEventListener('click',()=>openFigure(b.dataset.zoom,b.dataset.caption)));$$('[data-open-figure]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openFigure(a.getAttribute('href'),'Full-trajectory observations from TransLayers-Vid. Each row follows one scene across the 385-frame sequence.');}));$('#zoom-in').addEventListener('click',()=>setFigureZoom(figureZoom+.5));$('#zoom-out').addEventListener('click',()=>setFigureZoom(figureZoom-.5));$('#close-lightbox').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
const menu = $('.menu');
const nav = $('.topbar nav');
const destinations = [...nav.querySelectorAll('a')].map(link => ({
  link,
  section: document.querySelector(link.hash)
}));
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});
nav.addEventListener('click', event => {
  if (event.target.closest('a')) {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
});

let currentLink = null;
let navFrame = 0;
function updateCurrentSection() {
  navFrame = 0;
  const readingLine = nav.parentElement.offsetHeight + Math.min(120, window.innerHeight * 0.15);
  let next = null;
  for (const {link, section} of destinations) {
    if (section.getBoundingClientRect().top > readingLine) break;
    next = link;
  }
  if (next === currentLink) return;
  currentLink?.removeAttribute('aria-current');
  next?.setAttribute('aria-current', 'location');
  currentLink = next;
  menu.textContent = next?.textContent || 'Menu';
  menu.setAttribute('aria-label', next ? 'Navigation menu, current section: ' + next.textContent : 'Navigation menu');
}
function scheduleCurrentSection() {
  if (!navFrame) navFrame = requestAnimationFrame(updateCurrentSection);
}
window.addEventListener('scroll', scheduleCurrentSection, {passive: true});
window.addEventListener('resize', scheduleCurrentSection);
window.addEventListener('pageshow', scheduleCurrentSection);
const sectionResize = new ResizeObserver(scheduleCurrentSection);
document.querySelectorAll('section[id]').forEach(section => sectionResize.observe(section));
updateCurrentSection();
$$('[role=tablist]').forEach(list=>list.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const tabs=$$('[role=tab]',list),index=tabs.indexOf(document.activeElement);if(index<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+tabs.length)%tabs.length;tabs[next].focus();tabs[next].click();}));


// Native supplementary panels, arranged for the web rather than as paper-page images.
$$('[data-gallery-case]').forEach(button=>button.addEventListener('click',()=>{$$('[data-gallery-case]').forEach(b=>b.setAttribute('aria-selected',String(b===button)));$$('[data-gallery-panel]').forEach(panel=>panel.hidden=panel.dataset.galleryPanel!==button.dataset.galleryCase);}));

// Preloaded, looped strips avoid background source changes and their loading gaps.
const heroBands=document.querySelector('.hero-bands');
const heroBandVideos=[...heroBands.querySelectorAll('video')];
const bandReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let heroBandsVisible=true;
function updateHeroBands(){const run=heroBandsVisible&&!document.hidden&&!bandReducedMotion.matches;heroBands.classList.toggle('paused',!run);heroBandVideos.forEach(v=>{if(run)v.play().catch(()=>{});else v.pause();});}
new IntersectionObserver(entries=>{heroBandsVisible=entries[0].isIntersecting;updateHeroBands();},{threshold:.03}).observe(document.querySelector('#overview'));
document.addEventListener('visibilitychange',updateHeroBands);bandReducedMotion.addEventListener('change',updateHeroBands);updateHeroBands();

// Keep the embedded overview within the pixel dimensions of its source.
const film = $('#project-film');
function sizeOverview() {
  const pixels = film.videoWidth || Number(film.getAttribute('width'));
  film.style.setProperty('--native-width', (pixels / window.devicePixelRatio) + 'px');
}
film.addEventListener('loadedmetadata', sizeOverview);
window.addEventListener('resize', sizeOverview);
sizeOverview();

// Keep the four predicted surfaces on the RGB recording's timebase.
const doorPreview = document.querySelector('.door-preview');
const doorClips = Array.from(doorPreview.querySelectorAll('video'));
const doorRGB = doorClips[0];
const doorToggle = doorPreview.querySelector('button');
let doorEnabled = !bandReducedMotion.matches;
let doorVisible = false;
let doorRun = 0;
let doorTick;

function syncDoorLayers() {
  for (const layer of doorClips.slice(1)) {
    if (layer.readyState >= 2 && !layer.seeking && Math.abs(layer.currentTime - doorRGB.currentTime) > 1 / 16) {
      layer.currentTime = doorRGB.currentTime;
    }
  }
}

async function updateDoorPlayback() {
  const run = ++doorRun;
  clearInterval(doorTick);
  doorToggle.textContent = doorEnabled ? 'Pause' : 'Play';
  doorToggle.setAttribute('aria-label', doorToggle.textContent + ' revolving doors');
  if (!doorEnabled || !doorVisible || document.hidden) {
    doorClips.forEach(clip => clip.pause());
    return;
  }
  try {
    await Promise.all(doorClips.map(clip => clip.play()));
    if (run !== doorRun) return;
    syncDoorLayers();
    doorTick = setInterval(syncDoorLayers, 100);
  } catch {
    if (run !== doorRun) return;
    doorEnabled = false;
    updateDoorPlayback();
  }
}

doorToggle.addEventListener('click', () => {
  doorEnabled = !doorEnabled;
  updateDoorPlayback();
});
new IntersectionObserver(([entry]) => {
  doorVisible = entry.isIntersecting;
  updateDoorPlayback();
}).observe(doorPreview);
document.addEventListener('visibilitychange', updateDoorPlayback);
bandReducedMotion.addEventListener('change', () => {
  doorEnabled = !bandReducedMotion.matches;
  updateDoorPlayback();
});
