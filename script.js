(function () {
  document.documentElement.classList.add('js');

  /* ---------- Idioma ES / EN ---------- */
  var EN = window.EN || {};
  var ES_JS = { // textos que solo existen en JS
    'gh.loading': 'Cargando actividad…',
    'gh.total': 'contribuciones en el último año',
    'gh.tip': 'contribuciones',
    'gh.fail': 'No se pudo cargar la actividad. Míralo directamente en GitHub.',
    'mail.subject': 'Contacto desde tu portafolio: ',
    'title': document.title,
    'desc': document.querySelector('meta[name="description"]').content
  };
  var lang = 'es';
  var ATTRS = [['data-i18n-alt', 'alt'], ['data-i18n-placeholder', 'placeholder'], ['data-i18n-aria-label', 'aria-label']];

  // Guardar el español original de cada elemento
  var nodes = document.querySelectorAll('[data-i18n]');
  nodes.forEach(function (el) { el.dataset.es = el.innerHTML; });
  ATTRS.forEach(function (p) {
    document.querySelectorAll('[' + p[0] + ']').forEach(function (el) { el.setAttribute('data-es-' + p[1], el.getAttribute(p[1]) || ''); });
  });

  function t(key) {
    if (lang === 'en' && EN[key] != null) return EN[key];
    return ES_JS[key] != null ? ES_JS[key] : key;
  }

  var btn = document.getElementById('lang');
  var onLang = [];

  function setLang(l) {
    lang = l;
    document.documentElement.lang = l;
    nodes.forEach(function (el) {
      el.innerHTML = (l === 'en' && EN[el.dataset.i18n] != null) ? EN[el.dataset.i18n] : el.dataset.es;
    });
    ATTRS.forEach(function (p) {
      document.querySelectorAll('[' + p[0] + ']').forEach(function (el) {
        var k = el.getAttribute(p[0]);
        el.setAttribute(p[1], (l === 'en' && EN[k] != null) ? EN[k] : el.getAttribute('data-es-' + p[1]));
      });
    });
    document.title = t('title');
    document.querySelector('meta[name="description"]').content = t('desc');
    // El botón muestra el idioma al que se puede cambiar
    btn.textContent = l === 'es' ? 'EN' : 'ES';
    btn.lang = l === 'es' ? 'en' : 'es';
    btn.setAttribute('aria-label', l === 'es' ? 'Switch to English' : 'Cambiar a español');
    try { localStorage.setItem('lang', l); } catch (e) {}
    onLang.forEach(function (fn) { fn(); });
  }

  btn.addEventListener('click', function () { setLang(lang === 'es' ? 'en' : 'es'); });

  /* ---------- Entrada suave al hacer scroll ---------- */
  var targets = document.querySelectorAll('.feature, .card, .card-t, .gh, .about, .contact-text, .form');
  targets.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Formulario: abre el correo del visitante ---------- */
  document.getElementById('form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target;
    var subject = t('mail.subject') + f.nombre.value;
    var body = f.mensaje.value + '\n\n— ' + f.nombre.value + ' (' + f.correo.value + ')';
    location.href = 'mailto:jhone2381@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  /* ---------- Mapa de contribuciones real de GitHub (API pública de terceros) ---------- */
  var colors = ['#ECE5FB', '#CDB8F8', '#A987F2', '#7C4DFF', '#4A1FB8'];
  var grid = document.getElementById('ghGrid');
  var total = document.getElementById('ghTotal');
  var ghState = { status: 'loading', n: 0 };

  function ghText() {
    if (ghState.status === 'loading') total.textContent = t('gh.loading');
    else if (ghState.status === 'fail') total.textContent = t('gh.fail');
    else total.textContent = ghState.n.toLocaleString(lang === 'en' ? 'en-US' : 'es-CO') + ' ' + t('gh.total');
    grid.querySelectorAll('span[data-d]').forEach(function (s) { s.title = s.dataset.c + ' ' + t('gh.tip') + ' · ' + s.dataset.d; });
  }
  onLang.push(ghText);

  fetch('https://github-contributions-api.jogruber.de/v4/JhonEdisonPinto?y=last')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      var days = d.contributions;
      var pad = new Date(days[0].date + 'T00:00:00').getDay(); // alinear al domingo
      var frag = document.createDocumentFragment();
      for (var i = 0; i < pad; i++) frag.appendChild(document.createElement('span')).style.visibility = 'hidden';
      days.forEach(function (day) {
        var s = document.createElement('span');
        s.style.background = colors[day.level] || colors[0];
        s.dataset.d = day.date; s.dataset.c = day.count;
        frag.appendChild(s);
      });
      grid.appendChild(frag);
      ghState = { status: 'ok', n: d.total.lastYear };
      ghText();
    })
    .catch(function () {
      grid.style.display = 'none';
      ghState = { status: 'fail', n: 0 };
      ghText();
    });

  /* ---------- Fondo interactivo de "Fuera del código": cuadrícula de puntos con resortes ---------- */
  (function lifeBg() {
    var sec = document.documentElement; // el lienzo es fijo: cubre toda la ventana
    var cv = document.getElementById('bg');
    if (!sec || !cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var DIM = [96, 72, 142], ACC = [183, 148, 255], POP = [215, 255, 90];
    var dots = [], ripples = [], W = 0, H = 0, dpr = 1;
    var mouse = { x: -9999, y: -9999 };
    var visible = false, raf = 0, last = 0, clock = 0;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var gap = W < 600 ? 24 : 30;
      var cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1;
      dots = [];
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var hx = c * gap, hy = r * gap;
        dots.push({ hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0 });
      }
      draw();
    }

    function mix(a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }

    function step(dt) {
      var R = 150, i, d, a, dx, dy, dist, f;
      for (i = ripples.length - 1; i >= 0; i--) {
        ripples[i].age += dt;
        if (ripples[i].age > 2.2) ripples.splice(i, 1);
      }
      for (i = 0; i < dots.length; i++) {
        d = dots[i];
        var ax = (d.hx - d.x) * 55, ay = (d.hy - d.y) * 55;
        if (!reduce.matches) { // respiración suave
          ax += Math.sin(clock * 0.9 + d.hy * 0.02) * 6;
          ay += Math.cos(clock * 0.8 + d.hx * 0.02) * 6;
        }
        dx = d.x - mouse.x; dy = d.y - mouse.y;
        dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < R && dist > 0.01) {
          f = Math.pow(1 - dist / R, 2) * 2600;
          ax += dx / dist * f; ay += dy / dist * f;
        }
        for (a = 0; a < ripples.length; a++) {
          var rp = ripples[a];
          dx = d.x - rp.x; dy = d.y - rp.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 0.01) continue;
          var diff = dist - rp.age * 520;
          f = Math.exp(-(diff * diff) / (2 * 38 * 38)) * 1500 * Math.exp(-rp.age * 1.5);
          ax += dx / dist * f; ay += dy / dist * f;
        }
        d.vx = (d.vx + ax * dt) * Math.exp(-dt * 5.5);
        d.vy = (d.vy + ay * dt) * Math.exp(-dt * 5.5);
        d.x += d.vx * dt; d.y += d.vy * dt;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var dx = d.x - d.hx, dy = d.y - d.hy;
        var disp = Math.sqrt(dx * dx + dy * dy);
        var mx = d.x - mouse.x, my = d.y - mouse.y;
        var near = Math.max(0, 1 - Math.sqrt(mx * mx + my * my) / 190);
        var t = Math.min(1, disp / 26 + near * 0.55);
        var col = t < 0.5 ? mix(DIM, ACC, t * 2) : mix(ACC, POP, (t - 0.5) * 2);
        ctx.globalAlpha = 0.38 + 0.62 * t;
        ctx.fillStyle = 'rgb(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ')';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.5 + t * 2.8, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      raf = 0;
      if (!visible) return;
      var dt = Math.min((now - (last || now)) / 1000, 1 / 30);
      last = now; clock += dt;
      step(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !reduce.matches) { last = 0; raf = requestAnimationFrame(frame); } }

    function local(e) { return { x: e.clientX, y: e.clientY }; }
    sec.addEventListener('pointermove', function (e) { var p = local(e); mouse.x = p.x; mouse.y = p.y; });
    sec.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    sec.addEventListener('pointerdown', function (e) {
      var p = local(e);
      if (reduce.matches) return;
      ripples.push({ x: p.x, y: p.y, age: 0 });
      if (e.pointerType === 'touch') { mouse.x = p.x; mouse.y = p.y; setTimeout(function () { mouse.x = mouse.y = -9999; }, 450); }
    });

    window.addEventListener('blur', function () { mouse.x = mouse.y = -9999; });
    visible = true; start();
    window.addEventListener('resize', function () {
      // en móvil la barra del navegador cambia la altura al hacer scroll: solo reconstruir si cambia de verdad
      if (Math.abs(cv.clientWidth - W) > 1 || Math.abs(cv.clientHeight - H) > 120) build();
    });
    reduce.addEventListener && reduce.addEventListener('change', function () { build(); start(); });
    build();
  })();

  /* ---------- Idioma inicial ---------- */
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  setLang(saved === 'en' || saved === 'es' ? saved : ((navigator.language || 'es').slice(0, 2) === 'es' ? 'es' : 'en'));
})();
