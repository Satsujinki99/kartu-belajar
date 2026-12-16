(function () {
'use strict';
const D = window.DATA;
const NAMES = { pancasila: 'Pancasila', indo: 'B. Indonesia', eng: 'B. Inggris' };
const STATUS = { hijau: 'Valid', kuning: 'Meragukan', merah: 'Kunci salah' };
const $ = (s, r = document) => r.querySelector(s);
const state = { sub: 'pancasila', idx: 0, list: [], f: { pancasila: '', indo: '', eng: '' }, show: 'all' };
let ans = { pancasila: {}, indo: {}, eng: {} };

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage diblokir */ } }
};
for (const s in ans) ans[s] = store.get('ans:' + s);

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (v === false || v == null) continue;
    if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null) el.append(c);
  return el;
}
const qid = q => state.sub === 'pancasila' ? q.no : q.id;
const key = q => state.sub === 'pancasila' ? q.skor : q.kunci;
const correct = (q, a) => a === key(q);
function result(q) { const a = ans[state.sub][qid(q)]; return a === undefined ? '' : (correct(q, a) ? 'ok' : 'bad'); }

function options(q) {
  if (state.sub === 'pancasila') return Object.keys(q.opsi).map(k => ({ k, t: q.opsi[k], letter: k }));
  return q.opsi.map((t, i) => ({ k: String(i), t, letter: 'ABCD'[i] }));
}
function chosen(q) {
  const a = ans[state.sub][qid(q)];
  return a === undefined ? undefined : String(a);
}

function buildList() {
  let src = D[state.sub].slice();
  const f = state.f[state.sub];
  if (state.sub === 'pancasila' && f) src = src.filter(q => q.status === f);
  if (state.sub === 'indo' && f) src = src.filter(q => q.kat === f);
  if (state.sub === 'eng' && f) src = src.filter(q => q.passage === f);
  if (state.show === 'todo') src = src.filter(q => result(q) === '');
  if (state.show === 'wrong') src = src.filter(q => result(q) === 'bad');
  state.list = src;
  if (state.idx >= src.length) state.idx = 0;
}

function renderFilters() {
  const box = $('#filters'); box.replaceChildren();
  const sub = state.sub;
  if (sub === 'pancasila') {
    const opts = [['', 'Semua'], ['hijau', 'Valid'], ['kuning', 'Meragukan'], ['merah', 'Salah']];
    box.append(h('div', { class: 'field' }, h('span', { text: 'Status kunci' }),
      h('div', { class: 'seg' }, opts.map(([v, l]) => h('button', {
        type: 'button', 'aria-pressed': String(state.f.pancasila === v), text: l,
        onclick: () => { state.f.pancasila = v; state.idx = 0; render(); }
      })))));
  } else {
    const items = sub === 'indo'
      ? [...new Set(D.indo.map(q => q.kat))].map(c => [c, c])
      : D.passages.map(p => [p.id, p.id + '. ' + p.judul]);
    const sel = h('select', { id: 'fsel', onchange: e => { state.f[sub] = e.target.value; state.idx = 0; render(); } },
      h('option', { value: '', text: sub === 'indo' ? 'Semua kategori' : 'Semua teks' }),
      items.map(([v, l]) => h('option', { value: v, text: l, selected: state.f[sub] === v })));
    box.append(h('div', { class: 'field' }, h('label', { for: 'fsel' }, h('span', { text: sub === 'indo' ? 'Kategori' : 'Teks bacaan' })), sel));
  }
  const shows = [['all', 'Semua'], ['todo', 'Belum dijawab'], ['wrong', 'Salah']];
  box.append(h('div', { class: 'field' }, h('span', { text: 'Tampilkan' }),
    h('div', { class: 'seg' }, shows.map(([v, l]) => h('button', {
      type: 'button', 'aria-pressed': String(state.show === v), text: l,
      onclick: () => { state.show = v; state.idx = 0; render(); }
    })))));
}

function renderGrid() {
  const g = $('#grid'); g.replaceChildren();
  state.list.forEach((q, i) => {
    const r = result(q);
    const b = h('button', {
      type: 'button', text: String(state.sub === 'pancasila' ? q.no : q.id),
      'data-s': state.sub === 'pancasila' ? q.status : false, 'data-r': r || false,
      'aria-current': i === state.idx ? 'true' : false,
      'aria-label': 'Soal ' + qid(q) + (r === 'ok' ? ', benar' : r === 'bad' ? ', salah' : ', belum dijawab') + (state.sub === 'pancasila' ? ', ' + STATUS[q.status] : ''),
      onclick: () => { state.idx = i; renderCard(); renderGrid(); $('#kartu').scrollIntoView({ block: 'start' }); }
    });
    g.append(h('li', null, b));
  });
}

function renderStats() {
  const all = D[state.sub];
  const done = all.filter(q => ans[state.sub][qid(q)] !== undefined);
  const ok = done.filter(q => correct(q, ans[state.sub][qid(q)])).length;
  $('#stats').textContent = `${NAMES[state.sub]}: ${done.length}/${all.length} dijawab, ${ok} benar`;
}

function renderCard() {
  const card = $('#card'), pas = $('#passage');
  card.replaceChildren(); pas.replaceChildren();
  if (!state.list.length) { card.append(h('p', { text: 'Tidak ada kartu untuk filter ini.' })); return; }
  const q = state.list[state.idx], c = chosen(q), done = c !== undefined;
  card.dataset.s = state.sub === 'pancasila' ? q.status : '';
  if (state.sub === 'eng') {
    const p = D.passages.find(x => x.id === q.passage);
    pas.append(h('details', { class: 'passage', open: true },
      h('summary', { text: `Teks ${p.id}: ${p.judul}` }),
      h('p', { class: 'sub', text: p.org }),
      h('div', { class: 'text' }, p.teks.split(/\n\n/).map(t => h('p', { text: t })))));
  }
  card.append(h('div', { class: 'meta' },
    h('span', { text: `Kartu ${state.idx + 1} dari ${state.list.length}` }),
    state.sub === 'pancasila'
      ? [h('span', { text: 'No. ' + q.no }), h('span', { class: 'tag', 'data-s': q.status, text: STATUS[q.status].toUpperCase() })]
      : h('span', { class: 'tag kat', text: q.kat })));
  card.append(h('p', { class: 'q', id: 'qtext', text: q.soal }));
  if (state.sub === 'pancasila' && q.status !== 'hijau') {
    card.append(h('div', { class: 'note', 'data-s': q.status },
      h('b', { text: (q.status === 'merah' ? 'Kunci dosen salah. ' : 'Kunci meragukan. ') + `Dosen: ${q.dosen}` + (q.saran ? `, saran audit: ${q.saran}` : '') }),
      h('span', { text: q.catatan + (q.status === 'merah' ? ' Penilaian kartu ini memakai saran audit.' : '') })));
  }
  const fs = h('fieldset', { 'aria-describedby': 'qtext' }, h('legend', { text: 'Pilihan jawaban' }));
  const wrap = h('div', { class: 'opts', 'data-done': done ? '' : false });
  options(q).forEach(o => {
    const right = done && o.k === String(key(q)), wrong = done && o.k === c && !right;
    const input = h('input', {
      type: 'radio', name: 'jawab', value: o.k, checked: done && o.k === c, disabled: done,
      onchange: () => { ans[state.sub][qid(q)] = state.sub === 'pancasila' ? o.k : +o.k; store.set('ans:' + state.sub, ans[state.sub]); renderCard(); renderGrid(); renderStats(); }
    });
    const dosen = done && state.sub === 'pancasila' && q.status !== 'hijau' && o.k === q.dosen;
    wrap.append(h('label', { class: 'opt', 'data-v': right ? 'right' : wrong ? 'wrong' : false, 'data-dosen': dosen ? '' : false },
      input,
      h('span', null, h('span', { class: 'letter', text: o.letter + '.' }), o.t),
      h('span', { class: 'mark', text: right ? 'Benar' : wrong ? 'Pilihanmu' : dosen ? 'Kunci dosen' : '' })));
  });
  fs.append(wrap); card.append(fs);
  const live = h('div', { 'aria-live': 'polite' });
  if (done) {
    const ok = correct(q, state.sub === 'pancasila' ? c : +c);
    live.append(h('div', { class: 'result' },
      h('strong', { text: ok ? 'Benar' : 'Salah' }),
      h('span', { text: state.sub === 'pancasila'
        ? `Jawaban yang dinilai: ${q.skor}. ` + (q.status === 'hijau' ? 'Sesuai kunci dosen dan audit.' : 'Lihat catatan di atas.')
        : q.bahas })));
  }
  card.append(live);
}

function render() { buildList(); renderFilters(); renderGrid(); renderCard(); renderStats();
  $('#legend').textContent = state.sub === 'pancasila'
    ? 'Garis bawah nomor: hijau valid, kuning meragukan, merah kunci dosen salah. Titik di pojok: hasil jawabanmu.'
    : 'Soal dibuat AI, bukan dari dosen. Titik di pojok nomor: hasil jawabanmu.';
}

function go(d) { if (!state.list.length) return; state.idx = (state.idx + d + state.list.length) % state.list.length; renderCard(); renderGrid(); $('#kartu').scrollIntoView({ block: 'start' }); }
$('#prev').addEventListener('click', () => go(-1));
$('#next').addEventListener('click', () => go(1));
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  state.sub = b.dataset.sub; state.idx = 0; state.show = 'all';
  document.querySelectorAll('#tabs button').forEach(x => x.setAttribute('aria-current', x === b ? 'page' : 'false'));
  render();
});
$('#reset').addEventListener('click', () => {
  if (confirm('Reset progres ' + NAMES[state.sub] + '?')) { ans[state.sub] = {}; store.set('ans:' + state.sub, {}); render(); }
});
render();
})();
