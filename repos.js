'use strict';
(() => {
  const OWNER = 'kdw0724';
  const PROTECTED = ['webview-template', 'my-secrets', 'repo-manager'];
  const API = 'https://api.github.com';
  const q = id => document.getElementById(id);
  const sel = new Set();
  let repos = [];

  const token = () => { try { return localStorage.getItem('kdw_global_pat') || JSON.parse(localStorage.getItem(NS + 'settings') || '{}').token || ''; } catch { return ''; } };
  const hdr = () => ({ Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}` });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const locked = r => PROTECTED.includes(r.name);

  async function load() {
    q('rmStatus').textContent = '불러오는 중...';
    if (!token()) { q('rmStatus').textContent = '⚙️ 설정에서 Personal Access Token을 입력하세요'; repos = []; render(); return; }
    try {
      const all = [];
      for (let p = 1; ; p++) {
        const res = await fetch(`${API}/user/repos?per_page=100&sort=created&direction=desc&affiliation=owner&page=${p}`, { headers: hdr(), cache: 'no-store' });
        if (!res.ok) throw new Error(`GitHub ${res.status}`);
        const part = await res.json();
        all.push(...part);
        if (part.length < 100) break;
      }
      repos = all.filter(r => r.owner.login === OWNER);
      repos.sort((a, b) => (locked(b) - locked(a)) || (new Date(b.created_at) - new Date(a.created_at)));
      sel.clear();
    } catch (e) { q('rmStatus').textContent = `목록을 불러오지 못했습니다: ${e.message}`; return; }
    render();
  }

  function visible() {
    const k = q('rmSearch').value.trim().toLowerCase();
    return repos.filter(r => !k || r.name.toLowerCase().includes(k));
  }

  function render() {
    const list = visible();
    q('rmStatus').textContent = `전체 ${repos.length}개 · 표시 ${list.length}개 · 선택 ${sel.size}개`;
    q('rmList').innerHTML = list.map(r => {
      const lk = locked(r);
      const pages = r.has_pages ? `<a href="https://${OWNER}.github.io/${encodeURIComponent(r.name)}/" target="_blank" rel="noopener noreferrer">Pages ↗</a>` : '';
      return `<label class="rm-item${lk ? ' locked' : ''}">
        <input type="checkbox" data-n="${esc(r.name)}" ${lk ? 'disabled' : ''} ${sel.has(r.name) ? 'checked' : ''}>
        <div>
          <div class="rm-name">${esc(r.name)}</div>
          <div class="rm-meta">
            ${lk ? '<span class="rm-badge lock">🔒 보호됨</span>' : ''}
            <span class="rm-badge">${r.private ? '비공개' : '공개'}</span>
            <span>${esc((r.created_at || '').slice(0, 10))}</span>
            ${pages}
          </div>
          ${r.description ? `<div class="rm-desc">${esc(r.description)}</div>` : ''}
        </div></label>`;
    }).join('') || '<p class="rm-status">표시할 저장소가 없습니다</p>';
    const n = sel.size;
    q('rmDelete').textContent = `선택한 ${n}개 영구 삭제`;
    q('rmDelete').disabled = n === 0;
  }

  q('rmList').addEventListener('change', e => {
    const n = e.target.dataset && e.target.dataset.n;
    if (!n) return;
    e.target.checked ? sel.add(n) : sel.delete(n);
    render();
  });
  q('rmSearch').addEventListener('input', render);
  q('rmAll').addEventListener('click', () => { visible().filter(r => !locked(r)).forEach(r => sel.add(r.name)); render(); });
  q('rmNone').addEventListener('click', () => { sel.clear(); render(); });
  q('rmReload').addEventListener('click', load);

  q('rmDelete').addEventListener('click', async () => {
    const names = [...sel].filter(n => !PROTECTED.includes(n));
    if (!names.length) return;
    if (!confirm(`다음 ${names.length}개 저장소를 영구 삭제합니다. 되돌릴 수 없습니다.\n\n${names.join('\n')}\n\n계속할까요?`)) return;
    q('rmDelete').disabled = true;
    let ok = 0; const fail = [];
    for (const n of names) {
      q('rmStatus').textContent = `삭제 중 ${ok + fail.length + 1}/${names.length}: ${n}`;
      try {
        const res = await fetch(`${API}/repos/${OWNER}/${encodeURIComponent(n)}`, { method: 'DELETE', headers: hdr() });
        if (res.status === 204) ok++; else fail.push(`${n}(${res.status})`);
      } catch { fail.push(`${n}(네트워크)`); }
    }
    toast(fail.length ? `${ok}개 삭제, 실패: ${fail.join(', ')}` : `${ok}개 삭제 완료`);
    if (fail.length) alert(`실패 항목: ${fail.join(', ')}\n(403/404는 PAT에 delete_repo 권한이 없을 때 발생합니다)`);
    await load();
  });

  window.addEventListener('storage', load);
  load();
})();
