import {allowedURL, resourceURL, safeName, extensionOf, stripVideoLabel, videoDisplayName, outputName, uniqueName, parseCatalog, parseStudy, parseResources, resolveResource, chapterURL, assertCoursePage, mimeFor, sleep, MAX_FILE_BYTES} from './core.js';

const $ = id => document.getElementById(id);
const model = { chapters: [], source: null, busy: false, cancelled: false, records: [], failedIds: new Set(), used: new Set(), saved: 0, skipped: 0, errors: 0, objectURLs: new Map() };
const ZIP_LIMIT = 200 * 1024 * 1024;
const SCAN_CONCURRENCY = 6;
const activeRequests = new Set();
const chapterRows = new Map();
const dirtyChapters = new Set();
let renderTimer;
let checkpointTimer;
let recentPreview;
function scheduleScanRender(chapter) {
  dirtyChapters.add(chapter);
  if (renderTimer) return;
  renderTimer = setTimeout(()=>{
    renderTimer = null;
    render(dirtyChapters);
    dirtyChapters.clear();
  },100);
}
function filenameFor(chapter, file, extension, index, count, includeNumber) {
  if (file.nameMode === 'original' && file.name) {
    const original = displayName(file);
    const originalExt = extensionOf(original);
    return safeName(originalExt ? original.slice(0,-originalExt.length) : original) + extension;
  }
  const chapterName = file.media === 'video' ? stripVideoLabel(chapter.title) || '课件' : chapter.title;
  const title = (includeNumber && chapter.number ? chapter.number+' ' : '')+chapterName;
  return outputName({title},extension,index,count);
}
function displayName(file) {
  return file.media === 'video' ? videoDisplayName(file.name) : file.name;
}
function abortRequests() {
  for (const controller of activeRequests) controller.abort();
}
const parseHTML = html => new DOMParser().parseFromString(html, 'text/html');
const statusLabels = {pending:'待扫描',working:'扫描中',empty:'无课件 · 跳过',ready:'有课件',done:'已下载',error:'失败',stopped:'已停止'};

function log(message, error = false) {
  const time = new Date().toLocaleTimeString('zh-CN', {hour12:false});
  model.records.push({time, message, error});
  const li = document.createElement('li'); li.textContent = `${time}  ${message}`;
  if (error) li.className = 'error';
  $('log').append(li); $('log').scrollTop = $('log').scrollHeight;
  $('report').disabled = false;
}
function notice(message, error = false) { $('notice').textContent = message; $('notice').classList.toggle('error', error); }
function visibleChapters() {
  const term = $('search').value.trim().toLowerCase();
  return term ? model.chapters.filter(c => `${c.number} ${c.title}`.toLowerCase().includes(term)) : model.chapters;
}
function chooseFile(chapter, file, selected) {
  chapter.fileChoices ||= new Map();
  chapter.fileChoices.set(file.objectid, selected); file.selected = selected;
  if (chapter.state === 'done') chapter.state = 'ready';
  if (selected) chapter.selected = true;
}
function visibleFiles(chapter) { return chapter.files.filter(file=>$('media').checked || !file.media); }
function chosenFiles(chapter) { return visibleFiles(chapter).filter(file=>file.selected !== false); }
function needsMediaRescan(chapter, includeMedia) {
  return !chapter.containerOnly && includeMedia && chapter.mediaSetting === false;
}
const mediaRescanHint = '音视频设置已更改。请重新扫描相关课节，确认清单后再下载。';
function checkpoint() {
  clearTimeout(checkpointTimer);
  if (!model.key || !model.loaded) return;
  try {
    const chapters = model.chapters.map(c=>({
      id:c.id, selected:c.selected, files:c.files, mediaSetting:c.mediaSetting,
      choices:[...(c.fileChoices || [])], scanError:c.scanError
    }));
    const settings = Object.fromEntries(['zip','split-zip','number','media'].map(id=>[id,$(id).checked]));
    localStorage.setItem(model.key,JSON.stringify({chapters,settings,pending:model.pending}));
  } catch {
    notice('无法保存本地进度，请保持任务面板打开。',true);
  }
}
function scheduleCheckpoint() {
  clearTimeout(checkpointTimer);
  checkpointTimer = setTimeout(checkpoint,120);
}
function fileKey(c,file) { return c.id+'/'+file.objectid; }
function retryable(c) { return c.scanError || chosenFiles(c).some(file=>file.result==='failed'); }
async function restore() {
  const saved = JSON.parse(localStorage.getItem(model.key) || 'null');
  if (!saved) return false;
  const progress = new Map(saved.chapters.map(c=>[c.id,c]));
  const pending = saved.pending;
  const [item] = pending ? await chrome.downloads.search({id:pending.id}) : [];
  model.pending = item?.state === 'in_progress' ? pending : null;
  for (const c of model.chapters) {
    const prior = progress.get(c.id);
    if (!prior) continue;
    const {selected,files,mediaSetting,scanError,choices} = prior;
    Object.assign(c,{selected,files,mediaSetting,scanError,fileChoices:new Map(choices)});
    for (const file of files) {
      if (file.media && !c.fileChoices.has(file.objectid)) file.selected = false;
      if (item?.state==='complete' && pending.keys.includes(fileKey(c,file))) file.result='saved';
    }
    c.state = scanError ? 'error' : files.length ? 'ready' : mediaSetting===undefined ? 'pending' : 'empty';
    c.error = scanError || '';
  }
  for (const [id,value] of Object.entries(saved.settings)) $(id).checked=value;
  return true;
}
function cloneTemplate(id) { return $(id).content.firstElementChild.cloneNode(true); }
function chapterRow(c) {
  const block = cloneTemplate('chapter-template');
  const row = block.firstElementChild;
  const input = row.querySelector('input');
  const inputLabel = `${c.number} ${c.title}`;
  block.dataset.chapterId = c.id;
  row.classList.toggle('group',c.group);
  row.title = c.error || '';
  input.checked = c.selected;
  input.disabled = model.busy;
  input.setAttribute('aria-label',inputLabel);
  input.addEventListener('change',()=>{
    c.selected = input.checked;
    if (c.group) for (const child of model.chapters) {
      if (child.number.startsWith(c.number+'.')) child.selected = input.checked;
    }
    render(c.group ? null : []);
  });
  row.querySelector('.num').textContent = c.number;
  row.querySelector('.title').append(c.title);
  const shown = visibleFiles(c);
  const count = shown.filter(file=>file.selected !== false).length;
  const badge = row.querySelector('.badge');
  badge.classList.add(c.state);
  badge.textContent = c.state === 'ready' ? `已选 ${count}/${shown.length} 份` : statusLabels[c.state];
  if (!shown.length) return block;

  const list = cloneTemplate('file-list-template');
  list.setAttribute('aria-label',inputLabel+'的课件');
  list.querySelector('span').textContent = `${count}/${shown.length} 份已勾选`;
  list.querySelectorAll('button').forEach((button,index)=>{
    button.disabled = model.busy;
    button.addEventListener('click',()=>{
      for (const file of shown) chooseFile(c,file,index===0);
      render([c]);
    });
  });
  shown.forEach((file,index)=>{
    const item = cloneTemplate('file-template');
    const name = displayName(file) || `课件 ${index+1}`;
    const check = item.querySelector('input');
    const preview = item.querySelector('.preview-button');
    const modes = item.querySelector('.name-options');
    const result = item.querySelector('.file-result');
    const [filename,savedAs] = item.querySelector('.file-description').children;
    check.checked = file.selected !== false;
    check.disabled = preview.disabled = model.busy;
    check.setAttribute('aria-label',`${inputLabel} · 第${index+1}份 · ${name}`);
    check.addEventListener('change',()=>{chooseFile(c,file,check.checked); render([c]);});
    preview.setAttribute('aria-label','预览 '+name);
    preview.addEventListener('click',()=>void previewFile(c,file));
    modes.setAttribute('aria-label','文件名方式 '+name);
    filename.textContent = `${index+1}. ${name}`;
    if (file.result) {
      result.hidden = false;
      result.textContent = file.result === 'saved' ? '已保存' : '失败 · '+file.error;
    }
    const updateName = ()=>{
      savedAs.textContent = '保存为：'+filenameFor(c,file,file.extension || '',index,shown.length,$('number').checked);
      for (const button of modes.children) button.setAttribute('aria-pressed',String(button.value === (file.nameMode || 'chapter')));
    };
    for (const button of modes.children) {
      button.disabled = model.busy;
      button.addEventListener('click',()=>{file.nameMode = button.value; updateName(); checkpoint();});
    }
    updateName();
    list.append(item);
  });
  block.append(list);
  return block;
}
function render(changed = null, persist = true) {
  const visible = visibleChapters();
  if (changed) {
    for (const chapter of changed) {
      const previous = chapterRows.get(chapter);
      if (!previous) continue;
      const row = chapterRow(chapter);
      const focused = document.activeElement;
      const position = previous.contains(focused) ? [...previous.querySelectorAll('input,button')].indexOf(focused) : -1;
      previous.replaceWith(row);
      if (position >= 0) row.querySelectorAll('input,button')[position]?.focus({preventScroll:true});
      chapterRows.set(chapter,row);
    }
  } else {
    chapterRows.clear();
    const fragment = document.createDocumentFragment();
    for (const chapter of visible) {
      const row = chapterRow(chapter);
      chapterRows.set(chapter,row);
      fragment.append(row);
    }
    if (chapterRows.size) $('chapters').replaceChildren(fragment);
    else {
      const empty = document.createElement('p'); empty.className = 'empty';
      empty.textContent = model.chapters.length ? '没有匹配的章节' : '未读取到目录，请先打开课程章节页面';
      $('chapters').replaceChildren(empty);
    }
  }
  const selected = model.chapters.filter(c=>c.selected);
  const selectedFiles = selected.reduce((sum,c)=>sum+chosenFiles(c).length,0);
  $('selection').textContent = `共 ${model.chapters.length} 个目录项，已选 ${selected.length} 项 · ${selectedFiles} 份已识别课件`;
  const visibleSelected = visible.filter(c=>c.selected).length;
  $('all').checked = visibleSelected > 0 && visibleSelected === visible.length;
  $('all').indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
  for (const id of ['start','scan','rescan']) $(id).disabled = model.busy || selected.length === 0;
  $('split-zip').disabled = model.busy || !$('zip').checked;
  for (const id of ['reload','all','invert','has-files','zip','number','media']) $(id).disabled = model.busy;
  $('stop').disabled = !model.busy || model.cancelled;
  $('retry').disabled = model.busy || !model.chapters.some(retryable);
  $('clear-saved').disabled = model.busy || Boolean(model.pending) || !model.chapters.some(c=>c.selected && chosenFiles(c).some(file=>file.result==='saved'));
  $('report').disabled = model.busy || model.records.length === 0;
  if (persist) scheduleCheckpoint();
}
function checkStopped() { if (model.cancelled) throw new DOMException('任务已停止', 'AbortError'); }
function updateProgress(current, total) {
  const percent = total ? Math.round(current / total * 100) : 0;
  $('progress').value = percent; $('percent').textContent = percent + '%';
  $('summary').textContent = `课节 ${current}/${total} · 已保存 ${model.saved} 份 · 跳过 ${model.skipped} 节 · 失败 ${model.errors} 项`;
}

// The function runs only when opening/refreshing the manager, in the selected course tab.
function inspectCourse() {
  const catalogHtml = [...document.querySelectorAll('.posCatalog_select')].map(e=>e.outerHTML).join('');
  const studyHtml = [...document.querySelectorAll('iframe[src*="/knowledge/cards"], [onclick*="changeDisplayContent"]')].map(e=>e.outerHTML).join('');
  let title = '';
  try {
    const frame = document.querySelector('iframe[src*="/knowledge/cards"]');
    const scripts = [...(frame?.contentDocument?.querySelectorAll('script') || [])];
    for (const script of scripts) {
      const m = script.textContent.match(/"coursename"\s*:\s*("(?:\\.|[^"\\])*")/);
      if (m) { title = JSON.parse(m[1]); break; }
    }
  } catch { /* a cross-origin card is read later via an authorized request */ }
  const context = {courseId:document.querySelector('#curCourseId')?.value || '',clazzid:document.querySelector('#curClazzId')?.value || '',cpi:document.querySelector('#curCpi')?.value || ''};
  return { url: location.href, catalogHtml, studyHtml, title, context };
}
async function init() {
  model.loaded = false;
  model.source = null; model.chapters = []; model.failedIds.clear();
  try {
    const sourceId = Number(new URLSearchParams(location.search).get('source'));
    if (!sourceId) throw new Error('请在学习通课程章节页面点击扩展图标打开本页');
    const [result] = await chrome.scripting.executeScript({target:{tabId:sourceId}, func:inspectCourse});
    const source = result.result;
    allowedURL(source.url);
    model.chapters = parseCatalog(parseHTML(source.catalogHtml));
    if (!model.chapters.length) throw new Error('课程目录尚未载入。请在课程页面等待目录出现，再点击“刷新目录”');
    source.template = parseHTML(source.studyHtml).querySelector('iframe[src]')?.getAttribute('src');
    if (source.template) source.template = allowedURL(source.template, source.url);
    model.source = source;
    $('course').textContent = source.title || '当前课程';
    const tab = await chrome.tabs.getCurrent();
    await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:[tab.id + 1], addRules:[{
      id:tab.id + 1, priority:1,
      action:{type:'modifyHeaders',requestHeaders:[{header:'Referer',operation:'set',value:new URL(source.url).origin + '/'}]},
      condition:{initiatorDomains:[chrome.runtime.id],tabIds:[tab.id],requestDomains:['chaoxing.com','chaoxing.com.cn','cldisk.com'],resourceTypes:['xmlhttprequest','media','image']}
    }]});
    const page = new URL(source.url);
    const course = source.context.courseId || page.searchParams.get('courseId') || page.searchParams.get('courseid');
    const clazz = source.context.clazzid || page.searchParams.get('clazzid');
    const student = source.context.cpi || page.searchParams.get('cpi');
    model.key = course && clazz && student ? JSON.stringify([page.origin,course,clazz,student]) : null;
    const restored = model.key && await restore();
    model.loaded = true;
    notice(restored ? '已恢复课件清单与保存记录。点击“下载选中课件”继续。' : '勾选课节后点击下载，后续将自动扫描、跳过空章节并保存课件。');
    log(`已读取 ${model.chapters.length} 个目录项。`);
  } catch (e) { notice(e.message, true); log(e.message, true); }
  render();
}

async function request(url, binary = false) {
  url = binary ? resourceURL(url) : allowedURL(url);
  checkStopped();
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    checkStopped();
    const controller = new AbortController();
    activeRequests.add(controller);
    const timeout = setTimeout(() => controller.abort(), binary ? 180000 : 45000);
    try {
      const response = await fetch(url, {credentials:'include', signal:controller.signal, cache:'no-store'});
      if (!response.ok) throw new Error(`请求失败 HTTP ${response.status}`);
      if (binary) resourceURL(response.url || url);
      else allowedURL(response.url || url);
      if (/passport|\/login(?:[/?]|$)/i.test(response.url)) throw new Error('登录已失效，请在课程页重新登录后重试');
      if (!binary) return await response.text();
      const type = response.headers.get('Content-Type') || '';
      if (/text\/html|application\/json/i.test(type)) throw new Error('下载接口返回了网页或错误信息，请检查登录和资源权限');
      const expected = Number(response.headers.get('Content-Length'));
      if (expected > MAX_FILE_BYTES) throw new Error('单个文件超过 256 MB，请在课程页单独下载');
      const chunks = []; let received = 0, lastProgress = -Infinity;
      if (!response.body) return new Uint8Array(await response.arrayBuffer());
      const reader = response.body.getReader();
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        checkStopped(); received += value.byteLength;
        if (received > MAX_FILE_BYTES) { await reader.cancel(); throw new Error('单个文件超过 256 MB，请在课程页单独下载'); }
        chunks.push(value);
        const now = performance.now();
        if (now-lastProgress >= 100) {
          lastProgress = now;
          $('transfer').textContent = `接收课件：${(received / 1048576).toFixed(1)} MB` +
            (expected ? ` / ${(expected / 1048576).toFixed(1)} MB` : '');
        }
      }
      if (!received) throw new Error('下载文件为空');
      const bytes = new Uint8Array(received); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.length; }
      const prefix = new TextDecoder().decode(bytes.subarray(0,256)).trimStart();
      if (/^(<!doctype\s+html|<html[\s>]|<script[\s>])/i.test(prefix)) throw new Error('服务器返回了登录或错误页面，已阻止保存为课件');
      return bytes;
    } catch (error) {
      if (model.cancelled) checkStopped();
      lastError = error.name === 'AbortError' ? new Error('网络请求超时') : error;
      if (/登录|权限|未授权|不安全|256 MB|网页|错误信息|地址不在/.test(lastError.message)) break;
      if (attempt < 2) await sleep(700 * (attempt + 1));
    } finally { clearTimeout(timeout); activeRequests.delete(controller); }
  }
  throw lastError;
}

const previewDialog = $('file-preview');
let previewSession;
async function previewFile(chapter, file) {
  if (previewSession || model.busy) return;
  model.cancelled = false;
  const session = {chapter,file};
  previewSession = session;
  $('preview-title').textContent = displayName(file) || chapter.title;
  $('preview-choice').checked = file.selected !== false;
  $('preview-status').textContent = '正在加载预览…';
  previewDialog.showModal();
  try {
    const key = model.key+'|'+file.objectid;
    if (recentPreview?.key === key) {
      displayPreview(session,recentPreview.blob);
      return;
    }
    const endpoint = new URL('/ananas/status/'+encodeURIComponent(file.objectid)+'?flag=normal',model.source.url);
    const info = JSON.parse(await request(endpoint.href));
    if (session.closed) return;
    const extension = file.extension || '';
    const image = /^\.(png|jpe?g|gif|webp|bmp)$/.test(extension);
    if (info.status !== 'success') throw new Error('课件服务器暂未返回可用文件。');
    if (file.media || image) {
      const address = file.media && info.http ? resourceURL(info.http,model.source.url) : resolveResource(info,file,model.source.url).url;
      const audio = file.media === 'audio' || /^\.(mp3|m4a|aac|wav|flac|ogg)$/.test(extension);
      const viewer = document.createElement(image ? 'img' : audio ? 'audio' : 'video');
      if (image) viewer.alt = $('preview-title').textContent;
      else { viewer.controls = true; viewer.preload = 'metadata'; }
      viewer.addEventListener('error',()=>{ if (!session.closed) $('preview-status').textContent = '这个文件暂时无法在浏览器中预览。'; });
      viewer.addEventListener(image ? 'load' : 'loadedmetadata',()=>{ if (!session.closed) $('preview-status').textContent = ''; });
      $('preview-status').textContent = image ? '正在加载图片…' : '可点击播放器开始预览。';
      $('preview-content').replaceChildren(viewer);
      viewer.src = address;
      return;
    }
    let url, type;
    if (info.pdf) {
      url = resourceURL(info.pdf,model.source.url);
      type = 'application/pdf';
    } else if (extension === '.pdf') {
      url = resolveResource(info,file,model.source.url).url;
      type = 'application/pdf';
    } else {
      $('preview-status').textContent = '原站未提供可预览的版本。你仍可根据文件名决定是否下载。';
      return;
    }
    const bytes = await request(url,true);
    if (session.closed) return;
    if (new TextDecoder().decode(bytes.subarray(0,5)) !== '%PDF-') throw new Error('服务器未返回 PDF 预览。');
    const blob = new Blob([bytes],{type});
    if (blob.size <= 32*1024*1024) recentPreview = {key,blob};
    displayPreview(session,blob);
  } catch (error) {
    if (!session.closed) $('preview-status').textContent = '无法预览。'+error.message;
  } finally {
    session.finished = true;
    if (session.closed) { previewSession = null; model.cancelled = false; }
  }
}
function displayPreview(session, blob) {
  session.url = URL.createObjectURL(blob);
  const viewer = document.createElement('iframe');
  viewer.title = 'PDF 课件预览';
  viewer.src = session.url;
  $('preview-content').replaceChildren(viewer);
  $('preview-status').textContent = '';
}
previewDialog.addEventListener('close',()=>{
  const session = previewSession;
  if (!session) return;
  session.closed = true;
  if (!session.finished) { model.cancelled = true; abortRequests(); }
  else previewSession = null;
  const player = $('preview-content').querySelector('audio,video');
  if (player) { player.pause(); player.removeAttribute('src'); player.load(); }
  $('preview-content').replaceChildren();
  if (session.url) URL.revokeObjectURL(session.url);
});
$('preview-choice').addEventListener('change',()=>{
  if (!previewSession) return;
  chooseFile(previewSession.chapter,previewSession.file,$('preview-choice').checked);
  render([previewSession.chapter]);
});
async function scanChapter(c) {
  c.state = 'working'; c.error = ''; scheduleScanRender(c);
  if (c.containerOnly) {
    c.files = []; c.state = 'empty'; c.mediaSetting = 'all';
    log(`${c.number} ${c.title}：目录标题，自动跳过`); return;
  }
  const study = chapterURL(model.source,c.id);
  const doc = parseHTML(await request(study));
  assertCoursePage(doc);
  // A login/error page must never be classified as an empty chapter.
  if (!doc.querySelector('iframe[src*="/knowledge/cards"]')) throw new Error('章节接口未返回课件卡片，请在课程页检查章节是否已开放');
  const cardURLs = parseStudy(doc, study, c.id);
  const found = new Map();
  for (let start=0; start<cardURLs.length; start+=2) {
    const batch = await Promise.allSettled(cardURLs.slice(start,start+2).map(async url=>{
      const card = parseHTML(await request(url));
      assertCoursePage(card);
      if (!card.querySelector('.ans-cc, iframe[objectid]') && ![...card.scripts].some(s=>/mArg\s*=\s*\{/.test(s.textContent))) throw new Error('卡片内容无法识别');
      return parseResources(card,true);
    }));
    for (const result of batch) {
      if (result.status === 'rejected') throw result.reason;
      for (const file of result.value) found.set(file.objectid,file);
    }
  }
  c.fileChoices ||= new Map();
  const previous = new Map(c.files.map(file=>[file.objectid,file]));
  c.files = [...found.values()].map(file=>{
    const prior = previous.get(file.objectid);
    return {...file,selected:c.fileChoices.get(file.objectid) ?? !file.media,nameMode:prior?.nameMode,result:prior?.result,error:prior?.error};
  });
  c.scanError = '';
  c.state = c.files.length ? 'ready' : 'empty'; c.mediaSetting = 'all';
  log(`${c.number} ${c.title}：${c.files.length ? `识别到 ${c.files.length} 份课件` : '没有课件，自动跳过'}`);
  scheduleScanRender(c);
}

async function saveBlob(blob, filename, keys = []) {
  if (model.busy) checkStopped();
  const url = URL.createObjectURL(blob);
  try {
    const id = await chrome.downloads.download({url,filename,saveAs:false,conflictAction:'uniquify'});
    model.objectURLs.set(id,url);
    if (keys.length) { model.pending = {id,keys}; checkpoint(); }
    // Register then check state to cover downloads that finish before the listener attaches.
    await new Promise((resolve,reject) => {
      let settled = false;
      const finish = error => { if (settled) return; settled = true; clearTimeout(timer); chrome.downloads.onChanged.removeListener(listener); if (error) reject(error); else resolve(); };
      const listener = delta => {
        if (delta.id !== id) return;
        if (delta.state?.current === 'complete') finish();
        else if (delta.state?.current === 'interrupted') finish(model.cancelled ? new DOMException('任务已停止','AbortError') : new Error(`浏览器未保存文件：${delta.error?.current || '下载中断'}`));
      };
      const timer = setTimeout(()=>finish(new Error('等待浏览器保存超时，请检查下载记录中的拦截提示')),180000);
      chrome.downloads.onChanged.addListener(listener);
      chrome.downloads.search({id}).then(([item]) => {
        if (item?.state === 'complete') finish();
        else if (item?.state === 'interrupted') finish(new Error(`浏览器未保存文件：${item.error || '下载中断'}`));
      }).catch(finish);
    });
  } finally {
    for (const [id,value] of model.objectURLs) if (value === url) model.objectURLs.delete(id);
    URL.revokeObjectURL(url);
  }
}
function archiveLabel(group) {
  const types = {pdf:'PDF', media:'音视频', other:'其他课件'};
  return (model.supplement ? '补充课件' : '课件') + (types[group] ? '_'+types[group] : '');
}
async function archiveBlob(files) {
  const worker = new Worker('archive-worker.js');
  const controller = new AbortController();
  activeRequests.add(controller);
  try {
    return await new Promise((resolve,reject)=>{
      controller.signal.addEventListener('abort',()=>reject(new DOMException('任务已停止','AbortError')),{once:true});
      worker.addEventListener('error',()=>reject(new Error('无法启动 ZIP 打包程序')));
      worker.addEventListener('message',({data})=>{
        if (data.error) reject(new Error(data.error));
        else if (data.blob) resolve(data.blob);
        else $('transfer').textContent = `正在打包：${data.percent}%`;
      });
      const entries = files.map(({name,bytes,compress})=>({name,bytes,compress}));
      worker.postMessage(entries,entries.map(({bytes})=>bytes.buffer));
    });
  } finally {
    activeRequests.delete(controller);
    worker.terminate();
  }
}
async function flushArchive(group, batch) {
  if (!batch.files.length) return;
  checkStopped();
  $('transfer').textContent = '正在生成 ZIP，请稍候…';
  const blob = await archiveBlob(batch.files);
  const name = `超星课件/${safeName($('course').textContent)}/${safeName($('course').textContent)}_${archiveLabel(group)}_${String(++batch.part).padStart(2,'0')}.zip`;
  await saveBlob(blob,name,batch.files.map(({chapter,file})=>fileKey(chapter,file)));
  for (const {file} of batch.files) file.result = 'saved';
  model.pending = null;
  model.saved += batch.files.length;
  checkpoint();
  log(`已保存压缩包：${name.split('/').pop()}`);
  resetArchive(batch);
}
function resetArchive(batch) {
  batch.files = [];
  batch.bytes = 0;
}
async function saveArchive(group,batch) {
  try { await flushArchive(group,batch); }
  catch (error) {
    if (error.name === 'AbortError') throw error;
    for (const {chapter,file} of batch.files) {
      file.result = 'failed';
      file.error = error.message;
      model.failedIds.add(chapter.id);
      model.errors++;
    }
    model.pending = null;
    resetArchive(batch);
    checkpoint();
    log(`${archiveLabel(group)} ZIP 保存失败 · ${error.message}`,true);
  }
}
async function downloadChapter(c, options) {
  let failures = 0;
  const files = visibleFiles(c);
  for (let i = 0; i < files.length; i++) {
    checkStopped();
    const resource = files[i];
    if (resource.selected === false) continue;
    if (resource.result === 'saved' || (options.retry && resource.result !== 'failed')) continue;
    try {
      $('transfer').textContent = `解析课件：${c.title}（${i+1}/${files.length}）`;
      const endpoint = new URL(`/ananas/status/${encodeURIComponent(resource.objectid)}?flag=normal`, model.source.url);
      let info;
      try { info = JSON.parse(await request(endpoint.href)); }
      catch (e) { if (e.name === 'AbortError') throw e; throw new Error('资源接口未返回有效信息，请检查课程登录状态及资源权限'); }
      const resolved = resolveResource(info, resource, model.source.url);
      const data = await request(resolved.url,true);
      const filename = uniqueName(filenameFor(c,resource,resolved.extension,i,files.length,options.number),model.used);
      if (options.zip) {
        const group = !options.splitZip ? 'all' : resource.media ? 'media' : resolved.extension === '.pdf' ? 'pdf' : 'other';
        if (!model.archives.has(group)) {
          const batch = {part:0};
          resetArchive(batch);
          model.archives.set(group,batch);
        }
        const batch = model.archives.get(group);
        const buffered = [...model.archives.values()].reduce((total,entry)=>total+entry.bytes,0);
        if (buffered + data.byteLength > ZIP_LIMIT) {
          for (const [key,entry] of model.archives) await saveArchive(key,entry);
        }
        const compress = /^(\.txt|\.csv|\.rtf)$/.test(resolved.extension);
        batch.bytes += data.byteLength;
        batch.files.push({chapter:c,file:resource,name:filename,bytes:data,compress});
      } else {
        await saveBlob(new Blob([data],{type:mimeFor(resolved.extension)}),`超星课件/${safeName($('course').textContent)}/${filename}`,[fileKey(c,resource)]);
        resource.result = 'saved'; model.pending = null; model.saved++;
        checkpoint();
      }
      log(`${options.zip ? '已加入打包' : '已保存'}：${filename}`);
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      resource.result = 'failed'; resource.error = e.message;
      checkpoint();
      failures++; model.errors++; model.failedIds.add(c.id);
      log(`${c.number} ${c.title}，第 ${i+1} 份课件失败：${e.message}`,true);
    }
  }
  c.state = failures ? 'error' : (options.zip ? 'ready' : 'done');
  c.error = failures ? `${failures} 份课件下载失败` : '';
}
async function run(scanOnly = false, retry = false, forceScan = false) {
  if (model.busy || !model.loaded || model.reconciling || previewSession) return;
  if (model.pending) {
    model.reconciling = true;
    const pending = model.pending;
    let item;
    try { [item] = await chrome.downloads.search({id:pending.id}); }
    catch { notice('无法读取上次的下载记录，请重试。',true); return; }
    finally { model.reconciling = false; }
    if (item?.state === 'in_progress') {
      notice('浏览器仍在保存上次的下载。完成后再继续。'); return;
    }
    for (const c of model.chapters) for (const file of c.files) {
      if (item?.state === 'complete' && pending.keys.includes(fileKey(c,file))) file.result = 'saved';
    }
    model.pending = null;
    checkpoint();
  }
  const selected = model.chapters.filter(c=>retry ? retryable(c) : c.selected);
  if (!selected.length) return;
  const options = {zip:$('zip').checked,splitZip:$('split-zip').checked,number:$('number').checked,media:$('media').checked,retry};
  const stale = selected.filter(c=>needsMediaRescan(c,options.media));
  if (!scanOnly && stale.length) {
    for (const c of stale) c.selected = true;
    render();
    notice(mediaRescanHint);
    return;
  }
  if (!scanOnly && selected.every(c=>c.mediaSetting!==undefined && c.state!=='pending') && !selected.some(c=>chosenFiles(c).length)) {
    notice('请先勾选至少一份课件；也可以重新扫描其他课节。'); return;
  }
  model.busy = true; model.cancelled = false; model.saved = 0; model.skipped = 0; model.errors = 0;
  model.archives = new Map();
  model.supplement = retry;
  model.used = new Set(); model.failedIds = new Set();
  render(); log(`${scanOnly ? '开始扫描' : '开始下载'}：${selected.length} 个目录项${options.zip && !scanOnly ? '，ZIP 打包' : ''}`);
  notice('任务进行中，请保持本页打开。'); let completed = 0;
  const zipChapters = new Set();
  try {
    const prepareChapter = async c => {
      const needsScan = c.mediaSetting === undefined;
      try {
        checkStopped();
        if (needsScan || (scanOnly && (forceScan || c.scanError || needsMediaRescan(c,options.media)))) await scanChapter(c);
        else c.scanError = '';
        return {needsScan};
      } catch (error) {
        return {error};
      }
    };
    const processChapter = async (c, preparation = prepareChapter(c)) => {
      try {
        const {error,needsScan} = await preparation;
        checkStopped();
        if (error) throw error;
        if (!visibleFiles(c).length) model.skipped++;
        else if (!scanOnly && !chosenFiles(c).length) {model.skipped++; log(`${c.number} ${c.title}：未勾选课件，跳过下载`);}
        else if (!scanOnly) { if (options.zip) zipChapters.add(c); await downloadChapter(c,{...options,retry:retry && !needsScan}); }
      } catch (e) {
        if (e.name === 'AbortError') { c.state = 'stopped'; throw e; }
        c.state = 'error'; c.error = e.message; c.scanError = e.message; model.errors++; model.failedIds.add(c.id);
        log(`${c.number} ${c.title}：${e.message}`,true);
      }
      completed++; updateProgress(completed,selected.length); scheduleScanRender(c);
    };
    if (scanOnly) {
      let next = 0;
      const workers = Array.from({length:Math.min(SCAN_CONCURRENCY,selected.length)},async()=>{
        while (!model.cancelled && next < selected.length) await processChapter(selected[next++]);
      });
      const results = await Promise.allSettled(workers);
      checkStopped();
      const failure = results.find(result=>result.status==='rejected');
      if (failure) throw failure.reason;
    } else {
      // Fetch metadata ahead of the current file while keeping save/ZIP operations in chapter order.
      const pending = new Map();
      let next = 0;
      try {
        for (const c of selected) {
          checkStopped();
          while (next < selected.length && pending.size < 4) {
            const chapter = selected[next++];
            pending.set(chapter,prepareChapter(chapter));
          }
          await processChapter(c,pending.get(c));
          pending.delete(c);
        }
      } finally {
        await Promise.all(pending.values());
      }
    }
    if (!scanOnly && options.zip) {
      for (const [group,batch] of model.archives) await saveArchive(group,batch);
      for (const c of zipChapters) c.state = model.failedIds.has(c.id) ? 'error' : 'done';
    }
    notice(model.errors ? '任务已结束，部分课件失败；可点击“重试失败项”。' : (scanOnly ? '扫描完成，请在课节下勾选需要的课件，再点击“下载选中课件”。' : model.saved ? '下载完成。课件已保存到浏览器默认下载目录。' : '没有需要下载的课件，已跳过。'),model.errors > 0);
    log(`${scanOnly ? '扫描' : '下载'}结束：已保存 ${model.saved} 份，跳过 ${model.skipped} 节，失败 ${model.errors} 项。`);
  } catch (e) {
    if (options.zip) for (const c of zipChapters) if (c.state !== 'done') { model.failedIds.add(c.id); c.state = 'stopped'; }
    if (e.name !== 'AbortError') model.errors++;
    notice(e.name === 'AbortError' ? '任务已停止。已保存的文件保留；当前未保存的 ZIP 内容已放弃，请重新下载需要的章节。' : e.message,true);
    log(e.name === 'AbortError' ? '用户停止了任务。' : e.message,true);
  } finally {
    clearTimeout(renderTimer); renderTimer = null;
    dirtyChapters.clear();
    model.archives.clear(); model.busy = false;
    $('transfer').textContent = ''; updateProgress(completed,selected.length); render();
    checkpoint();
  }
}

$('start').addEventListener('click',()=>void run());
$('scan').addEventListener('click',()=>void run(true));
$('rescan').addEventListener('click',()=>void run(true,false,true));
$('retry').addEventListener('click',()=>void run(false,true));
$('clear-saved').addEventListener('click',()=>{
  if (model.chapters.some(c=>c.selected && needsMediaRescan(c,$('media').checked))) {
    notice(mediaRescanHint);
    return;
  }
  for (const c of model.chapters.filter(c=>c.selected)) {
    for (const file of chosenFiles(c)) {
      if (file.result !== 'saved') continue;
      delete file.result;
      delete file.error;
      c.state = 'ready';
    }
  }
  render();
  notice('已清除所选课件的保存记录，可以重新下载。');
});
$('stop').addEventListener('click',()=>{model.cancelled=true; abortRequests(); $('stop').disabled=true; for (const id of model.objectURLs.keys()) void chrome.downloads.cancel(id).catch(()=>{});});
$('reload').addEventListener('click',()=>void init());
$('search').addEventListener('input',()=>render(null,false));
for (const id of ['number','zip','split-zip']) $(id).addEventListener('change',()=>render());
$('media').addEventListener('change',()=>{
  render();
  if (model.chapters.some(c=>c.selected && needsMediaRescan(c,$('media').checked))) notice(mediaRescanHint);
});
$('all').addEventListener('change',()=>{for(const c of visibleChapters()) c.selected=$('all').checked; render();});
$('invert').addEventListener('click',()=>{for(const c of visibleChapters()) c.selected=!c.selected; render();});
$('has-files').addEventListener('click',()=>{for(const c of model.chapters) c.selected=visibleFiles(c).length>0; render();});
$('downloads').addEventListener('click',()=>chrome.tabs.create({url:'chrome://downloads/'}));
$('report').addEventListener('click',async()=>{
  try {
    const text = model.records.map(r=>`${r.time} ${r.error?'[失败] ':''}${r.message}`).join('\r\n');
    await saveBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),'超星课件/任务记录.txt');
  } catch(e) { notice(e.message,true); }
});
window.addEventListener('beforeunload',event=>{if(model.busy){event.preventDefault();event.returnValue='';}});
window.addEventListener('pagehide',checkpoint);
void init();
