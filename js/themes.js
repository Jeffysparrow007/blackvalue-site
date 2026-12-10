/* BlackValue seasonal + US holiday looks. Picks a theme from today's date (Florida time).
   Preview any theme with ?theme=NAME (see themes.html). */
(function () {
  var root = document.documentElement;
  function nyDate() {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  }
  function D(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); }
  function add(d, n) { var x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; }
  function nth(y, m, wd, n) { var d = D(y, m, 1); var off = (wd - d.getUTCDay() + 7) % 7; return D(y, m, 1 + off + (n - 1) * 7); }
  function last(y, m, wd) { var d = D(y, m + 1, 0); var off = (d.getUTCDay() - wd + 7) % 7; return add(d, -off); }
  function easter(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return D(y, mo, da); }

  var T = {
    winter:      { acc: '#9cc8ec', glow: 'rgba(120,170,230,.16)', fx: 'snow',    note: 'Winter road trips for the whole group!' },
    spring:      { acc: '#9ad6a8', glow: 'rgba(150,220,170,.14)', fx: 'petals',  note: 'Spring break is here! Take all 15 of your crew' },
    summer:      { acc: '#f5c26b', glow: 'rgba(250,190,90,.16)',  fx: 'sun',     note: 'Summer beach trips across Florida!' },
    fall:        { acc: '#e9a25f', glow: 'rgba(230,140,70,.15)',  fx: 'leaves',  note: 'Game days and fall getaways for the whole crew!' },
    newyear:     { acc: '#e8c872', glow: 'rgba(232,200,114,.18)', fx: 'sparkle', note: 'Happy New Year from BlackValue! Start the year together', colors: ['#e8c872', '#ffffff', '#f5e6b3'] },
    mlk:         { acc: '#b9b3e8', glow: 'rgba(170,160,230,.12)', fx: null,      note: 'Honoring Dr. Martin Luther King Jr.' },
    valentine:   { acc: '#f08aa0', glow: 'rgba(240,120,150,.15)', fx: 'hearts',  note: 'Happy Valentine’s Day! Plan a trip with the people you love' },
    presidents:  { acc: '#9db8e8', glow: 'rgba(120,150,220,.14)', fx: 'stars',   note: 'Happy Presidents’ Day weekend! Room for the whole family', colors: ['#ffffff', '#9db8e8', '#e57373'] },
    stpatrick:   { acc: '#6fcf8e', glow: 'rgba(80,190,120,.15)',  fx: 'clover',  note: 'Happy St. Patrick’s Day! Bring the whole crew' },
    easter:      { acc: '#d7b8f0', glow: 'rgba(210,180,240,.15)', fx: 'petals',  note: 'Happy Easter! Bring the whole family to brunch', colors: ['#f6d6e8', '#d7b8f0', '#fff3b0', '#c8ecd4'] },
    memorial:    { acc: '#9db8e8', glow: 'rgba(120,150,220,.14)', fx: 'stars',   note: 'Memorial Day weekend: remembering those who served', colors: ['#ffffff', '#9db8e8', '#e57373'] },
    juneteenth:  { acc: '#e5b45a', glow: 'rgba(230,170,80,.13)',  fx: null,      note: 'Happy Juneteenth! Celebrating Freedom Day' },
    july4:       { acc: '#e57373', glow: 'rgba(120,150,230,.16)', fx: 'sparkle', note: 'Happy 4th of July! Take the whole crew to the fireworks', colors: ['#ff6b6b', '#ffffff', '#6b9bff'] },
    labor:       { acc: '#f0b866', glow: 'rgba(240,180,100,.14)', fx: 'sun',     note: 'Happy Labor Day weekend! One last summer trip' },
    halloween:   { acc: '#ff9a3c', glow: 'rgba(255,140,40,.16)',  fx: 'embers',  note: 'Happy Halloween! Room for the whole costume crew' },
    veterans:    { acc: '#9db8e8', glow: 'rgba(120,150,220,.14)', fx: 'stars',   note: 'Happy Veterans Day! Thank you to all who served', colors: ['#ffffff', '#9db8e8', '#e57373'] },
    thanksgiving:{ acc: '#e0995a', glow: 'rgba(220,140,80,.16)',  fx: 'leaves',  note: 'Happy Thanksgiving! Bring the whole family to the table' },
    christmas:   { acc: '#e06c6c', glow: 'rgba(90,170,120,.15)',  fx: 'snow',    note: 'Happy Holidays!', colors: ['#ffffff', '#ffd7d7', '#d9f2e0'] }
  };

  function pick(d) {
    var y = d.getUTCFullYear(), t = +d;
    function inR(a, b) { return t >= +a && t <= +b; }
    var th = nth(y, 11, 4, 4), mem = last(y, 5, 1), lab = nth(y, 9, 1, 1), mlk = nth(y, 1, 1, 3), pres = nth(y, 2, 1, 3), ea = easter(y);
    var H = [
      ['newyear', D(y, 12, 27), D(y, 12, 31)], ['newyear', D(y, 1, 1), D(y, 1, 2)],
      ['mlk', add(mlk, -2), mlk], ['valentine', D(y, 2, 10), D(y, 2, 14)], ['presidents', add(pres, -2), pres],
      ['stpatrick', D(y, 3, 15), D(y, 3, 17)], ['easter', add(ea, -3), ea], ['memorial', add(mem, -3), mem],
      ['juneteenth', D(y, 6, 17), D(y, 6, 19)], ['july4', D(y, 6, 28), D(y, 7, 5)], ['labor', add(lab, -3), lab],
      ['halloween', D(y, 10, 24), D(y, 10, 31)], ['veterans', D(y, 11, 9), D(y, 11, 11)], ['thanksgiving', add(th, -6), add(th, 1)],
      ['christmas', D(y, 12, 1), D(y, 12, 26)]
    ];
    for (var i = 0; i < H.length; i++) if (inR(H[i][1], H[i][2])) return H[i][0];
    var m = d.getUTCMonth() + 1, day = d.getUTCDate();
    if ((m === 12 && day >= 21) || m <= 2 || (m === 3 && day < 20)) return 'winter';
    if (m < 6 || (m === 6 && day < 21)) return 'spring';
    if (m < 9 || (m === 9 && day < 22)) return 'summer';
    return 'fall';
  }

  var q = (location.search.match(/[?&]theme=([a-z0-9]+)/) || [])[1];
  var name = q && T[q] ? q : pick(nyDate());
  var th = T[name];
  window.BV_THEME = { name: name, themes: T, pick: pick };
  root.setAttribute('data-theme', name);
  root.style.setProperty('--acc', th.acc);
  root.style.setProperty('--glow', th.glow);

  function ready(fn) { if (document.readyState !== 'loading' || document.querySelector('.hero-copy')) fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var copy = document.querySelector('.hero-copy');
    if (copy && th.note) {
      var n = document.createElement('span');
      n.className = 'theme-note'; n.setAttribute('data-h', '');
      n.innerHTML = '<i aria-hidden="true"></i>' + th.note;
      copy.insertBefore(n, copy.firstChild);
    }
    var hero = document.querySelector('.hero');
    if (!hero || !th.fx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.className = 'theme-fx'; cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, hero.children[1] || null);
    var ctx = cv.getContext('2d'), W, H, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], cols = th.colors || [th.acc, '#ffffff'];
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var fx = th.fx, N = fx === 'sun' ? 0 : (W < 640 ? 30 : 64);
    function R(a, b) { return a + Math.random() * (b - a); }
    function spawn(init) {
      var up = fx === 'embers' || fx === 'sparkle';
      return { x: R(0, W), y: init ? R(0, H) : (up ? H + 10 : -10), s: fx === 'snow' ? R(1.4, 4) : R(4, 9), vy: up ? -R(.25, .8) : R(.3, 1.1), vx: R(-.3, .3), r: R(0, 6.28), vr: R(-.02, .02), a: R(.35, .9), c: cols[Math.floor(Math.random() * cols.length)], ph: R(0, 6.28) };
    }
    for (var i = 0; i < N; i++) P.push(spawn(true));
    function shape(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
      if (fx === 'snow' || fx === 'embers') { ctx.beginPath(); ctx.arc(0, 0, fx === 'embers' ? p.s / 3 : p.s, 0, 6.28); ctx.fill(); }
      else if (fx === 'sparkle' || fx === 'stars') { var s = p.s * (fx === 'sparkle' ? .6 + .4 * Math.sin(p.ph) : .7); ctx.beginPath(); for (var k = 0; k < 8; k++) { var rr = k % 2 ? s * .35 : s; ctx.lineTo(Math.cos(k * .785) * rr, Math.sin(k * .785) * rr); } ctx.fill(); }
      else if (fx === 'hearts') { var h = p.s; ctx.beginPath(); ctx.moveTo(0, h * .3); ctx.bezierCurveTo(-h, -h * .4, -h * .5, -h, 0, -h * .45); ctx.bezierCurveTo(h * .5, -h, h, -h * .4, 0, h * .3); ctx.fill(); }
      else if (fx === 'clover') { for (var c = 0; c < 3; c++) { ctx.beginPath(); ctx.arc(Math.cos(c * 2.09) * p.s * .5, Math.sin(c * 2.09) * p.s * .5, p.s * .45, 0, 6.28); ctx.fill(); } }
      else { ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .45, 0, 0, 6.28); ctx.fill(); } // leaves, petals
      ctx.restore();
    }
    if (fx === 'leaves' && !th.colors) cols = ['#e9a25f', '#c8643c', '#d9b25a', '#a8552f'];
    if (fx === 'petals' && !th.colors) cols = ['#f6d6e8', '#ffffff', '#c8ecd4'];
    if (fx === 'embers') cols = ['#ff9a3c', '#ffcf7a', '#ff6a2a'];
    var vis = true; new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(hero);
    function tick() {
      if (vis) {
        ctx.clearRect(0, 0, W, H);
        if (fx === 'sun') { var g = ctx.createRadialGradient(W * .85, H * .05, 0, W * .85, H * .05, Math.max(W, H) * .7); g.addColorStop(0, 'rgba(255,200,110,.22)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
        for (var i = 0; i < P.length; i++) {
          var p = P[i]; p.ph += .05; p.x += p.vx + Math.sin(p.ph * .4) * (fx === 'snow' ? .3 : .6); p.y += p.vy; p.r += p.vr;
          if (p.y > H + 12 || p.y < -14 || p.x < -20 || p.x > W + 20) P[i] = spawn(false);
          shape(P[i]);
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
  });
})();
