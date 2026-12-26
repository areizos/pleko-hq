/* pleko Fit: mock-up of the first-time questions (option A).
   Everything is worked out here, in the browser. Nothing is saved and nothing is sent. */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var A = { age: null, cm: null, kg: null, train: null };
  var step = 0;

  var QS = [
    { key: 'age', h: 'How old are you?', p: 'The healthy range is the same for adults of every age. Your age only changes the note that goes with it.', unit: 'years', min: 10, max: 100, bad: 'Type an age between 10 and 100, or skip.' },
    { key: 'cm', h: 'How tall are you?', p: 'Height is what the healthy range is worked out from.', unit: 'cm', min: 120, max: 220, bad: 'Type a height between 120 and 220 cm, or skip.' },
    { key: 'kg', h: 'What do you weigh?', p: 'A rough number is fine. It only places you on the range.', unit: 'kg', min: 30, max: 250, bad: 'Type a weight between 30 and 250 kg, or skip.' }
  ];
  var TRAIN = [
    ['new', 'I am just starting', 'Or coming back after a long break'],
    ['some', 'Now and then', 'Once or twice a week'],
    ['lot', 'A lot', 'Three or more times a week, with weights']
  ];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function top() { return '<div class="top"><span class="brand">pleko <em>Fit</em></span><span class="w-mock">Mock-up, nothing is saved</span></div>'; }
  function pips(n) { var s = '<div class="w-steps">'; for (var i = 0; i < 4; i++) s += '<i' + (i <= n ? ' class="on"' : '') + '></i>'; return s + '</div>'; }
  var LOCK = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5"/><path d="M4.5 6V4.2a2.5 2.5 0 0 1 5 0V6"/></svg>';

  function intro() {
    app.innerHTML = top() +
      '<h1>Four quick <em>questions</em></h1>' +
      '<p>With your height the app can show a healthy weight range. You can skip any question, or all of them.</p>' +
      '<p class="w-lock">' + LOCK + '<span>Your answers stay on this phone. They are never sent to pleko and nobody else can see them.</span></p>' +
      '<div class="w-row"><button class="btn" id="go">Start</button><button class="w-ghost" id="skipall">Skip all</button></div>';
    document.getElementById('go').addEventListener('click', function () { step = 1; draw(); });
    document.getElementById('skipall').addEventListener('click', function () { step = 5; draw(); });
  }

  function number(q, n) {
    var v = A[q.key] == null ? '' : A[q.key];
    app.innerHTML = top() + pips(n) +
      '<div class="q"><h1>' + q.h + '</h1><p class="mute">' + q.p + '</p>' +
      '<label class="w-field"><input id="in" type="number" inputmode="decimal" autocomplete="off" value="' + esc(v) + '"><span>' + q.unit + '</span></label>' +
      '<div class="w-err" id="err" role="alert"></div>' +
      '<div class="w-row"><button class="btn" id="next">Next</button><button class="w-ghost" id="skip">Skip</button></div>' +
      (n ? '<button class="link" id="back">Back</button>' : '') + '</div>';
    var inp = document.getElementById('in');
    function next() {
      var x = parseFloat(String(inp.value).replace(',', '.'));
      if (inp.value === '') { A[q.key] = null; step++; return draw(); }
      if (!(x >= q.min && x <= q.max)) { document.getElementById('err').textContent = q.bad; return; }
      A[q.key] = Math.round(x * 10) / 10; step++; draw();
    }
    document.getElementById('next').addEventListener('click', next);
    inp.addEventListener('input', function () { document.getElementById('err').textContent = ''; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') next(); });
    document.getElementById('skip').addEventListener('click', function () { A[q.key] = null; step++; draw(); });
    if (n) document.getElementById('back').addEventListener('click', function () { step--; draw(); });
  }

  function train() {
    var s = top() + pips(3) + '<div class="q"><h1>How much do you train?</h1><p class="mute">Muscle weighs more than fat, so this changes how to read the range.</p><div class="w-opts">';
    TRAIN.forEach(function (t) { s += '<button class="w-opt' + (A.train === t[0] ? ' on' : '') + '" data-v="' + t[0] + '">' + t[1] + '<small>' + t[2] + '</small></button>'; });
    s += '</div><div class="w-row"><button class="w-ghost" id="skip">Skip</button></div><button class="link" id="back">Back</button></div>';
    app.innerHTML = s;
    Array.prototype.forEach.call(app.querySelectorAll('.w-opt'), function (b) {
      b.addEventListener('click', function () { A.train = b.getAttribute('data-v'); step++; draw(); });
    });
    document.getElementById('skip').addEventListener('click', function () { A.train = null; step++; draw(); });
    document.getElementById('back').addEventListener('click', function () { step--; draw(); });
  }

  /* The sums. Healthy range: BMI 18.5 to 24.9 (WHO, adults, any age, men and women).
     BMI = kg / m squared, so kg = BMI x m squared. Waist check: under half of height (NICE). */
  function range(cm) { var m2 = (cm / 100) * (cm / 100); return { lo: Math.round(18.5 * m2), hi: Math.round(24.9 * m2), m2: m2 }; }

  function bar(r, kg) {
    var k0 = 15 * r.m2, k1 = 35 * r.m2, W = 300;
    function x(k) { return Math.max(6, Math.min(W - 6, (k - k0) / (k1 - k0) * W)); }
    var s = '<svg class="w-bar" viewBox="0 0 300 56" role="img" aria-label="Healthy range ' + r.lo + ' to ' + r.hi + ' kg' + (kg ? ', you ' + kg + ' kg' : '') + '">' +
      '<rect x="0" y="22" width="300" height="12" rx="6" fill="#E8E1D8"/>' +
      '<rect x="' + x(18.5 * r.m2) + '" y="22" width="' + (x(24.9 * r.m2) - x(18.5 * r.m2)) + '" height="12" rx="6" fill="#14787A"/>' +
      '<text x="' + x(18.5 * r.m2) + '" y="50" font-size="12" fill="#5B6F6C" text-anchor="middle">' + r.lo + '</text>' +
      '<text x="' + x(24.9 * r.m2) + '" y="50" font-size="12" fill="#5B6F6C" text-anchor="middle">' + r.hi + ' kg</text>';
    if (kg) {
      var p = x(kg), anchor = p < 40 ? 'start' : p > 260 ? 'end' : 'middle';
      s += '<circle cx="' + p + '" cy="28" r="8" fill="#fff"/><circle cx="' + p + '" cy="28" r="5.5" fill="#CC5500"/>' +
        '<text x="' + p + '" y="13" font-size="12" font-weight="600" fill="#14302F" text-anchor="' + anchor + '">You: ' + esc(kg) + ' kg</text>';
    }
    return s + '</svg>';
  }

  function result() {
    var s = top(), minor = A.age != null && A.age < 18;
    if (A.cm == null) {
      s += '<h1>No range <em>for now</em></h1><p>The healthy range is worked out from your height. Add it any time in Settings.</p>';
    } else if (minor) {
      s += '<h1>This range is <em>for adults</em></h1><p>Under 18 the body is still growing, so doctors use growth charts instead. The app shows no range until you are 18.</p>';
    } else {
      var r = range(A.cm), waist = Math.floor(A.cm / 2);
      s += '<h1>Your healthy <em>range</em></h1>' +
        '<div class="w-card"><span class="mute">For a height of ' + esc(A.cm) + ' cm</span><p class="w-big">about ' + r.lo + ' to ' + r.hi + ' kg</p>' + bar(r, A.kg) +
        '<p class="mute">The same range applies to men and women, at every adult age.</p></div>';
      if (A.train === 'lot') s += '<div class="w-note"><b>You train a lot</b>Muscle weighs more than fat, so this range can read too low for you. The waist check below tells you more.</div>';
      if (A.age != null && A.age >= 65) s += '<div class="w-note"><b>At 65 and over</b>Doctors read this range with care. A little above it is often fine, and the low end matters more.</div>';
      s += '<div class="w-note"><b>A second check: your waist</b>Keep it under half your height. For you that is under ' + waist + ' cm, measured halfway between your lowest rib and your hip bone.</div>';
      s += '<p class="w-src">Range: <a href="https://www.who.int/data/nutrition/nlis/info/malnutrition-in-women" rel="noopener noreferrer" target="_blank">World Health Organization</a>. Waist check and notes: <a href="https://www.nice.org.uk/guidance/NG246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity" rel="noopener noreferrer" target="_blank">NICE (UK health guideline)</a>. A guide, not medical advice.</p>';
    }
    s += '<p class="w-lock">' + LOCK + '<span>Worked out on this phone. Nothing was sent.</span></p>' +
      '<div class="w-row"><button class="btn" id="done">Done</button><button class="w-ghost" id="again">Change my answers</button></div>';
    app.innerHTML = s;
    document.getElementById('again').addEventListener('click', function () { step = 1; draw(); });
    document.getElementById('done').addEventListener('click', function () { step = 0; A = { age: null, cm: null, kg: null, train: null }; draw(); });
  }

  function draw() {
    if (step === 0) intro(); else if (step <= 3) number(QS[step - 1], step - 1); else if (step === 4) train(); else result();
    window.scrollTo(0, 0);
    var f = document.getElementById('in'); if (f) f.focus();
  }

  /* For checking only: ?age=40&cm=175&kg=80&train=lot jumps to the result. */
  var qp = new URLSearchParams(location.search);
  if (qp.get('cm') || qp.get('age')) {
    ['age', 'cm', 'kg'].forEach(function (k) { var x = parseFloat(qp.get(k)); if (isFinite(x)) A[k] = x; });
    if (/^(new|some|lot)$/.test(qp.get('train') || '')) A.train = qp.get('train');
    step = 5;
  }
  draw();
})();
