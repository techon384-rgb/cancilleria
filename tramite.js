/* =========================================================
   Motor de trámite (Pasaportes y Visas)
   Cada página define window.TRAMITE con su configuración y
   este archivo arma el flujo: tipo → datos → resumen → pago.
   ========================================================= */
(() => {
  'use strict';

  const C = window.TRAMITE;
  if (!C) return;

  // ---------- Utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beh = () => (reduce() ? 'auto' : 'smooth');
  const COP = (n) => `$${n.toLocaleString('es-CO')}`;
  const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const TARJETA = { titular: 'ESTUDIANTE DE PRUEBA', numero: '4111 1111 1111 1111', venc: '12/30', cvv: '123' };

  const estado = { paso: 1, tipo: '', correo: '', datos: {} };
  const tipoDe = (id) => C.tipos.find((t) => t.id === id);
  const precioActual = () => (tipoDe(estado.tipo) ? tipoDe(estado.tipo).precio : 0);

  function marcarError(field, msg) {
    field.classList.add('invalido');
    if (msg) $('.error-msg', field).textContent = msg;
  }
  const limpiarError = (field) => field && field.classList.remove('invalido');

  function enfocarPrimerError() {
    const field = $(`#t-paso-${estado.paso} .invalido`);
    if (!field) return;
    field.scrollIntoView({ behavior: beh(), block: 'center' });
    const ctrl = $('select, input', field);
    if (ctrl) ctrl.focus({ preventScroll: true });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('visible'), 2400);
  }

  function verificando(btn, ms = 700, texto = 'Verificando…') {
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('cargando');
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${texto}`;
    return new Promise((r) => setTimeout(() => {
      btn.disabled = false;
      btn.classList.remove('cargando');
      btn.innerHTML = original;
      r();
    }, ms));
  }

  // ---------- Navegación entre secciones y pasos ----------
  const info = $('#info');
  const flujo = $('#flujo');

  function mostrarFlujo(si) {
    info.hidden = si;
    flujo.hidden = !si;
    window.scrollTo({ top: 0, behavior: beh() });
  }

  function irPaso(n) {
    estado.paso = n;
    $$('#flujo .paso').forEach((s) => { s.hidden = Number(s.dataset.paso) !== n; });
    window.scrollTo({ top: 0, behavior: beh() });
    const titulo = $(`#t-paso-${n} .page-title`);
    if (titulo) titulo.focus({ preventScroll: true });
  }

  $('#t-iniciar').addEventListener('click', () => { mostrarFlujo(true); irPaso(1); });
  $('#t-ver-info').addEventListener('click', () => mostrarFlujo(false));

  // ---------- Paso 1: tipo + privacidad ----------
  const selTipo = $('#t-tipo');
  C.tipos.forEach((t) => selTipo.add(new Option(t.nombre.toUpperCase(), t.id)));

  const consent = $('#t-consent');
  selTipo.addEventListener('change', () => {
    limpiarError($('#f-t-tipo'));
    const t = tipoDe(selTipo.value);
    $('#t-tipo-nota').textContent = t ? `${t.sub ? t.sub + ' · ' : ''}Valor: ${COP(t.precio)}` : '';
  });
  consent.addEventListener('change', () => limpiarError($('#f-t-consent')));

  $('#t-btn1').addEventListener('click', async (e) => {
    let ok = true;
    if (!selTipo.value) { marcarError($('#f-t-tipo'), 'Seleccione una opción.'); ok = false; }
    if (!consent.checked) { marcarError($('#f-t-consent')); ok = false; }
    if (!ok) { enfocarPrimerError(); return; }
    estado.tipo = selTipo.value;
    await verificando(e.currentTarget);
    irPaso(2);
  });

  // ---------- Paso 2: correo ----------
  const inCorreo = $('#t-correo');
  const inCorreo2 = $('#t-correo2');
  [inCorreo, inCorreo2].forEach((inp) => {
    inp.addEventListener('input', () => limpiarError(inp.closest('.field')));
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') $('#t-btn2').click(); });
  });

  $('#t-btn2').addEventListener('click', async (e) => {
    const c1 = inCorreo.value.trim().toLowerCase();
    const c2 = inCorreo2.value.trim().toLowerCase();
    let ok = true;
    if (!c1) { marcarError($('#f-t-correo'), 'Ingrese su correo electrónico.'); ok = false; }
    else if (!RE_CORREO.test(c1)) { marcarError($('#f-t-correo'), 'El correo no es válido. Ejemplo: nombre@correo.com'); ok = false; }
    if (!c2) { marcarError($('#f-t-correo2'), 'Confirme su correo electrónico.'); ok = false; }
    else if (c1 && c1 !== c2) { marcarError($('#f-t-correo2'), 'Los correos no coinciden.'); ok = false; }
    if (!ok) { enfocarPrimerError(); return; }
    estado.correo = c1;
    await verificando(e.currentTarget);
    irPaso(3);
  });

  // ---------- Paso 3: datos del solicitante (dinámico) ----------
  function crearCampo(f) {
    const field = document.createElement('div');
    field.className = 'field';
    field.id = 'f-' + f.id;

    const label = document.createElement('label');
    label.setAttribute('for', 'c-' + f.id);
    label.innerHTML = f.label + (f.required ? ' <span class="req">*</span>' : '');
    field.appendChild(label);

    let ctrl;
    if (f.type === 'select') {
      const wrap = document.createElement('div');
      wrap.className = 'select-wrap';
      ctrl = document.createElement('select');
      ctrl.id = 'c-' + f.id;
      ctrl.autocomplete = 'off';
      ctrl.add(new Option('SELECCIONE...', ''));
      f.options.forEach((o) => ctrl.add(new Option(String(o).toUpperCase(), o)));
      wrap.appendChild(ctrl);
      const ar = document.createElement('span');
      ar.className = 'sel-arrow';
      ar.setAttribute('aria-hidden', 'true');
      wrap.appendChild(ar);
      field.appendChild(wrap);
    } else {
      ctrl = document.createElement('input');
      ctrl.className = 'input';
      ctrl.id = 'c-' + f.id;
      ctrl.type = f.type || 'text';
      ctrl.autocomplete = 'off';
      if (f.inputmode) ctrl.inputMode = f.inputmode;
      if (f.placeholder) ctrl.placeholder = f.placeholder;
      if (f.upper) ctrl.style.textTransform = 'uppercase';
    }
    field.appendChild(ctrl);

    if (f.help) {
      const h = document.createElement('p');
      h.className = 'campo-ayuda';
      h.textContent = f.help;
      field.appendChild(h);
    }
    const err = document.createElement('p');
    err.className = 'error-msg';
    err.setAttribute('aria-live', 'polite');
    field.appendChild(err);

    ctrl.addEventListener('input', () => limpiarError(field));
    ctrl.addEventListener('change', () => limpiarError(field));
    return field;
  }

  const cont = $('#campos-tramite');
  C.camposTramite.forEach((f) => cont.appendChild(crearCampo(f)));

  function validarCampos() {
    let ok = true;
    C.camposTramite.forEach((f) => {
      const field = $('#f-' + f.id);
      const v = ($('#c-' + f.id).value || '').trim();
      if (f.required && !v) {
        marcarError(field, f.type === 'select' ? 'Seleccione una opción.' : 'Complete este campo.');
        ok = false;
        return;
      }
      if (v && f.validate) {
        const m = f.validate(v);
        if (m) { marcarError(field, m); ok = false; return; }
      }
      const base = f.upper ? v.toUpperCase() : v;
      estado.datos[f.id] = { label: f.label, display: f.displayValue ? f.displayValue(v) : base };
    });
    return ok;
  }

  $('#t-btn3').addEventListener('click', async (e) => {
    if (!validarCampos()) { enfocarPrimerError(); return; }
    await verificando(e.currentTarget, 500);
    renderResumen();
    irPaso(4);
  });

  // ---------- Paso 4: resumen ----------
  function renderResumen() {
    const dl = $('#t-resumen');
    const filas = [['Correo electrónico', estado.correo], [C.tipoLabel, tipoDe(estado.tipo).nombre]];
    C.camposTramite.forEach((f) => { if (estado.datos[f.id]) filas.push([f.label, estado.datos[f.id].display]); });
    dl.innerHTML = filas.map(([k, v]) =>
      `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#t-total').innerHTML =
      `<div class="linea total"><span>Total a pagar</span><span>${COP(precioActual())}</span></div>`;
  }

  $('#t-btn-pagar-ir').addEventListener('click', async (e) => {
    await verificando(e.currentTarget, 400, 'Redirigiendo a pasarela segura…');
    const esPasaporte = (window.TRAMITE.tipoLabel || '').toLowerCase().includes('pasaporte');
    const tramiteNombre = esPasaporte ? 'Expedición de Pasaporte' : 'Solicitud de Visa';
    const tipoItem = tipoDe(estado.tipo);
    const nombresVal = estado.datos.nombres?.display || '';
    const docVal = estado.datos.documento?.display || estado.datos.pasaporte?.display || '';

    localStorage.setItem('tramite_pago', JSON.stringify({
      tramite: tramiteNombre,
      subtipo: tipoItem ? tipoItem.nombre : '',
      correo: estado.correo,
      total: precioActual(),
      nombres: nombresVal,
      documento: docVal,
      datos: Object.fromEntries(Object.entries(estado.datos).map(([k, v]) => [k, v.display]))
    }));

    window.location.href = `medios.php?servicio=${esPasaporte ? 'pasaportes' : 'visas'}`;
  });

  // ---------- Paso 5: pago ----------
  const inTitular = $('#t-titular');
  const inNumero = $('#t-num');
  const inVenc = $('#t-venc');
  const inCvv = $('#t-cvv');

  function renderPago() {
    $('#t-pago-monto').textContent = COP(precioActual());
    $('#t-pago-desglose').textContent = `${C.tipoLabel}: ${tipoDe(estado.tipo).nombre}`;
    $('#t-btn-pagar').textContent = `Pagar ${COP(precioActual())}`;
  }

  inNumero.addEventListener('input', () => {
    const d = inNumero.value.replace(/\D/g, '').slice(0, 19);
    inNumero.value = d.replace(/(.{4})/g, '$1 ').trim();
    limpiarError($('#f-t-num'));
  });
  inVenc.addEventListener('input', () => {
    let d = inVenc.value.replace(/\D/g, '').slice(0, 4);
    if (d.length >= 3) d = `${d.slice(0, 2)}/${d.slice(2)}`;
    inVenc.value = d;
    limpiarError($('#f-t-venc'));
  });
  inCvv.addEventListener('input', () => {
    inCvv.value = inCvv.value.replace(/\D/g, '').slice(0, 4);
    limpiarError($('#f-t-cvv'));
  });
  inTitular.addEventListener('input', () => limpiarError($('#f-t-titular')));

  const btnTarjeta = $('#t-tarjeta-ejemplo');
  if (btnTarjeta) {
    btnTarjeta.addEventListener('click', () => {
      inTitular.value = TARJETA.titular;
      inNumero.value = TARJETA.numero;
      inVenc.value = TARJETA.venc;
      inCvv.value = TARJETA.cvv;
      ['#f-t-titular', '#f-t-num', '#f-t-venc', '#f-t-cvv'].forEach((s) => limpiarError($(s)));
      toast('💳 Se cargó la tarjeta de ejemplo');
    });
  }

  function luhnValido(num) {
    let suma = 0, alterna = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let d = Number(num[i]);
      if (alterna) { d *= 2; if (d > 9) d -= 9; }
      suma += d;
      alterna = !alterna;
    }
    return num.length >= 13 && suma % 10 === 0;
  }
  function vencimientoValido(v) {
    const m = /^(\d{2})\/(\d{2})$/.exec(v);
    if (!m) return false;
    const mes = Number(m[1]);
    if (mes < 1 || mes > 12) return false;
    return new Date(2000 + Number(m[2]), mes, 1) > new Date();
  }

  $('#t-btn-pagar').addEventListener('click', async (e) => {
    let ok = true;
    if (!inTitular.value.trim()) { marcarError($('#f-t-titular'), 'Escriba el nombre del titular.'); ok = false; }
    const num = inNumero.value.replace(/\D/g, '');
    if (!num) { marcarError($('#f-t-num'), 'Escriba el número de la tarjeta.'); ok = false; }
    else if (!luhnValido(num)) { marcarError($('#f-t-num'), 'Número de tarjeta no válido.'); ok = false; }
    if (!inVenc.value) { marcarError($('#f-t-venc'), 'Escriba el vencimiento.'); ok = false; }
    else if (!vencimientoValido(inVenc.value)) { marcarError($('#f-t-venc'), 'Fecha no válida (MM/AA, sin vencer).'); ok = false; }
    if (!/^\d{3,4}$/.test(inCvv.value)) { marcarError($('#f-t-cvv'), 'El CVV son 3 dígitos.'); ok = false; }
    if (!ok) { enfocarPrimerError(); return; }

    await verificando(e.currentTarget, 1300, 'Procesando pago…');
    renderConfirmacion(num);
    irPaso(6);
    confeti();
  });

  // ---------- Paso 6: confirmación ----------
  function renderConfirmacion(num) {
    const numero = `SOL-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;
    const fecha = new Date().toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
    const auth = String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
    $('#t-numero').textContent = numero;
    $('#t-detalle').textContent = `${fecha} · ${tipoDe(estado.tipo).nombre} · ${estado.correo}`;
    $('#t-pago').textContent =
      `Pago aprobado: ${COP(precioActual())} · tarjeta ****${num.slice(-4)} · aut. ${auth}`;
  }

  $('#t-nuevo').addEventListener('click', reiniciar);
  const imp = $('#t-imprimir');
  if (imp) imp.addEventListener('click', () => window.print());

  function confeti() {
    if (reduce()) return;
    const colores = ['#fcd116', '#fcd116', '#003893', '#ce1126'];
    const capa = document.createElement('div');
    capa.className = 'confeti';
    for (let i = 0; i < 80; i++) {
      const p = document.createElement('i');
      p.style.left = `${Math.random() * 100}vw`;
      p.style.background = colores[i % colores.length];
      p.style.animationDelay = `${Math.random() * 0.7}s`;
      p.style.animationDuration = `${2.2 + Math.random() * 1.8}s`;
      capa.appendChild(p);
    }
    document.body.appendChild(capa);
    setTimeout(() => capa.remove(), 5000);
  }

  // ---------- Reinicio ----------
  function reiniciar() {
    estado.tipo = '';
    estado.correo = '';
    estado.datos = {};
    selTipo.value = '';
    $('#t-tipo-nota').textContent = '';
    consent.checked = false;
    inCorreo.value = '';
    inCorreo2.value = '';
    C.camposTramite.forEach((f) => { const c = $('#c-' + f.id); if (c) c.value = ''; });
    [inTitular, inNumero, inVenc, inCvv].forEach((i) => { i.value = ''; });
    $('#t-cuotas').value = '1';
    $$('#flujo .invalido').forEach(limpiarError);
    mostrarFlujo(false);
  }

  // Botones "Volver" entre pasos del flujo
  $$('#flujo [data-ir]').forEach((b) => b.addEventListener('click', () => irPaso(Number(b.dataset.ir))));

  addEventListener('pageshow', (e) => { if (e.persisted) reiniciar(); });
})();
