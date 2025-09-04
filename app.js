const $ = s => document.querySelector(s);
const list = $('#list');
const form = $('#form-add');
const gameIn = $('#game');
const missionIn = $('#mission');
const platformIn = $('#platform');
const statusIn = $('#status');
const priorityIn = $('#priority');

const searchIn = $('#search');
const fStatus = $('#fStatus');
const fPlatform = $('#fPlatform');
const btnClear = $('#btnClear');
const tpl = $('#tpl-item');
const summaryBox = $('#summary');

async function api(path, options) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok && res.status !== 204) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erro HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function buildQuery() {
  const params = new URLSearchParams();
  if (searchIn.value.trim()) params.set('q', searchIn.value.trim());
  if (fStatus.value) params.set('status', fStatus.value);
  if (fPlatform.value.trim()) params.set('platform', fPlatform.value.trim());
  const qs = params.toString();
  return qs ? `/api/missions?${qs}` : '/api/missions';
}

async function load() {
  list.innerHTML = '';
  const items = await api(buildQuery());
  items.forEach(renderItem);
  renderSummary();
}

async function renderSummary() {
  const data = await api('/api/summary');
  const { totals, perPlatform } = data;
  summaryBox.innerHTML = `
    <div><strong>Resumo:</strong>
      <span class="pill">Total: ${totals.total}</span>
      <span class="pill">Na fila: ${totals.backlog}</span>
      <span class="pill">Jogando: ${totals.playing}</span>
      <span class="pill">Concluído: ${totals.done}</span>
    </div>
    <div style="margin-top:6px;">
      ${perPlatform.map(p => `<span class="pill">${p.platform}: ${p.total} (✓ ${p.done})</span>`).join(' ')}
    </div>
  `;
}

function renderItem(m) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.dataset.id = m.id;
  node.querySelector('.txt').textContent = `${m.game} — ${m.mission}`;
  node.querySelector('.platform').textContent = m.platform ? `(${m.platform})` : '';

  const chk = node.querySelector('.chk');
  chk.checked = m.status === 'done';
  if (m.status === 'done') node.classList.add('done');

  const bStatus = node.querySelector('.badge.status');
  bStatus.textContent = m.status === 'backlog' ? 'Na fila' : (m.status === 'playing' ? 'Jogando' : 'Concluído');
  bStatus.setAttribute('data-status', m.status);

  const bPrio = node.querySelector('.badge.priority');
  bPrio.textContent = `P${m.priority}`;

  chk.addEventListener('change', async () => {
    const updated = await api(`/api/missions/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: chk.checked ? 'done' : 'backlog' })
    });
    node.classList.toggle('done', updated.status === 'done');
    bStatus.textContent = updated.status === 'backlog' ? 'Na fila' : (updated.status === 'playing' ? 'Jogando' : 'Concluído');
    bStatus.setAttribute('data-status', updated.status);
    renderSummary();
  });

  node.querySelector('.del').addEventListener('click', async () => {
    await api(`/api/missions/${m.id}`, { method: 'DELETE' });
    node.remove();
    renderSummary();
  });

  node.querySelector('.edit').addEventListener('click', async () => {
    const game = prompt('Jogo:', m.game);
    if (game === null) return;
    const mission = prompt('Missão/Objetivo:', m.mission);
    if (mission === null) return;
    const platform = prompt('Plataforma (opcional):', m.platform || '');
    const status = prompt("Status: backlog / playing / done", m.status);
    const priority = Number(prompt("Prioridade (1-5):", m.priority ?? 3)) || 3;

    const updated = await api(`/api/missions/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ game, mission, platform, status, priority })
    });

    m = updated; // atualiza cache local
    node.querySelector('.txt').textContent = `${updated.game} — ${updated.mission}`;
    node.querySelector('.platform').textContent = updated.platform ? `(${updated.platform})` : '';
    node.classList.toggle('done', updated.status === 'done');
    bStatus.textContent = updated.status === 'backlog' ? 'Na fila' : (updated.status === 'playing' ? 'Jogando' : 'Concluído');
    bStatus.setAttribute('data-status', updated.status);
    bPrio.textContent = `P${updated.priority}`;
    renderSummary();
  });

  list.appendChild(node);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    game: gameIn.value.trim(),
    mission: missionIn.value.trim(),
    platform: platformIn.value.trim(),
    status: statusIn.value,
    priority: Number(priorityIn.value)
  };
  if (!payload.game || !payload.mission) return;

  const created = await api('/api/missions', {
    method: 'POST', body: JSON.stringify(payload)
  });
  renderItem(created);
  form.reset();
  statusIn.value = 'backlog';
  priorityIn.value = '3';
  gameIn.focus();
  renderSummary();
});

// filtros
[searchIn, fStatus, fPlatform].forEach(el => el.addEventListener('input', load));
btnClear.addEventListener('click', () => {
  searchIn.value = ''; fStatus.value = ''; fPlatform.value = ''; load();
});

// carga inicial
load().catch(err => alert(err.message));
