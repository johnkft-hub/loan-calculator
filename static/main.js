/* ── state ── */
let RATES = null;
let currentLoanType = 'mortgage';
let schdTab = 'ep';
let epRows = [], eiRows = [];

/* ── bootstrap ── */
document.addEventListener('DOMContentLoaded', async () => {
  await fetchRates();
  initMainTabs();
  initLoanTypeTabs();
  renderQuickRates();
  calculate();
});

async function fetchRates() {
  const res = await fetch('/api/rates');
  RATES = await res.json();
  renderMacroGrid();
  renderTrendList();
  renderBankCards();
  renderCompareTable();
}

/* ── main tab switch ── */
function initMainTabs() {
  document.querySelectorAll('.main-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.main-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.target).classList.add('active');
    });
  });
}

/* ── loan type sub-tabs ── */
function initLoanTypeTabs() {
  document.querySelectorAll('.loan-type-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.loan-type-tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      currentLoanType = btn.dataset.type;
      renderBankCards();
    });
  });
}

/* ── RENDER: macro grid ── */
function renderMacroGrid() {
  const m = RATES.macro;
  const cards = [
    { key: 'base',  cls: 'base',  d: m.base_rate },
    { key: 'cofix', cls: 'cofix', d: m.cofix },
    { key: 'bond5', cls: 'bond5', d: m.bond5 },
    { key: 'bank5', cls: 'bank5', d: m.bank5 },
  ];
  document.getElementById('macroGrid').innerHTML = cards.map(({ cls, d }) => `
    <div class="macro-card ${cls}">
      <div class="mc-label">${d.label}</div>
      <div class="mc-val">${d.value.toFixed(2)}<span>%</span></div>
      <div class="mc-sub">${d.sub}</div>
      <div class="mc-trend ${d.trend}">${d.trend_text}</div>
    </div>`).join('');
}

/* ── RENDER: trend list ── */
function renderTrendList() {
  const colorMap = { red: 'var(--red)', yellow: 'var(--yellow)', cyan: 'var(--accent2)', green: 'var(--green)' };
  document.getElementById('trendList').innerHTML = RATES.trends.map(t => `
    <div class="trend-item">
      <div class="trend-dot" style="background:${colorMap[t.color] || 'var(--muted)'}"></div>
      <span>${t.text}</span>
    </div>`).join('');
}

/* ── RENDER: bank cards ── */
function renderBankCards() {
  if (!RATES) return;
  const data = RATES.banks[currentLoanType];
  const arrowMap = { up: '▲', dn: '▼', flat: '▶' };
  document.getElementById('bankRateGrid').innerHTML = data.map(d => `
    <div class="bank-card">
      <div class="bc-logo" style="background:${d.color}">${d.bank.slice(0, 2)}</div>
      <div class="bc-name">${d.bank}은행</div>
      <div class="bc-avg">${d.avg.toFixed(2)}<span>%</span></div>
      <div class="bc-range">${d.min}% ~ ${d.max}%</div>
      <div class="bc-trend ${d.trend}">${arrowMap[d.trend]} 전월比 ${d.delta}%p</div>
    </div>`).join('');
}

/* ── RENDER: compare table ── */
function renderCompareTable() {
  if (!RATES) return;
  const { mortgage: m, jeonse: j, credit: c } = RATES.banks;
  const avgs = { m: m.map(r => r.avg), j: j.map(r => r.avg), c: c.map(r => r.avg) };
  const minM = Math.min(...avgs.m), maxM = Math.max(...avgs.m);
  const minJ = Math.min(...avgs.j), maxJ = Math.max(...avgs.j);
  const minC = Math.min(...avgs.c), maxC = Math.max(...avgs.c);

  const cls = (v, mn, mx) => v === mn ? 'cell-low' : v === mx ? 'cell-high' : 'cell-mid';
  const banks = ['KB국민', '신한', '하나', '우리', 'NH농협'];

  document.getElementById('compareBody').innerHTML = banks.map((bank, i) => `
    <tr>
      <td>${bank}은행</td>
      <td class="${cls(m[i].avg, minM, maxM)}">${m[i].avg.toFixed(2)}%</td>
      <td style="color:var(--muted)">${m[i].min}% ~ ${m[i].max}%</td>
      <td class="${cls(j[i].avg, minJ, maxJ)}">${j[i].avg.toFixed(2)}%</td>
      <td style="color:var(--muted)">${j[i].min}% ~ ${j[i].max}%</td>
      <td class="${cls(c[i].avg, minC, maxC)}">${c[i].avg.toFixed(2)}%</td>
      <td style="color:var(--muted)">${c[i].min}% ~ ${c[i].max}%</td>
    </tr>`).join('');
}

/* ── RENDER: quick rate buttons ── */
function renderQuickRates() {
  if (!RATES) {
    fetch('/api/rates').then(r => r.json()).then(data => {
      RATES = data;
      _doRenderQuickRates();
    });
  } else {
    _doRenderQuickRates();
  }
}

function _doRenderQuickRates() {
  document.getElementById('quickRates').innerHTML = RATES.banks.mortgage.map(d => `
    <button class="qr-btn" onclick="applyRate(${d.avg})" title="${d.bank}은행 주담대 평균">
      ${d.bank} ${d.avg.toFixed(2)}%
    </button>`).join('');
}

function applyRate(r) {
  document.getElementById('rateNum').value = r.toFixed(2);
  document.getElementById('rateRange').value = r.toFixed(2);
  syncRate('num');
}

/* ── INPUT SYNC ── */
function fmtAmount(el) {
  const raw = el.value.replace(/[^0-9]/g, '');
  el.value = raw ? parseInt(raw, 10).toLocaleString('ko-KR') : '';
  calculate();
}

function syncRate(src) {
  const n = document.getElementById('rateNum');
  const r = document.getElementById('rateRange');
  if (src === 'num') r.value = n.value;
  else n.value = parseFloat(r.value).toFixed(2);
  document.getElementById('rateDisplay').textContent = parseFloat(n.value).toFixed(2) + '%';
  calculate();
}

function syncMonth(src) {
  const n = document.getElementById('monthNum');
  const r = document.getElementById('monthRange');
  if (src === 'num') r.value = n.value;
  else n.value = r.value;
  const m = parseInt(n.value, 10) || 0;
  document.getElementById('monthDisplay').textContent = `${m}개월 (${(m / 12).toFixed(1)}년)`;
  calculate();
}

/* ── CALCULATE ── */
function calculate() {
  const raw = document.getElementById('amount').value.replace(/,/g, '');
  const principal = parseFloat(raw) || 0;
  const annualRate = parseFloat(document.getElementById('rateNum').value) || 0;
  const months = parseInt(document.getElementById('monthNum').value, 10) || 0;
  const mr = annualRate / 100 / 12;

  if (!principal || !months) {
    document.getElementById('resultArea').innerHTML =
      `<div class="empty"><div class="icon">📋</div><p>대출 금액을 입력하면<br>상환 계획이 계산됩니다</p></div>`;
    document.getElementById('tableArea').style.display = 'none';
    return;
  }

  /* 원금균등 */
  epRows = [];
  let rem = principal;
  const pp = principal / months;
  for (let i = 1; i <= months; i++) {
    const interest = rem * mr;
    rem -= pp;
    epRows.push({ month: i, payment: pp + interest, principal: pp, interest, remaining: Math.max(0, rem) });
  }

  /* 원리금균등 */
  eiRows = [];
  if (mr > 0) {
    const pmt = (principal * mr * Math.pow(1 + mr, months)) / (Math.pow(1 + mr, months) - 1);
    let rem2 = principal;
    for (let i = 1; i <= months; i++) {
      const interest = rem2 * mr;
      const p = pmt - interest;
      rem2 -= p;
      eiRows.push({ month: i, payment: pmt, principal: p, interest, remaining: Math.max(0, rem2) });
    }
  }

  const epTI = epRows.reduce((s, r) => s + r.interest, 0);
  const eiTI = eiRows.reduce((s, r) => s + r.interest, 0);
  const saving = eiTI - epTI;
  const f = n => Math.round(n).toLocaleString('ko-KR');

  document.getElementById('resultArea').innerHTML = `
    ${saving > 0 ? `<div class="saving-bar">💡 원금균등 선택 시 이자 <strong>&nbsp;${f(saving)}원&nbsp;</strong> 절약 가능</div>` : ''}
    <div class="result-pair">
      <div class="result-card ep">
        <h3>원금균등상환</h3>
        <div class="rrow"><span class="rl">첫 달 납입금</span><span class="rv ep">${f(epRows[0].payment)}원</span></div>
        <div class="rrow"><span class="rl">마지막 달 납입금</span><span class="rv">${f(epRows[epRows.length - 1].payment)}원</span></div>
        <div class="rrow"><span class="rl">총 이자</span><span class="rv red">${f(epTI)}원</span></div>
        <div class="rrow"><span class="rl">총 상환액</span><span class="rv">${f(principal + epTI)}원</span></div>
      </div>
      <div class="result-card ei">
        <h3>원리금균등상환</h3>
        <div class="rrow"><span class="rl">월 납입금</span><span class="rv ei">${eiRows.length ? f(eiRows[0].payment) + '원' : '—'}</span></div>
        <div class="rrow"><span class="rl">납입금 형태</span><span class="rv">매달 고정</span></div>
        <div class="rrow"><span class="rl">총 이자</span><span class="rv red">${f(eiTI)}원</span></div>
        <div class="rrow"><span class="rl">총 상환액</span><span class="rv">${f(principal + eiTI)}원</span></div>
      </div>
    </div>`;

  document.getElementById('tableArea').style.display = 'block';
  renderSchdTable();
}

/* ── SCHEDULE TABLE ── */
function renderSchdTable() {
  const rows = schdTab === 'ep' ? epRows : eiRows;
  const f = n => Math.round(n).toLocaleString('ko-KR');
  const c = schdTab === 'ep' ? 'var(--ep)' : 'var(--ei)';
  document.getElementById('tblBody').innerHTML = rows.map(r => `
    <tr>
      <td>${r.month}</td>
      <td style="color:${c}">${f(r.payment)}</td>
      <td>${f(r.principal)}</td>
      <td style="color:var(--red)">${f(r.interest)}</td>
      <td style="color:var(--muted)">${f(r.remaining)}</td>
    </tr>`).join('');
}

function switchSchdTab(tab) {
  schdTab = tab;
  document.getElementById('tbEP').className = 'schd-tab' + (tab === 'ep' ? ' act-ep' : '');
  document.getElementById('tbEI').className = 'schd-tab' + (tab === 'ei' ? ' act-ei' : '');
  renderSchdTable();
}
