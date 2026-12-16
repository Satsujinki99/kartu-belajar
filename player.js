(function () {
'use strict';
// Daftar lagu: ubah di sini untuk menambah atau mengganti soundtrack.
const TRACKS = [
  { src: 'audio/glory.mp3', title: 'GLORY', artist: 'Ogryzek' },
  { src: 'audio/mulyono.mp3', title: 'Bapak Mulyono Raja Tipu Tipu', artist: 'KrizzGuy 2.0', spin: true }
];
const a = document.getElementById('bgm');
const count = document.getElementById('np-count');
const title = document.getElementById('np-title');
const spinner = document.getElementById('spinner');
let i = 0;
// GIF hanya tampil dan berputar saat lagu bertanda spin sedang benar-benar diputar.
function sync() { spinner.hidden = !(TRACKS[i].spin && !a.paused && !a.ended); }
function load(n, play) {
  i = (n + TRACKS.length) % TRACKS.length;
  const t = TRACKS[i];
  a.src = t.src;
  count.textContent = 'Lagu ' + (i + 1) + ' dari ' + TRACKS.length;
  title.textContent = t.artist + ' - ' + t.title;
  sync();
  if (play) a.play().catch(function () { /* diblokir sampai ada interaksi */ });
}
a.addEventListener('ended', function () { load(i + 1, true); });   // lanjut otomatis, kembali ke lagu pertama setelah yang terakhir
a.addEventListener('error', function () { if (a.src && TRACKS.length > 1) load(i + 1, true); });
document.getElementById('tnext').addEventListener('click', function () { load(i + 1, !a.paused); });
document.getElementById('tprev').addEventListener('click', function () { load(i - 1, !a.paused); });
['play', 'playing', 'pause', 'ended', 'emptied'].forEach(function (e) { a.addEventListener(e, sync); });
load(0, false);
})();
