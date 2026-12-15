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
const dietEspecieEl = document.getElementById('diet-especie');
const dietFaseEl = document.getElementById('diet-fase');
const dietDiasEl = document.getElementById('diet-dias');
const dietQuantidadeEl = document.getElementById('diet-quantidade');
const dietMinusEl = document.getElementById('diet-minus');
const dietPlusEl = document.getElementById('diet-plus');
const dietSyncBtnEl = document.getElementById('diet-sync-btn');
const dietResultEl = document.getElementById('diet-result');
const dietSpeciesCardsEl = document.getElementById('diet-species-cards');
const nestTotalCountEl = document.getElementById('nest-total-count');
const nestAvgHatchlingsEl = document.getElementById('nest-avg-hatchlings');

const DIET_PROFILES = {
  'Tartaruga-cabeçuda (Caretta caretta)': {
    habito: 'Carnívora / Onívora',
    grams: { filhote: 4, juvenil: 350, adulto: 1800 },
    frequencia: {
      filhote: '2 a 3x ao dia',
      juvenil: '1 a 2x ao dia',
      adulto: '1x ao dia',
    },
    alimentos:
      'Caranguejos, moluscos, ouriços-do-mar, pequenos crustáceos e águas-vivas.',
  },
  'Tartaruga-de-pente (Eretmochelys imbricata)': {
    habito: 'Espongívora',
    grams: { filhote: 3.5, juvenil: 280, adulto: 1200 },
    frequencia: {
      filhote: '2 a 3x ao dia',
      juvenil: '1 a 2x ao dia',
      adulto: '1x ao dia',
    },
    alimentos:
      'Esponjas marinhas de recifes de coral, anêmonas, corais moles e algas.',
  },
  'Tartaruga-oliva (Lepidochelys olivacea)': {
    habito: 'Onívora',
    grams: { filhote: 3.5, juvenil: 250, adulto: 1000 },
    frequencia: {
      filhote: '2 a 3x ao dia',
      juvenil: '1 a 2x ao dia',
      adulto: '1x ao dia',
    },
    alimentos:
      'Camarões, caranguejos, pequenos peixes, moluscos e algas marinhas.',
  },
  'Tartaruga-verde (Chelonia mydas)': {
    habito: 'Herbívora (adulta) / Onívora (filhote)',
    grams: { filhote: 4, juvenil: 400, adulto: 2200 },
    frequencia: {
      filhote: '2 a 3x ao dia',
      juvenil: '1 a 2x ao dia',
      adulto: '1x ao dia',
    },
    alimentos:
      'Filhotes consomem pequenos invertebrados e algas; juvenis e adultos alimentam-se de algas e gramas marinhas.',
  },
  'Tartaruga-de-couro (Dermochelys coriacea)': {
    habito: 'Gelatinívora',
    grams: { filhote: 5, juvenil: 600, adulto: 4000 },
    frequencia: {
      filhote: '2 a 3x ao dia',
      juvenil: '1 a 2x ao dia',
      adulto: '1x ao dia',
    },
    alimentos:
      'Águas-vivas, salpas e outros organismos gelatinosos oceânicos.',
  },
};

let registros = [];
let contagemPorEspecie = new Map();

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

function formatGrams(grams) {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${new Intl.NumberFormat('pt-BR', {
      maximumFractionDigits: 2,
    }).format(kg)} kg`;
  }
  return `${new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  }).format(grams)} g`;
}

function createMetricBox(label, value) {
  const box = document.createElement('div');
  box.className = 'diet-metric';
  const labelEl = document.createElement('span');
  labelEl.textContent = label;
  const valueEl = document.createElement('strong');
  valueEl.textContent = value;
  box.append(labelEl, valueEl);
  return box;
}

function renderDietCalculator() {
  const especie = dietEspecieEl.value;
  const fase = dietFaseEl.value;
  const dias = Math.max(1, parseInt(dietDiasEl.value, 10) || 1);
  const quantidade = Math.max(1, parseInt(dietQuantidadeEl.value, 10) || 1);
  const profile = DIET_PROFILES[especie];

  if (!profile) return;

  const porcaoUnitaria = profile.grams[fase] ?? profile.grams.filhote;
  const totalDiario = porcaoUnitaria * quantidade;
  const totalPeriodo = totalDiario * dias;
  const dbCount = contagemPorEspecie.get(especie) || 0;

  dietResultEl.replaceChildren();

  const top = document.createElement('div');
  top.className = 'diet-result-top';

  const titleEl = document.createElement('strong');
  titleEl.textContent = `${especie} (${formatNumber(dbCount)} no banco)`;

  const habitBadge = document.createElement('span');
  habitBadge.className = 'diet-habit-badge';
  habitBadge.textContent = profile.habito;

  top.append(titleEl, habitBadge);

  const metricsGrid = document.createElement('div');
  metricsGrid.className = 'diet-total-box';
  metricsGrid.append(
    createMetricBox('Porção por tartaruga/dia', formatGrams(porcaoUnitaria)),
    createMetricBox(
      `Total diário (${formatNumber(quantidade)})`,
      formatGrams(totalDiario)
    ),
    createMetricBox(
      `Total em ${formatNumber(dias)} ${dias === 1 ? 'dia' : 'dias'}`,
      formatGrams(totalPeriodo)
    ),
    createMetricBox('Frequência ideal', profile.frequencia[fase])
  );

  const foodsEl = document.createElement('p');
  foodsEl.className = 'diet-foods';
  const foodsLabel = document.createElement('strong');
  foodsLabel.textContent = 'Alimentos ideais: ';
  foodsEl.append(foodsLabel, profile.alimentos);

  const noteEl = document.createElement('p');
  noteEl.className = 'diet-note';
  noteEl.textContent =
    'Referência educativa para manejo e reabilitação. Na natureza, após a soltura, os filhotes buscam alimento espontaneamente no oceano.';

  dietResultEl.append(top, metricsGrid, foodsEl, noteEl);
}

function renderDietSpeciesCards() {
  dietSpeciesCardsEl.replaceChildren();

  for (const [especie, profile] of Object.entries(DIET_PROFILES)) {
    const count = contagemPorEspecie.get(especie) || 0;
    const dailyTotal = count * profile.grams.filhote;

    const card = document.createElement('div');
    card.className = 'diet-mini-card';

    const nameEl = document.createElement('strong');
    nameEl.textContent = especie;

    const metaEl = document.createElement('span');
    metaEl.className = 'diet-mini-meta';
    metaEl.textContent =
      count > 0
        ? `${formatNumber(count)} filhotes • ${formatGrams(dailyTotal)}/dia (ref.)`
        : `0 no banco • ${formatGrams(profile.grams.filhote)}/filhote/dia`;

    const descEl = document.createElement('p');
    descEl.className = 'diet-mini-desc';
    descEl.textContent = `${profile.habito}: ${profile.alimentos}`;

    card.append(nameEl, metaEl, descEl);
    dietSpeciesCardsEl.appendChild(card);
  }
}

function syncDietCountFromDb() {
  const dbCount = contagemPorEspecie.get(dietEspecieEl.value) || 0;
  dietQuantidadeEl.value = String(dbCount > 0 ? dbCount : 1);
  renderDietCalculator();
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

  nestTotalCountEl.textContent = formatNumber(totalNinhos);
  const mediaPorNinho = totalNinhos > 0 ? Math.round(totalFilhotes / totalNinhos) : 0;
  nestAvgHatchlingsEl.textContent = `${formatNumber(mediaPorNinho)} filhotes`;

  const bySpecies = new Map();
  for (const item of items) {
    const current = bySpecies.get(item.especie) || 0;
    bySpecies.set(item.especie, current + Number(item.quantidade_filhotes || 0));
  }
  contagemPorEspecie = bySpecies;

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
  renderDietSpeciesCards();
  syncDietCountFromDb();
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
dietEspecieEl.addEventListener('change', syncDietCountFromDb);
dietFaseEl.addEventListener('change', renderDietCalculator);
dietDiasEl.addEventListener('input', renderDietCalculator);
dietQuantidadeEl.addEventListener('input', renderDietCalculator);
dietSyncBtnEl.addEventListener('click', syncDietCountFromDb);

dietMinusEl.addEventListener('click', () => {
  const current = parseInt(dietQuantidadeEl.value, 10) || 1;
  dietQuantidadeEl.value = String(Math.max(1, current - 1));
  renderDietCalculator();
});

dietPlusEl.addEventListener('click', () => {
  const current = parseInt(dietQuantidadeEl.value, 10) || 1;
  dietQuantidadeEl.value = String(current + 1);
  renderDietCalculator();
});

renderDietCalculator();
renderDietSpeciesCards();
setTodayDefault();
loadNascimentos();
