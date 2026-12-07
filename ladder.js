// 사다리타기 — 확인일 2026-12-07. 결과(순열)를 먼저 공정하게 뽑고, 그 결과가 나오는 사다리를 그린다.
function randInt(n, rnd) { // 0..n-1 균등. rnd: 0~2^32-1 정수를 주는 함수(브라우저는 crypto)
  var lim = Math.floor(4294967296 / n) * n, x;
  do { x = rnd(); } while (x >= lim); // 나머지 치우침 제거
  return x % n;
}
function shuffle(n, rnd) { // Fisher–Yates: n! 가지가 모두 1/n! 확률. perm[i] = i번째 사람이 받는 결과 번호
  var p = []; for (var i = 0; i < n; i++) p.push(i);
  for (var j = n - 1; j > 0; j--) { var k = randInt(j + 1, rnd), t = p[j]; p[j] = p[k]; p[k] = t; }
  return p;
}
function ladderFor(perm) { // 홀짝 교대 정렬로 가로선 줄을 만든다. 한 줄 안 가로선은 서로 붙지 않는다.
  var n = perm.length, cur = [], rows = [];
  for (var i = 0; i < n; i++) cur.push(perm.indexOf(i)); // cur[열] = 지금 그 열에 있는 사람(결과 열 기준으로 역추적)
  // 결과 쪽(아래)에서 위로 정렬해 가며 가로선을 쌓고, 마지막에 뒤집는다
  for (var round = 0; round < n + 1; round++) {
    var row = [];
    for (var c = round % 2; c + 1 < n; c += 2) if (cur[c] > cur[c + 1]) { var t = cur[c]; cur[c] = cur[c + 1]; cur[c + 1] = t; row.push(c); }
    if (row.length) rows.push(row);
  }
  return rows.reverse();
}
function ladderLook(perm, rnd, extra) { // 보기 좋은 사다리: 무작위 가로선 extra줄 뒤에, 남은 차이를 맞추는 줄을 붙인다. 결과는 여전히 perm 그대로
  var n = perm.length, pre = [];
  for (var r = 0; r < extra; r++) {
    var row = []; for (var c = randInt(2, rnd); c + 1 < n; c += 1 + 1 + randInt(2, rnd)) row.push(c);
    if (row.length) pre.push(row);
  }
  var fix = []; for (var i = 0; i < n; i++) fix[walk(pre, i)] = perm[i];
  return pre.concat(ladderFor(fix));
}
function walk(rows, start) { // 위에서 start 열로 내려가 도착 열
  var c = start;
  rows.forEach(function (row) { if (row.indexOf(c) >= 0) c++; else if (row.indexOf(c - 1) >= 0) c--; });
  return c;
}
function paperStay(n, rungs) { // 종이 사다리: 가로선 rungs개를 이웃한 두 줄 중 아무 곳에 무작위로 그으면 i번이 i번에 도착할 확률(정확값)
  var out = [];
  for (var s = 0; s < n; s++) {
    var p = []; for (var i = 0; i < n; i++) p.push(i === s ? 1 : 0);
    for (var r = 0; r < rungs; r++) {
      var q = p.map(function () { return 0; });
      for (var c = 0; c < n; c++) for (var g = 0; g < n - 1; g++) {
        var to = g === c ? c + 1 : g === c - 1 ? c - 1 : c; q[to] += p[c] / (n - 1);
      }
      p = q;
    }
    out.push(p[s]);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { randInt: randInt, shuffle: shuffle, ladderFor: ladderFor, ladderLook: ladderLook, walk: walk, paperStay: paperStay };

// 검증: node ladder.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert');
  function perms(n) { if (n === 1) return [[0]]; var o = []; perms(n - 1).forEach(function (p) { for (var i = 0; i < n; i++) { var q = p.slice(); q.splice(i, 0, n - 1); o.push(q); } }); return o; }
  for (var n = 2; n <= 7; n++) perms(n).forEach(function (p) { // 모든 결과를 그 사다리가 정확히 만든다
    var rows = ladderFor(p);
    for (var i = 0; i < n; i++) a.strictEqual(walk(rows, i), p[i]);
    rows.forEach(function (row) { for (var k = 1; k < row.length; k++) a.ok(row[k] - row[k - 1] >= 2); }); // 같은 줄 가로선이 붙지 않음
  });
  var seed = 12345, lcg = function () { var z = (seed = (seed + 0x6D2B79F5) | 0); z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return (z ^ (z >>> 14)) >>> 0; }; // 시험용 mulberry32(브라우저는 crypto)
  a.strictEqual(ladderFor([0, 1, 2]).length, 0);
  for (n = 2; n <= 20; n++) for (var rep = 0; rep < 200; rep++) { // 장식 가로선을 넣어도 결과는 뽑은 그대로
    var pp = shuffle(n, lcg), lk = ladderLook(pp, lcg, n);
    for (i = 0; i < n; i++) a.strictEqual(walk(lk, i), pp[i]);
    lk.forEach(function (row) { for (var k = 1; k < row.length; k++) a.ok(row[k] - row[k - 1] >= 2); });
  }
  var cnt = {}, T = 48000; for (var t = 0; t < T; t++) { var k = shuffle(4, lcg).join(''); cnt[k] = (cnt[k] || 0) + 1; }
  a.strictEqual(Object.keys(cnt).length, 24); // 4명이면 24가지 모두 나오고 각각 약 2,000번(±10%)
  Object.keys(cnt).forEach(function (k) { a.ok(Math.abs(cnt[k] - 2000) < 200, k + ' ' + cnt[k]); });
  var c3 = [0, 0, 0]; for (t = 0; t < 30000; t++) c3[randInt(3, lcg)]++; c3.forEach(function (x) { a.ok(Math.abs(x - 10000) < 400); });
  var st = paperStay(5, 10); // 5명·가로선 10개 종이 사다리: 공정하면 20%
  a.ok(st[0] > 0.2 && st[2] > 0.2, st.join());
  a.ok(Math.abs(paperStay(2, 1)[0]) < 1e-12 && Math.abs(paperStay(2, 2)[0] - 1) < 1e-12);
  console.log('ok', st.map(function (x) { return (x * 100).toFixed(1) + '%'; }).join(' '), paperStay(5, 30).map(function (x) { return (x * 100).toFixed(1); }).join(' '));
}
