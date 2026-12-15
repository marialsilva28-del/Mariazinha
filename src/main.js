import './style.css';
import { supabase } from './supabaseClient.js';

const totalFilhotesEl = document.getElementById('total-filhotes');
const totalNinhosEl = document.getElementById('total-ninhos');
const totalRegistrosEl = document.getElementById('total-registros');
const speciesBreakdownEl = document.getElementById('species-breakdown');
const recordsContainerEl = document.getElementById('records-container');
const filtroEspecieEl = document.getElementById('filtro-especie');
const formEl = document.getElementById('nascimento-form');
const submitBtnEl = document.getElementById('submit-btn');
const feedbackEl = document.getElementById('form-feedback');
const dataInputEl = document.getElementById('data_nascimento');

let registros = [];

function formatNumber(value) {
  return new Intl.NumberFormat('pt-BR').format(value);
}

function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  if (!year || !month || !day) return dateString;
  return `${day}/${month}/${year}`;
}

function setTodayDefault() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  dataInputEl.value = `${yyyy}-${mm}-${dd}`;
}

function setFeedback(message, type = '') {
  feedbackEl.textContent = message;
  feedbackEl.className = 'feedback';
  if (type === 'success') feedbackEl.classList.add('feedback--success');
  if (type === 'error') feedbackEl.classList.add('feedback--error');
}

function renderSummary(items) {
  const totalFilhotes = items.reduce(
    (sum, item) => sum + Number(item.quantidade_filhotes || 0),
    0
  );
  const totalNinhos = items.reduce(
    (sum, item) => sum + Number(item.ninhos_monitorados || 0),
    0
  );

  totalFilhotesEl.textContent = formatNumber(totalFilhotes);
  totalNinhosEl.textContent = formatNumber(totalNinhos);
  totalRegistrosEl.textContent = formatNumber(items.length);

  const bySpecies = new Map();
  for (const item of items) {
    const current = bySpecies.get(item.especie) || 0;
    bySpecies.set(item.especie, current + Number(item.quantidade_filhotes || 0));
  }

  speciesBreakdownEl.replaceChildren();

  if (bySpecies.size === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Ainda não há dados por espécie.';
    speciesBreakdownEl.appendChild(empty);
    return;
  }

  const sorted = [...bySpecies.entries()].sort((a, b) => b[1] - a[1]);

  for (const [especie, count] of sorted) {
    const row = document.createElement('div');
    row.className = 'species-row';

    const meta = document.createElement('div');
    meta.className = 'species-meta';

    const nameEl = document.createElement('span');
    nameEl.className = 'species-name';
    nameEl.textContent = especie;

    const countEl = document.createElement('span');
    countEl.className = 'species-count';
    const pct = totalFilhotes > 0 ? Math.round((count / totalFilhotes) * 100) : 0;
    countEl.textContent = `${formatNumber(count)} filhotes (${pct}%)`;

    meta.append(nameEl, countEl);

    const track = document.createElement('div');
    track.className = 'progress-track';

    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    fill.style.width = `${totalFilhotes > 0 ? (count / totalFilhotes) * 100 : 0}%`;

    track.appendChild(fill);
    row.append(meta, track);
    speciesBreakdownEl.appendChild(row);
  }
}

function updateFilterOptions(items) {
  const selected = filtroEspecieEl.value || 'todas';
  const speciesSet = new Set(items.map((item) => item.especie));

  filtroEspecieEl.replaceChildren();

  const allOpt = document.createElement('option');
  allOpt.value = 'todas';
  allOpt.textContent = 'Todas as espécies';
  filtroEspecieEl.appendChild(allOpt);

  for (const especie of [...speciesSet].sort()) {
    const opt = document.createElement('option');
    opt.value = especie;
    opt.textContent = especie;
    filtroEspecieEl.appendChild(opt);
  }

  filtroEspecieEl.value = speciesSet.has(selected) ? selected : 'todas';
}

function renderRecords() {
  const selectedSpecies = filtroEspecieEl.value;
  const visible =
    selectedSpecies === 'todas'
      ? registros
      : registros.filter((item) => item.especie === selectedSpecies);

  recordsContainerEl.replaceChildren();

  if (visible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Nenhum registro encontrado para este filtro.';
    recordsContainerEl.appendChild(empty);
    return;
  }

  for (const item of visible) {
    const card = document.createElement('article');
    card.className = 'record-card';

    const top = document.createElement('div');
    top.className = 'record-top';

    const speciesEl = document.createElement('span');
    speciesEl.className = 'record-species';
    speciesEl.textContent = item.especie;

    const pillEl = document.createElement('span');
    pillEl.className = 'record-pill';
    pillEl.textContent = `${formatNumber(item.quantidade_filhotes)} filhotes`;

    top.append(speciesEl, pillEl);

    const details = document.createElement('div');
    details.className = 'record-details';

    const baseEl = document.createElement('span');
    baseEl.textContent = `Base: ${item.base_tamar}`;

    const ninhosEl = document.createElement('span');
    const ninhosLabel = item.ninhos_monitorados === 1 ? 'ninho' : 'ninhos';
    ninhosEl.textContent = `${item.ninhos_monitorados} ${ninhosLabel}`;

    const dateEl = document.createElement('span');
    dateEl.textContent = `Data: ${formatDate(item.data_nascimento)}`;

    details.append(baseEl, ninhosEl, dateEl);
    card.append(top, details);

    if (item.observacoes) {
      const notesEl = document.createElement('p');
      notesEl.className = 'record-notes';
      notesEl.textContent = item.observacoes;
      card.appendChild(notesEl);
    }

    recordsContainerEl.appendChild(card);
  }
}

async function loadNascimentos() {
  const { data, error } = await supabase
    .from('nascimentos_tartarugas')
    .select(
      'id, especie, base_tamar, quantidade_filhotes, ninhos_monitorados, data_nascimento, observacoes, created_at'
    )
    .order('data_nascimento', { ascending: false })
    .order('id', { ascending: false });

  if (error) {
    recordsContainerEl.replaceChildren();
    const errMsg = document.createElement('p');
    errMsg.className = 'feedback feedback--error';
    errMsg.textContent = `Erro ao carregar registros: ${error.message}`;
    recordsContainerEl.appendChild(errMsg);
    return;
  }

  registros = data || [];
  renderSummary(registros);
  updateFilterOptions(registros);
  renderRecords();
}

formEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFeedback('');

  const formData = new FormData(formEl);
  const payload = {
    especie: String(formData.get('especie') || '').trim(),
    base_tamar: String(formData.get('base_tamar') || '').trim(),
    quantidade_filhotes: Number(formData.get('quantidade_filhotes')),
    ninhos_monitorados: Number(formData.get('ninhos_monitorados')),
    data_nascimento: String(formData.get('data_nascimento') || ''),
    observacoes: String(formData.get('observacoes') || '').trim() || null,
  };

  if (
    !payload.especie ||
    !payload.base_tamar ||
    !payload.data_nascimento ||
    !Number.isInteger(payload.quantidade_filhotes) ||
    payload.quantidade_filhotes <= 0 ||
    !Number.isInteger(payload.ninhos_monitorados) ||
    payload.ninhos_monitorados <= 0
  ) {
    setFeedback('Preencha os campos obrigatórios com valores válidos.', 'error');
    return;
  }

  submitBtnEl.disabled = true;
  submitBtnEl.textContent = 'Salvando...';

  const { error } = await supabase
    .from('nascimentos_tartarugas')
    .insert([payload]);

  submitBtnEl.disabled = false;
  submitBtnEl.textContent = 'Salvar nascimento';

  if (error) {
    setFeedback(`Não foi possível salvar: ${error.message}`, 'error');
    return;
  }

  formEl.reset();
  document.getElementById('ninhos_monitorados').value = '1';
  setTodayDefault();
  setFeedback('Nascimento registrado com sucesso!', 'success');
  await loadNascimentos();
});

filtroEspecieEl.addEventListener('change', renderRecords);

setTodayDefault();
loadNascimentos();
