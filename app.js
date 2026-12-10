(() => {
  'use strict';

  // ================== Configuración (puedes cambiarla) ==================

  // Texto que aparece debajo de "Crear solicitud -" desde el paso 2.
  const SUBTITULO = 'Documento con Fines Mercantiles o Aduaneros';
  const MAX_MB = 11;
  const MAX_DOCS = 10;

  // Precios 2026 (en pesos colombianos) según el trámite.
  const PRECIOS = { Apostilla: 37800, 'Legalización': 26200 };

  // Lista simplificada para la clase.
  // true  = hace parte del Convenio de La Haya → Apostilla
  // false = no hace parte                      → Legalización
  const PAISES = [
    ['Alemania', true], ['Arabia Saudita', true], ['Argentina', true], ['Australia', true],
    ['Austria', true], ['Bélgica', true], ['Bolivia', true], ['Brasil', true], ['Canadá', true],
    ['Chile', true], ['China', true], ['Corea del Sur', true], ['Costa Rica', true], ['Cuba', false],
    ['Dinamarca', true], ['Ecuador', true], ['Egipto', false], ['El Salvador', true],
    ['Emiratos Árabes Unidos', false], ['España', true], ['Estados Unidos', true], ['Francia', true],
    ['Grecia', true], ['Guatemala', true], ['Honduras', true], ['India', true], ['Irlanda', true],
    ['Israel', true], ['Italia', true], ['Japón', true], ['Malasia', false], ['Marruecos', true],
    ['México', true], ['Nicaragua', true], ['Noruega', true], ['Nueva Zelanda', true],
    ['Países Bajos', true], ['Panamá', true], ['Paraguay', true], ['Perú', true], ['Polonia', true],
    ['Portugal', true], ['Qatar', false], ['Reino Unido', true], ['República Dominicana', true],
    ['Suecia', true], ['Suiza', true], ['Tailandia', false], ['Turquía', true], ['Uruguay', true],
    ['Venezuela', true], ['Vietnam', false],
  ];

  const TIPOS_DOC = [
    'Registro civil de nacimiento',
    'Registro civil de matrimonio',
    'Diploma de bachiller',
    'Acta de grado',
    'Certificado de notas',
    'Certificado de antecedentes judiciales',
    'Certificado de existencia y representación legal',
    'Certificado de origen',
    'Factura comercial',
    'Documento notarial',
  ];

  const TIPOS_SOLICITUD = {
    digitalizado: 'Documentos digitalizados',
    electronico: 'Documentos electrónicos con firma digital',
  };

  // Datos de tarjeta de ejemplo para pruebas de interfaz.
  const TARJETA_EJEMPLO = {
    titular: 'ESTUDIANTE DE PRUEBA',
    numero: '4111 1111 1111 1111',
    venc: '12/30',
    cvv: '123',
  };

  const TOTAL_PASOS = 6;

  // Contenido de las ventanas emergentes.
  const MODALES = {
    requisitos: {
      titulo: 'Requisitos',
      html: `<p>Antes de empezar, ten listo:</p>
        <ul>
          <li>El documento <strong>escaneado en PDF</strong> (máximo ${MAX_MB} MB), que se lea bien, con sellos y firmas.</li>
          <li>Que la firma de quien firmó el documento esté <strong>registrada</strong> ante la Cancillería.</li>
          <li>Un <strong>correo electrónico</strong> que uses y recuerdes.</li>
          <li>Saber a qué <strong>país</strong> vas a llevar el documento.</li>
          <li>Un medio de <strong>pago en línea</strong>.</li>
        </ul>`,
    },
    pais: {
      titulo: 'País destino documento',
      html: `<p>Selecciona el país donde vas a <strong>presentar</strong> el documento.</p>
        <ul>
          <li>Si el país hace parte del <strong>Convenio de La Haya</strong>, el trámite es <strong>Apostilla</strong>.</li>
          <li>Si no hace parte, el trámite es <strong>Legalización</strong>.</li>
        </ul>`,
    },
    consulta: {
      titulo: 'Enlace de consulta',
      html: `<p>En esta dirección escribes tu <strong>correo</strong> y el <strong>número de solicitud</strong> para consultar el estado de tu trámite.</p>`,
    },
    politica: {
      titulo: 'Política de datos personales',
      html: `<p>Es el documento donde la entidad explica <strong>qué hace con tus datos</strong>, cómo los cuida y cómo puedes pedir que los corrijan.</p>
        <p>Siempre es buena idea leerla antes de aceptar. 🔒</p>
        <p class="pequena">Este enlace está desactivado.</p>`,
    },
  };

  // ================== Utilidades ==================

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reducirMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const comportamiento = () => (reducirMovimiento() ? 'auto' : 'smooth');

  const esHaya = Object.fromEntries(PAISES);
  const tramiteDe = (pais) => (esHaya[pais] ? 'Apostilla' : 'Legalización');
  const precioDe = (tramite) => PRECIOS[tramite] || 0;
  const formatoCOP = (n) => `$${n.toLocaleString('es-CO')}`;

  function formatoTamano(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }

  function marcarError(field, msg) {
    field.classList.add('invalido');
    if (msg) $('.error-msg', field).textContent = msg;
  }
  const limpiarError = (field) => field.classList.remove('invalido');

  function enfocarPrimerError() {
    const field = $(`#paso-${estado.paso} .invalido`);
    if (!field) return;
    field.scrollIntoView({ behavior: comportamiento(), block: 'center' });
    const ctrl = $('select, input:not([type=file]), .file-btn', field);
    if (ctrl && ctrl.focus) ctrl.focus({ preventScroll: true });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('visible'), 2400);
  }

  const modal = $('#modal');
  function abrirModal(clave) {
    const m = MODALES[clave];
    if (!m) return;
    $('#modal-titulo').textContent = m.titulo;
    $('#modal-body').innerHTML = m.html;
    modal.showModal();
  }
  function abrirModalTexto(titulo, html) {
    $('#modal-titulo').textContent = titulo;
    $('#modal-body').innerHTML = html;
    modal.showModal();
  }
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-cerrar]')) modal.close();
  });

  // Verificación visual al pulsar un botón.
  function verificando(btn, ms = 700, texto = 'Verificando…') {
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('cargando');
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span>${texto}`;
    return new Promise((resolve) => setTimeout(() => {
      btn.disabled = false;
      btn.classList.remove('cargando');
      btn.innerHTML = original;
      resolve();
    }, ms));
  }

  // Crea un PDF pequeño para adjuntar si no se selecciona archivo.
  function crearPdfEjemplo() {
    const contenido = 'BT /F1 22 Tf 72 700 Td (Documento de solicitud) Tj 0 -32 Td /F1 14 Tf (Solicitud de Apostilla / Legalizacion) Tj ET';
    const objetos = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ];
    let pdf = '%PDF-1.4\n';
    const posiciones = objetos.map((obj, i) => {
      const pos = pdf.length;
      pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
      return pos;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    pdf += posiciones.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new File([pdf], 'documento_ejemplo.pdf', { type: 'application/pdf' });
  }

  // ================== Estado ==================

  const estado = { paso: 1, tipoSolicitud: '', correo: '', docs: [], archivo: null };

  // ================== Inicialización ==================

  $$('.page-sub').forEach((el) => { el.textContent = SUBTITULO; });

  const selPais = $('#pais');
  PAISES.slice()
    .sort((a, b) => a[0].localeCompare(b[0], 'es'))
    .forEach(([nombre]) => selPais.add(new Option(nombre.toUpperCase(), nombre)));

  const selTipoDoc = $('#tipo-doc');
  TIPOS_DOC.forEach((t) => selTipoDoc.add(new Option(t.toUpperCase(), t)));

  // Enlaces y botones que abren ventanas emergentes / navegan atrás.
  document.addEventListener('click', (e) => {
    const disparador = e.target.closest('[data-modal]');
    if (disparador) {
      e.preventDefault();
      abrirModal(disparador.dataset.modal);
    }
    const volver = e.target.closest('[data-ir]');
    if (volver) irPaso(Number(volver.dataset.ir));
  });

  // ================== Navegación ==================

  function irPaso(n) {
    estado.paso = n;
    $$('.paso').forEach((s) => { s.hidden = Number(s.dataset.paso) !== n; });
    window.scrollTo({ top: 0, behavior: comportamiento() });
    $(`#paso-${n} .page-title`).focus({ preventScroll: true });
  }

  // ================== Paso 1 ==================

  const selTipoSolicitud = $('#tipo-solicitud');
  const consent = $('#consent');
  selTipoSolicitud.addEventListener('change', () => limpiarError($('#f-tipo-solicitud')));
  consent.addEventListener('change', () => limpiarError($('#f-consent')));

  $('#btn-p1').addEventListener('click', async (e) => {
    let ok = true;
    if (!selTipoSolicitud.value) { marcarError($('#f-tipo-solicitud')); ok = false; }
    if (!consent.checked) { marcarError($('#f-consent')); ok = false; }
    if (!ok) { enfocarPrimerError(); return; }

    estado.tipoSolicitud = selTipoSolicitud.value;
    actualizarTextoCarga();
    await verificando(e.currentTarget);
    irPaso(2);
  });

  // ================== Paso 2 ==================

  const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const inCorreo = $('#correo');
  const inCorreo2 = $('#correo2');

  [inCorreo, inCorreo2].forEach((inp) => {
    inp.addEventListener('input', () => limpiarError(inp.closest('.field')));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-p2').click(); });
  });

  $('#btn-p2').addEventListener('click', async (e) => {
    const c1 = inCorreo.value.trim().toLowerCase();
    const c2 = inCorreo2.value.trim().toLowerCase();
    let ok = true;

    if (!c1) { marcarError($('#f-correo'), 'Ingrese su correo electrónico.'); ok = false; }
    else if (!RE_CORREO.test(c1)) {
      marcarError($('#f-correo'), 'El correo no es válido. Debe tener una @ y un punto, por ejemplo: nombre@correo.com');
      ok = false;
    }

    if (!c2) { marcarError($('#f-correo2'), 'Confirme su correo electrónico.'); ok = false; }
    else if (c1 && c1 !== c2) {
      marcarError($('#f-correo2'), 'Los correos no coinciden. Escríbalos exactamente igual.');
      ok = false;
    }

    if (!ok) { enfocarPrimerError(); return; }

    estado.correo = c1;
    await verificando(e.currentTarget);
    irPaso(3);
  });

  // ================== Paso 3 ==================

  function actualizarTextoCarga() {
    const tipo = estado.tipoSolicitud === 'electronico'
      ? 'el documento electrónico con firma digital que va a apostillar o legalizar'
      : 'el documento que va a apostillar o legalizar digitalizado';
    $('#texto-carga').textContent =
      `Adjunte ${tipo} en formato pdf con tamaño máximo de ${MAX_MB} Megabyte (MB). ` +
      'El documento digitalizado debe ser completamente legible incluyendo los sellos y las firmas.';
  }
  actualizarTextoCarga();

  function actualizarTramite() {
    const pais = selPais.value;
    const valor = $('#tramite-valor');
    const nota = $('#tramite-nota');
    if (!pais) { valor.textContent = ''; nota.textContent = ''; return; }
    const tramite = tramiteDe(pais);
    valor.textContent = tramite.toUpperCase();
    nota.textContent = (esHaya[pais]
      ? `${pais} hace parte del Convenio de La Haya, por eso el trámite es Apostilla.`
      : `${pais} no hace parte del Convenio de La Haya, por eso el trámite es Legalización.`)
      + ` Valor 2026: ${formatoCOP(precioDe(tramite))}.`;
  }

  selPais.addEventListener('change', () => { limpiarError($('#f-pais')); actualizarTramite(); });
  selTipoDoc.addEventListener('change', () => limpiarError($('#f-tipo-doc')));

  const inArchivo = $('#archivo');
  const btnAgregar = $('#btn-agregar');

  function validarArchivo(f) {
    if (!/\.pdf$/i.test(f.name)) return `"${f.name}" no es un PDF. El archivo debe estar en formato pdf.`;
    if (f.size === 0) return 'El archivo está vacío.';
    if (f.size > MAX_MB * 1024 * 1024) {
      return `El archivo pesa ${formatoTamano(f.size)}. El tamaño máximo permitido es ${MAX_MB} MB.`;
    }
    return '';
  }

  function seleccionarArchivo(f) {
    const field = $('#f-archivo');
    limpiarError(field);
    if (f) {
      const error = validarArchivo(f);
      if (error) {
        marcarError(field, error);
        f = null;
      }
    }
    estado.archivo = f;
    $('#file-name').textContent = f ? `${f.name} (${formatoTamano(f.size)})` : 'ningún archivo seleccionado';
    $('#file-pill').classList.toggle('con-archivo', Boolean(f));
    btnAgregar.disabled = !f;
  }

  inArchivo.addEventListener('change', () => {
    seleccionarArchivo(inArchivo.files[0] || null);
    inArchivo.value = '';
  });

  $('#btn-ejemplo').addEventListener('click', () => {
    seleccionarArchivo(crearPdfEjemplo());
    toast('📄 Se cargó un PDF de ejemplo');
    $('#f-archivo').scrollIntoView({ behavior: comportamiento(), block: 'center' });
  });

  btnAgregar.addEventListener('click', () => {
    let ok = true;
    if (!selPais.value) { marcarError($('#f-pais')); ok = false; }
    if (!selTipoDoc.value) { marcarError($('#f-tipo-doc')); ok = false; }
    if (!estado.archivo) { marcarError($('#f-archivo'), 'Seleccione el archivo PDF.'); ok = false; }
    if (!ok) { enfocarPrimerError(); return; }

    if (estado.docs.length >= MAX_DOCS) {
      abrirModalTexto('Límite de documentos', `<p>Puede agregar máximo <strong>${MAX_DOCS}</strong> documentos por solicitud.</p>`);
      return;
    }

    const tramite = tramiteDe(selPais.value);
    estado.docs.push({
      pais: selPais.value,
      tramite,
      precio: precioDe(tramite),
      tipo: selTipoDoc.value,
      archivo: estado.archivo,
      url: URL.createObjectURL(estado.archivo),
    });

    selTipoDoc.value = '';
    seleccionarArchivo(null);
    renderDocs();
    toast('✔ Documento agregado');
    $('#docs-wrap').scrollIntoView({ behavior: comportamiento(), block: 'start' });
  });

  function filaDoc(doc, i, { conEliminar = false } = {}) {
    const tr = document.createElement('tr');
    [
      ['#', String(i + 1)],
      ['Tipo documento', doc.tipo.toUpperCase()],
      ['País destino', doc.pais.toUpperCase()],
      ['Trámite', doc.tramite.toUpperCase()],
    ].forEach(([etiqueta, valor]) => {
      const td = document.createElement('td');
      td.dataset.label = etiqueta;
      td.textContent = valor;
      tr.appendChild(td);
    });

    const tdValor = document.createElement('td');
    tdValor.dataset.label = 'Valor';
    tdValor.className = 'valor';
    tdValor.textContent = formatoCOP(doc.precio);
    tr.appendChild(tdValor);

    const tdArchivo = document.createElement('td');
    tdArchivo.dataset.label = 'Archivo';
    const enlace = document.createElement('a');
    enlace.href = doc.url;
    enlace.target = '_blank';
    enlace.rel = 'noopener';
    enlace.textContent = doc.archivo.name;
    const peso = document.createElement('span');
    peso.className = 'peso';
    peso.textContent = ` (${formatoTamano(doc.archivo.size)})`;
    tdArchivo.append(enlace, peso);
    tr.appendChild(tdArchivo);

    if (conEliminar) {
      const td = document.createElement('td');
      td.dataset.label = '';
      const btn = document.createElement('button');
      btn.className = 'btn-eliminar';
      btn.textContent = 'Eliminar';
      btn.addEventListener('click', () => {
        URL.revokeObjectURL(doc.url);
        estado.docs.splice(estado.docs.indexOf(doc), 1);
        renderDocs();
        toast('Documento eliminado');
      });
      td.appendChild(btn);
      tr.appendChild(td);
    }
    return tr;
  }

  function renderDocs() {
    const body = $('#docs-body');
    body.replaceChildren(...estado.docs.map((d, i) => filaDoc(d, i, { conEliminar: true })));
    const hay = estado.docs.length > 0;
    $('#docs-wrap').hidden = !hay;
    $('#btn-p3').hidden = !hay;
  }

  function totalSolicitud() {
    return estado.docs.reduce((s, d) => s + d.precio, 0);
  }

  function contarPorTramite() {
    const c = {};
    estado.docs.forEach((d) => { c[d.tramite] = (c[d.tramite] || 0) + 1; });
    return c;
  }

  $('#btn-p3').addEventListener('click', async (e) => {
    if (estado.archivo) {
      abrirModalTexto('¿Olvidaste pulsar Agregar?',
        '<p>Tienes un archivo seleccionado que todavía <strong>no has agregado</strong>.</p>' +
        '<p>Pulsa <strong>Agregar</strong> para incluirlo, o quítalo antes de continuar.</p>');
      return;
    }
    await verificando(e.currentTarget, 500);
    renderResumen();
    irPaso(4);
  });

  // ================== Paso 4: Resumen ==================

  function renderResumen() {
    $('#r-correo').textContent = estado.correo;
    $('#r-tipo').textContent = TIPOS_SOLICITUD[estado.tipoSolicitud] || '';
    const n = estado.docs.length;
    $('#r-cantidad').textContent = `${n} ${n === 1 ? 'documento' : 'documentos'}`;
    $('#resumen-body').replaceChildren(...estado.docs.map((d, i) => filaDoc(d, i)));

    const conteo = contarPorTramite();
    const lineas = Object.keys(conteo).map((t) =>
      `<div class="linea"><span>${t} × ${conteo[t]} (${formatoCOP(precioDe(t))} c/u)</span><span>${formatoCOP(precioDe(t) * conteo[t])}</span></div>`
    ).join('');
    $('#total-box').innerHTML = lineas +
      `<div class="linea total"><span>Total a pagar</span><span>${formatoCOP(totalSolicitud())}</span></div>`;
  }

  $('#btn-pagar-ir').addEventListener('click', async (e) => {
    await verificando(e.currentTarget, 400, 'Redirigiendo a pasarela segura…');
    const conteo = contarPorTramite();
    const resumenSub = Object.keys(conteo).map((t) => `${conteo[t]} ${t}${conteo[t] > 1 ? 's' : ''}`).join(' · ');
    localStorage.setItem('tramite_pago', JSON.stringify({
      tramite: 'Apostilla y Legalización',
      subtipo: resumenSub || 'Documentos para trámite',
      correo: estado.correo,
      total: totalSolicitud(),
      docs: estado.docs.map(d => ({ nombre: d.nombre, tipo: d.tipo, pais: d.pais }))
    }));
    window.location.href = 'pay.html?tramite=apostilla';
  });

  // ================== Paso 5: Pago ==================

  const inTitular = $('#titular');
  const inNumero = $('#num-tarjeta');
  const inVenc = $('#venc');
  const inCvv = $('#cvv');

  function renderPago() {
    const total = totalSolicitud();
    $('#pago-monto').textContent = formatoCOP(total);
    const conteo = contarPorTramite();
    $('#pago-desglose').textContent = 'Incluye: ' + Object.keys(conteo)
      .map((t) => `${conteo[t]} ${t}${conteo[t] > 1 ? 's' : ''}`).join(' · ');
    $('#btn-pagar').textContent = `Pagar ${formatoCOP(total)}`;
  }

  // Formateo automático mientras se escribe.
  inNumero.addEventListener('input', () => {
    const d = inNumero.value.replace(/\D/g, '').slice(0, 19);
    inNumero.value = d.replace(/(.{4})/g, '$1 ').trim();
    limpiarError($('#f-numero'));
  });
  inVenc.addEventListener('input', () => {
    let d = inVenc.value.replace(/\D/g, '').slice(0, 4);
    if (d.length >= 3) d = `${d.slice(0, 2)}/${d.slice(2)}`;
    inVenc.value = d;
    limpiarError($('#f-venc'));
  });
  inCvv.addEventListener('input', () => {
    inCvv.value = inCvv.value.replace(/\D/g, '').slice(0, 4);
    limpiarError($('#f-cvv'));
  });
  inTitular.addEventListener('input', () => limpiarError($('#f-titular')));

  $('#btn-tarjeta-ejemplo').addEventListener('click', () => {
    inTitular.value = TARJETA_EJEMPLO.titular;
    inNumero.value = TARJETA_EJEMPLO.numero;
    inVenc.value = TARJETA_EJEMPLO.venc;
    inCvv.value = TARJETA_EJEMPLO.cvv;
    [$('#f-titular'), $('#f-numero'), $('#f-venc'), $('#f-cvv')].forEach(limpiarError);
    toast('💳 Se cargó la tarjeta de ejemplo');
  });

  // Algoritmo de Luhn: así se comprueba si un número de tarjeta "tiene buena forma".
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
    const anio = 2000 + Number(m[2]);
    if (mes < 1 || mes > 12) return false;
    const fin = new Date(anio, mes, 1); // primer día del mes siguiente
    return fin > new Date();
  }

  $('#btn-pagar').addEventListener('click', async (e) => {
    let ok = true;

    if (!inTitular.value.trim()) { marcarError($('#f-titular'), 'Escriba el nombre del titular.'); ok = false; }

    const num = inNumero.value.replace(/\D/g, '');
    if (!num) { marcarError($('#f-numero'), 'Escriba el número de la tarjeta.'); ok = false; }
    else if (!luhnValido(num)) { marcarError($('#f-numero'), 'El número de tarjeta no es válido.'); ok = false; }

    if (!inVenc.value) { marcarError($('#f-venc'), 'Escriba el vencimiento.'); ok = false; }
    else if (!vencimientoValido(inVenc.value)) { marcarError($('#f-venc'), 'Fecha no válida. Formato MM/AA y sin estar vencida.'); ok = false; }

    if (!/^\d{3,4}$/.test(inCvv.value)) { marcarError($('#f-cvv'), 'El CVV son los 3 dígitos del reverso.'); ok = false; }

    if (!ok) { enfocarPrimerError(); return; }

    await verificando(e.currentTarget, 1300, 'Procesando pago…');
    renderConfirmacion(num);
    irPaso(6);
    confeti();
  });

  // ================== Paso 6: Confirmación ==================

  function renderConfirmacion(num) {
    const numero = `SOL-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;
    const fecha = new Date().toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
    const n = estado.docs.length;
    const auth = String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
    const ultimos = num.slice(-4);
    $('#c-numero').textContent = numero;
    $('#c-detalle').textContent =
      `${fecha} · ${n} ${n === 1 ? 'documento' : 'documentos'} · ${estado.correo}`;
    $('#c-pago').textContent =
      `Pago aprobado: ${formatoCOP(totalSolicitud())} · tarjeta ****${ultimos} · aut. ${auth}`;
  }

  $('#btn-nuevo').addEventListener('click', reiniciar);
  $('#btn-imprimir').addEventListener('click', () => window.print());

  function confeti() {
    if (reducirMovimiento()) return;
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

  // ================== Reinicio ==================

  function reiniciar() {
    limpiarCampos();
    irPaso(1);
  }

  // Deja todos los campos vacíos (también evita que el navegador
  // restaure valores viejos al recargar la página).
  function limpiarCampos() {
    estado.docs.forEach((d) => URL.revokeObjectURL(d.url));
    Object.assign(estado, { tipoSolicitud: '', correo: '', docs: [], archivo: null });
    selTipoSolicitud.value = '';
    consent.checked = false;
    inCorreo.value = '';
    inCorreo2.value = '';
    selPais.value = '';
    selTipoDoc.value = '';
    [inTitular, inNumero, inVenc, inCvv].forEach((i) => { i.value = ''; });
    $('#cuotas').value = '1';
    actualizarTramite();
    actualizarTextoCarga();
    seleccionarArchivo(null);
    renderDocs();
    $$('.invalido').forEach(limpiarError);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.open) modal.close();
  });

  limpiarCampos();
  addEventListener('pageshow', (e) => { if (e.persisted) reiniciar(); });
})();
