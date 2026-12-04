/* ==========================================================================
   Estudio Folio · script.js
   JavaScript vanilla, sin dependencias.
   ========================================================================== */

/* --------------------------------------------------------------------------
   CONFIGURACIÓN: edita solo este bloque
   -------------------------------------------------------------------------- */
const CONFIG = {
  // Número de WhatsApp en formato internacional, sin "+", espacios ni guiones.
  // Ejemplo Perú: 51 + número de 9 dígitos -> 51999999999
  whatsappNumber: '51977999406',

  // OPCIONAL: tu nombre de usuario de WhatsApp (sin "@").
  // Si lo completas, todos los enlaces usarán https://wa.me/<usuario> y tu número
  // no aparecerá en la web. Úsalo solo después de comprobar desde otro celular
  // que el enlace abre tu chat con el mensaje escrito: WhatsApp está activando
  // los usuarios por etapas y por país. Si lo dejas vacío, se usa el número.
  whatsappUsername: '',

  // Mensaje de los botones generales (hero, botón flotante, footer).
  defaultMessage: 'Hola, Estudio Folio. Quisiera cotizar un trabajo.',

  site: 'estudiofolio.com',
};

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Enlaces de WhatsApp ---------- */
  function whatsappUrl(text) {
    const user = CONFIG.whatsappUsername.trim().replace(/^@/, '');
    const id = user ? encodeURIComponent(user) : CONFIG.whatsappNumber.replace(/\D/g, '');
    const base = `https://wa.me/${id}`;
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
  }

  $$('[data-wa]').forEach((link) => {
    link.href = whatsappUrl(CONFIG.defaultMessage);
    link.target = '_blank';
    link.rel = 'noopener';
  });

  /* ---------- Header: borde al hacer scroll ---------- */
  const header = $('[data-header]');
  const fab = $('.wa-float');
  const quoteSection = $('#cotizar');
  let quoteInView = false;

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    if (fab) fab.classList.toggle('is-visible', y > 520 && !quoteInView);
  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });

  if (quoteSection && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      quoteInView = entry.isIntersecting;
      onScroll();
    }, { threshold: 0.1 }).observe(quoteSection);
  }
  onScroll();

  /* ---------- Menú móvil ---------- */
  const menu = $('[data-menu]');
  const toggle = $('[data-menu-toggle]');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Cerrar menú' : 'Abrir menú';
  }
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('is-open') && !e.target.closest('.nav')) setMenu(false);
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Enlace activo en la navegación ---------- */
  const navLinks = $$('.nav__links a');
  if ('IntersectionObserver' in window) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        const link = byId.get(entry.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach((s) => spy.observe(s));
  }

  /* ---------- Animaciones al hacer scroll ---------- */
  $$('.stagger').forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty('--i', i));
  });
  const revealables = $$('.reveal, .stagger, .steps');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Hoja de ejemplo del hero: borrador -> correcciones -> versión final ---------- */
  const ms = $('[data-manuscript]');
  if (ms) {
    const textCol = $('.sheet__text', ms);
    const para = $('.sheet__p', ms);
    const notesBox = $('.sheet__notes', ms);
    const notes = $$('li', notesBox);
    const viewButtons = $$('[data-view]', ms);
    let timers = [];

    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    // Coloca cada nota al margen a la altura de su corrección y evita que se encimen.
    function layout() {
      notesBox.classList.add('is-aligned');
      const boxTop = notesBox.getBoundingClientRect().top;
      let minTop = 0;
      notes.forEach((li) => {
        const mark = $(`.fx[data-note="${li.dataset.for}"]`, ms);
        if (!mark) return;
        const top = Math.max(mark.getBoundingClientRect().top - boxTop + 2, minTop);
        li.style.top = `${top}px`;
        minTop = top + li.offsetHeight + 6;
      });

      // Las inserciones flotantes no deben salirse de la columna de texto.
      const limit = textCol.getBoundingClientRect().right - 6;
      $$('.fx ins', ms).forEach((ins) => {
        ins.style.removeProperty('--shift');
        if (ms.dataset.state === 'final') return;
        const overflow = ins.getBoundingClientRect().right - limit;
        if (overflow > 0) ins.style.setProperty('--shift', `${-Math.ceil(overflow)}px`);
      });
    }

    function setState(state, animate = true) {
      viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state)));
      if (state === 'final' && ms.dataset.state !== 'final' && animate && !reduceMotion.matches) {
        para.classList.add('is-applying');
        timers.push(setTimeout(() => {
          ms.dataset.state = 'final';
          layout();
          para.classList.remove('is-applying');
        }, 200));
        return;
      }
      ms.dataset.state = state;
      layout();
    }

    function play() {
      clearTimers();
      if (reduceMotion.matches) { setState('final', false); return; }
      setState('draft', false);
      timers.push(setTimeout(() => setState('marked'), 600));
      timers.push(setTimeout(() => setState('final'), 4200));
    }

    viewButtons.forEach((btn) => btn.addEventListener('click', () => {
      clearTimers();
      setState(btn.dataset.view);
    }));

    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(textCol);

    if ('IntersectionObserver' in window) {
      const once = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        once.disconnect();
        play();
      }, { threshold: 0.45 });
      once.observe(ms);
    } else {
      setState('final', false);
    }
  }

  /* ---------- Preguntas frecuentes (acordeón) ---------- */
  $$('.faq__item').forEach((item) => {
    const btn = $('button', item);
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      item.classList.toggle('is-open', open);
    });
  });

  /* ---------- Cotizador conectado a WhatsApp ---------- */
  const form = $('#quote-form');
  if (form) {
    const f = {
      name: form.elements.name,
      service: form.elements.service,
      level: form.elements.level, // RadioNodeList
      deadline: form.elements.deadline,
      details: form.elements.details,
    };
    const statusEl = $('[data-status]', form);
    const counter = $('[data-count]', form);
    const MIN_DETAILS = 15;
    let submitted = false;

    const pad = (n) => String(n).padStart(2, '0');
    const todayISO = () => {
      const d = new Date();
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    f.deadline.min = todayISO();

    const rules = {
      name: () => (f.name.value.trim().length < 2 ? 'Escribe tu nombre.' : ''),
      service: () => (!f.service.value ? 'Elige el tipo de servicio.' : ''),
      level: () => (!f.level.value ? 'Elige tu nivel.' : ''),
      deadline: () => {
        if (!f.deadline.value) return 'Indica tu fecha límite.';
        if (f.deadline.value < todayISO()) return 'La fecha límite debe ser de hoy en adelante.';
        return '';
      },
      details: () => (f.details.value.trim().length < MIN_DETAILS
        ? `Cuéntanos un poco más: al menos ${MIN_DETAILS} caracteres.`
        : ''),
    };

    function check(key) {
      const wrapper = $(`[data-field="${key}"]`, form);
      const message = rules[key]();
      wrapper.classList.toggle('has-error', Boolean(message));
      $('.field__error', wrapper).textContent = message;
      const control = key === 'level' ? $$('input', wrapper) : [f[key]];
      control.forEach((el) => el.setAttribute('aria-invalid', String(Boolean(message))));
      return !message;
    }

    // Revalida mientras el usuario corrige (solo después del primer intento).
    Object.keys(rules).forEach((key) => {
      const wrapper = $(`[data-field="${key}"]`, form);
      wrapper.addEventListener('input', () => { if (submitted) check(key); });
      wrapper.addEventListener('change', () => { if (submitted) check(key); });
    });

    f.details.addEventListener('input', () => {
      counter.textContent = `${f.details.value.length}/600`;
    });

    function formatDeadline(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const days = Math.round((date - today) / 86400000);
      const label = date.toLocaleDateString('es-PE', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      });
      const rel = days === 0 ? 'hoy' : days === 1 ? 'mañana' : `en ${days} días`;
      return `${label} (${rel})`;
    }

    function buildMessage() {
      return [
        'Hola, Estudio Folio. Quiero cotizar un trabajo.',
        '',
        `*Nombre:* ${f.name.value.trim()}`,
        `*Servicio:* ${f.service.value}`,
        `*Nivel:* ${f.level.value}`,
        `*Fecha límite:* ${formatDeadline(f.deadline.value)}`,
        '',
        '*Descripción:*',
        f.details.value.trim(),
        '',
        `(Enviado desde ${CONFIG.site})`,
      ].join('\n');
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted = true;
      const keys = Object.keys(rules);
      const results = keys.map(check);
      const firstBad = keys[results.indexOf(false)];

      if (firstBad) {
        statusEl.hidden = true;
        const wrapper = $(`[data-field="${firstBad}"]`, form);
        const target = firstBad === 'level' ? $('input', wrapper) : f[firstBad];
        target.focus({ preventScroll: true });
        wrapper.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
        return;
      }

      const url = whatsappUrl(buildMessage());
      const win = window.open(url, '_blank');
      if (win) { win.opener = null; } else { window.location.href = url; }

      statusEl.hidden = false;
      statusEl.innerHTML = '';
      statusEl.append('Tu mensaje está listo en WhatsApp: solo tienes que enviarlo. ¿No se abrió? ');
      const retry = document.createElement('a');
      retry.href = url;
      retry.target = '_blank';
      retry.rel = 'noopener';
      retry.textContent = 'Abrir WhatsApp';
      statusEl.append(retry);
    });

    // Preselecciona nivel o servicio desde los enlaces "Cotizar..." de la página.
    $$('[data-level]').forEach((link) => link.addEventListener('click', () => {
      const radio = $(`input[name="level"][value="${link.dataset.level}"]`, form);
      if (radio) { radio.checked = true; if (submitted) check('level'); }
    }));
    $$('[data-service]').forEach((link) => link.addEventListener('click', () => {
      f.service.value = link.dataset.service;
      if (submitted) check('service');
    }));
  }

  /* ---------- Año del footer ---------- */
  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
