// This file is manual-channel only. It checks source versions, not release availability.
const version = chrome.runtime.getManifest().version;
const status = document.getElementById('update-status');
const button = document.getElementById('check-update');
const link = document.getElementById('update-link');
const cacheKey = 'courseware:update-check';
const manifestURL = 'https://raw.githubusercontent.com/makelifeasier/chaoxing-pdfdownloader-courseware/main/extension/manifest.json';
document.getElementById('extension-version').textContent = 'v'+version;

function validVersion(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split('.');
  return parts.length <= 4 && parts.every(p => /^(0|[1-9][0-9]{0,4})$/.test(p) && Number(p) <= 65535)
    && parts.some(p => Number(p) > 0);
}

function isNewer(remote) {
  const installed = version.split('.').map(Number);
  const candidate = remote.split('.').map(Number);
  for (let i = 0; i < 4; i++) {
    const diff = (candidate[i] ?? 0) - (installed[i] ?? 0);
    if (diff) return diff > 0;
  }
  return false;
}

async function checkUpdate(manual = false) {
  if (button.disabled) return;
  button.disabled = true;
  link.hidden = true;
  status.textContent = manual ? '正在核对 GitHub 主分支…' : '';
  try {
    let cached;
    try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch { /* optional */ }
    let latest = cached?.version;
    const age = Date.now() - cached?.checkedAt;
    if (manual || !validVersion(latest) || !Number.isSafeInteger(cached?.checkedAt) || age < 0 || age >= 86400000) {
      const response = await fetch(manifestURL,{
        credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
        redirect:'error', signal:AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error('无法读取版本');
      latest = (await response.json()).version;
      if (!validVersion(latest)) throw new Error('版本格式无效');
      try { localStorage.setItem(cacheKey,JSON.stringify({version:latest,checkedAt:Date.now()})); } catch { /* optional */ }
    }
    const newer = isNewer(latest);
    link.hidden = !newer;
    status.textContent = newer ? 'GitHub 主分支版本更高：v'+latest+'。这不代表 Windows 安装器或商店已发布该版。'
      : manual ? '当前版本不低于 GitHub 主分支 v'+latest+'。' : '';
  } catch {
    // Do not revive an earlier positive result on the next open after a failed forced check.
    try { localStorage.removeItem(cacheKey); } catch { /* optional */ }
    status.textContent = manual ? '无法确认 GitHub 主分支版本，请稍后重试。' : '';
  } finally {
    button.disabled = false;
  }
}

button.addEventListener('click',()=>void checkUpdate(true));
void checkUpdate();
