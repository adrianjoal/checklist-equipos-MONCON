/* Control de Equipos – Checklist de uso con fotos y firma  (Firebase Auth + Realtime Database) */
(function () {
'use strict';
const OPT = window.APP_OPCIONES || {};
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (ts) => ts ? new Date(ts).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '-';
const hoy0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

/* ---------- Catálogos ---------- */
const TIPOS = { vibraciones: 'Vibraciones mecánicas', termografia: 'Termografía', end: 'Ensayos no destructivos', lubricantes: 'Lubricantes', informatica: 'Computador / pantalla / TV', mobiliario: 'Mobiliario y sala', otro: 'Otro' };
const FAENAS = { colorados: 'Mina Los Colorados', pellets: 'Planta de Pellets' };
const ROLES = { invitado: 'Invitado', intermedio: 'Intermedio', manager: 'Manager' };
const ESTADOS = { operativo: ['Operativo', 'p-op'], observaciones: ['Operativo con observaciones', 'p-obs'], fuera: ['Fuera de servicio', 'p-fs'] };

// fase: 'ambas' | 'antes' | 'despues'   crit: ítem crítico para la seguridad
const COMUNES = [
  { id: 'fis', t: 'Sin golpes ni daños visibles en carcasa / pantalla', fase: 'ambas' },
  { id: 'bat', t: 'Batería con carga suficiente y cargador disponible', fase: 'ambas' },
  { id: 'cab', t: 'Cables, conectores y sensores sin cortes ni desgaste', fase: 'ambas' },
  { id: 'acc', t: 'Accesorios completos según inventario / maletín', fase: 'ambas' },
  { id: 'cal', t: 'Certificado de calibración vigente', fase: 'antes', crit: true },
  { id: 'lim', t: 'Equipo limpio y guardado en su maletín', fase: 'despues' },
  { id: 'dat', t: 'Datos / mediciones respaldados', fase: 'despues' },
  { id: 'nov', t: 'Novedades o fallas informadas al supervisor', fase: 'despues' }
];
const ESPECIFICOS = {
  vibraciones: [
    { id: 'v1', t: 'Acelerómetro y base magnética sin daño ni suciedad', fase: 'ambas', crit: true },
    { id: 'v2', t: 'Cable coaxial sin cortes; conectores firmes', fase: 'ambas' },
    { id: 'v3', t: 'Tacómetro / cinta reflectante disponible', fase: 'antes' },
    { id: 'v4', t: 'Colector de datos enciende y reconoce sensor', fase: 'antes', crit: true }
  ],
  termografia: [
    { id: 't1', t: 'Lente limpio, sin rayas ni humedad', fase: 'ambas', crit: true },
    { id: 't2', t: 'Tarjeta de memoria con espacio disponible', fase: 'antes' },
    { id: 't3', t: 'Parámetros (emisividad, temp. reflejada) configurados', fase: 'antes' },
    { id: 't4', t: 'Tapa de lente colocada para el transporte', fase: 'despues' }
  ],
  end: [
    { id: 'e1', t: 'Transductor / sonda sin desgaste ni daño', fase: 'ambas', crit: true },
    { id: 'e2', t: 'Bloque patrón y acoplante disponibles', fase: 'antes' },
    { id: 'e3', t: 'Verificación con patrón dentro de tolerancia', fase: 'antes', crit: true }
  ],
  lubricantes: [
    { id: 'l1', t: 'Bomba de extracción operativa, sin fugas', fase: 'ambas', crit: true },
    { id: 'l2', t: 'Mangueras limpias, sin contaminación cruzada', fase: 'ambas' },
    { id: 'l3', t: 'Botellas de muestra limpias y rotuladas', fase: 'antes' },
    { id: 'l4', t: 'Muestras identificadas y selladas', fase: 'despues' }
  ],
  informatica: [
    { id: 'i1', t: 'Equipo enciende y software de monitoreo abre sin errores', fase: 'ambas' },
    { id: 'i2', t: 'Antivirus / respaldo al día', fase: 'antes' }
  ],
  mobiliario: [
    { id: 'm1', t: 'Sin daños, estable y en su lugar', fase: 'ambas' },
    { id: 'm2', t: 'Limpio y ordenado, sin objetos ajenos', fase: 'ambas' }
  ],
  otro: []
};
const OFICINA = { informatica: ['fis', 'cab'], mobiliario: [] };
const itemsPara = (tipo, fase) => (OFICINA[tipo] ? COMUNES.filter(c => OFICINA[tipo].includes(c.id)) : COMUNES).concat(ESPECIFICOS[tipo] || []).filter(i => i.fase === 'ambas' || i.fase === fase);

const ACTIVOS_INVENTARIO = {"inv_1406330000": {"nombre": "Colector de datos / Analizador de vibraciones CSI2130", "codigo": "1406330000", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "CSI2130", "uso": "Monitoreo de vibraciones", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_1253660000": {"nombre": "Colector de datos / Analizador de vibraciones CSI2130", "codigo": "1253660000", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "CSI2130", "uso": "Monitoreo de vibraciones", "estadoInv": "F/S por batería y pantalla", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_b21401248449": {"nombre": "Colector de datos / Analizador de vibraciones CSI2140", "codigo": "B21401248449", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "CSI2140", "uso": "Monitoreo de vibraciones", "estadoInv": "Operativo, a la espera de instalación de software", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_ea7241477": {"nombre": "Cámara termográfica infrarroja Hikmicro G31", "codigo": "EA7241477", "tipo": "termografia", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Hikmicro G31", "uso": "Monitoreo de termografía", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_jp55081807": {"nombre": "Cámara termográfica infrarroja Keysight U5855A", "codigo": "JP55081807", "tipo": "termografia", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Keysight U5855A", "uso": "Monitoreo de termografía", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_2601284": {"nombre": "Equipo portátil de terreno SKF Quick Collect", "codigo": "2601284", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "SKF Quick Collect", "uso": "Monitoreo de vibraciones", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_66740252ws": {"nombre": "Pirómetro infrarrojo Fluke 561", "codigo": "66740252WS", "tipo": "termografia", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 561", "uso": "Monitoreo de temperatura", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_66740371ws": {"nombre": "Pirómetro infrarrojo Fluke 561", "codigo": "66740371WS", "tipo": "termografia", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 561", "uso": "Monitoreo de temperatura", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_5472028": {"nombre": "Estroboscopio Fluke 820-2", "codigo": "5472028", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 820-2", "uso": "Medición de rpm", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_59350052": {"nombre": "Equipo portátil de terreno Fluke 805 FC", "codigo": "59350052", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 805 FC", "uso": "Monitoreo de vibraciones", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_67410008": {"nombre": "Equipo portátil de terreno Fluke 805 FC", "codigo": "67410008", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 805 FC", "uso": "Monitoreo de vibraciones", "estadoInv": "F/S", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_62090026": {"nombre": "Equipo portátil de terreno Fluke 805 FC", "codigo": "62090026", "tipo": "vibraciones", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Fluke 805 FC", "uso": "Monitoreo de vibraciones", "estadoInv": "F/S", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_szqx0364840721": {"nombre": "Boroscopio RIDGID micro CA-350", "codigo": "SZQX0364840721", "tipo": "end", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "RIDGID micro CA-350", "uso": "Boroscopia", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_080034103": {"nombre": "Ultrasonido Olympus Epoch LTC", "codigo": "080034103", "tipo": "end", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Olympus Epoch LTC", "uso": "Ultrasonido", "estadoInv": "Operativo", "responsable": "Personal CPF V&T", "cantidad": 1, "activo": true}, "inv_est1_pc": {"nombre": "PC Estación de Trabajo 1", "codigo": "EST1-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Lenovo ThinkCentre neo 30s gen 5", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est1_tv": {"nombre": "TV Estación de Trabajo 1", "codigo": "EST1-TV", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Samsung UN55U800FG", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est1_pant": {"nombre": "2 pantallas Estación de Trabajo 1", "codigo": "EST1-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2425H", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 2, "activo": true}, "inv_est2_pc": {"nombre": "PC Estación de Trabajo 2", "codigo": "EST2-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Lenovo ThinkCentre neo 30s gen 5", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est2_tv": {"nombre": "TV Estación de Trabajo 2", "codigo": "EST2-TV", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Samsung UN55U800FG", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est2_pant": {"nombre": "2 pantallas Estación de Trabajo 2", "codigo": "EST2-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2425H", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 2, "activo": true}, "inv_est3_pc": {"nombre": "PC Estación de Trabajo 3", "codigo": "EST3-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Lenovo ThinkCentre neo 30s gen 5", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est3_tv": {"nombre": "TV Estación de Trabajo 3", "codigo": "EST3-TV", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Samsung UN55U800FG", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est3_pant": {"nombre": "2 pantallas Estación de Trabajo 3", "codigo": "EST3-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2425H", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 2, "activo": true}, "inv_est4_pc": {"nombre": "PC Estación de Trabajo 4", "codigo": "EST4-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Lenovo ThinkCentre neo 30s gen 5", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est4_tv": {"nombre": "TV Estación de Trabajo 4", "codigo": "EST4-TV", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Samsung UN55U800FG", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_est4_pant": {"nombre": "2 pantallas Estación de Trabajo 4", "codigo": "EST4-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2425H", "uso": "Monitoreo online", "estadoInv": "Operativo", "responsable": "", "cantidad": 2, "activo": true}, "inv_esc1_pc": {"nombre": "PC escritorio 1", "codigo": "ESC1-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "DELL OptiPlex SFF Plus 7010", "uso": "Resúmenes y análisis", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc1_pant": {"nombre": "Pantalla escritorio 1", "codigo": "ESC1-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "E170SB", "uso": "Resúmenes y análisis", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc2_pc": {"nombre": "PC escritorio 2", "codigo": "ESC2-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "DELL OptiPlex SFF Plus 7010", "uso": "Resúmenes y análisis", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc2_pant": {"nombre": "Pantalla escritorio 2", "codigo": "ESC2-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2422H", "uso": "Resúmenes y análisis", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc3_pc": {"nombre": "PC escritorio 3", "codigo": "ESC3-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Dell Slim ECS1250", "uso": "Control", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc3_pant_a": {"nombre": "Pantalla escritorio 3 (P2425H)", "codigo": "ESC3-PANT-A", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2425H", "uso": "Control", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_esc3_pant_b": {"nombre": "Pantalla escritorio 3 (P2422H)", "codigo": "ESC3-PANT-B", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2422H", "uso": "Control", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_ams_pc": {"nombre": "PC Software AMS Suite 2130", "codigo": "AMS-PC", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "DELL OptiPlex 760", "uso": "Análisis", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_sup_pant": {"nombre": "Pantalla Supervisor", "codigo": "SUP-PANT", "tipo": "informatica", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "P2422H", "uso": "Supervisión", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_gav": {"nombre": "Gaveta de herramientas negra", "codigo": "MOB-GAV", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Buddy Elora", "uso": "Guardar herramientas de precisión", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_agua": {"nombre": "Dispensador de agua", "codigo": "MOB-AGUA", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Marca genérica", "uso": "Agua", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_est": {"nombre": "Estantes metálicos", "codigo": "MOB-EST", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Tecnoplus", "uso": "Guardar herramientas y equipos", "estadoInv": "Operativo", "responsable": "", "cantidad": 4, "activo": true}, "inv_mob_esttrab": {"nombre": "Estaciones de trabajo con motor eléctrico 150 x 110 cm", "codigo": "MOB-ESTTRAB", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "", "uso": "Estaciones de trabajo", "estadoInv": "Operativo", "responsable": "", "cantidad": 4, "activo": true}, "inv_mob_escr": {"nombre": "Escritorios 160 x 70 cm", "codigo": "MOB-ESCR", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "", "uso": "Escritorios de trabajo", "estadoInv": "Operativo", "responsable": "", "cantidad": 5, "activo": true}, "inv_mob_mesa": {"nombre": "Mesa de reunión 240 x 110 cm", "codigo": "MOB-MESA", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "", "uso": "Mesa de reunión", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_escl": {"nombre": "Escritorios en L 160 x 140 x 70 cm", "codigo": "MOB-ESCL", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "", "uso": "Supervisión CPF y BELRAY", "estadoInv": "Operativo", "responsable": "", "cantidad": 3, "activo": true}, "inv_mob_sillon": {"nombre": "Sillón 185 x 65", "codigo": "MOB-SILLON", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "", "uso": "Zona de descanso", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_vel": {"nombre": "Velador blanco 3 cajones", "codigo": "MOB-VEL", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Sin modelo", "uso": "Escritorio supervisor", "estadoInv": "Operativo", "responsable": "", "cantidad": 1, "activo": true}, "inv_mob_sillas": {"nombre": "Sillas de escritorio", "codigo": "MOB-SILLAS", "tipo": "mobiliario", "ubicacion": "Sala de monitoreo – Mina Los Colorados", "marca": "Sin modelo", "uso": "Sillas de escritorio", "estadoInv": "Operativo", "responsable": "", "cantidad": 18, "activo": true}};

/* ---------- Firebase ---------- */
const cfg = window.FIREBASE_CONFIG || {};
if (cfg.projectId && !cfg.databaseURL) cfg.databaseURL = 'https://' + cfg.projectId + '-default-rtdb.firebaseio.com';
const configurado = cfg.apiKey && !/PEGA_AQUI/.test(cfg.apiKey) && !/TU-PROYECTO/.test(cfg.databaseURL || '');
let auth, db, secApp;
const S = { user: null, perfil: null, registrando: false, tab: null, activos: {}, registros: null, usuarios: null, listeners: [] };
const esManager = () => S.perfil && S.perfil.rol === 'manager';
const esIntermedio = () => S.perfil && S.perfil.rol === 'intermedio';
const verTodo = () => esManager() || esIntermedio();   // ve registros de toda la faena
const fp = (x) => 'faenas/' + S.faena + '/' + x;     // ruta dentro de la faena activa
const optsFaena = (sel, conTodas) => Object.entries(FAENAS).map(([k, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${n}</option>`).join('') + (conTodas ? `<option value="todas" ${sel === 'todas' ? 'selected' : ''}>Todas las faenas</option>` : '');
const emailDe = (u) => u + '@' + (OPT.dominioInterno || 'checklist-equipos.app');
const normUser = (u) => String(u || '').trim().toLowerCase();
const userOk = (u) => /^[a-z0-9._-]{3,30}$/.test(u);

function toast(msg, ms) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 3200); }
function errTxt(e) {
  const c = (e && e.code) || '';
  const m = { 'auth/invalid-credential': 'Usuario o clave incorrectos.', 'auth/wrong-password': 'Usuario o clave incorrectos.', 'auth/user-not-found': 'Usuario o clave incorrectos.', 'auth/email-already-in-use': 'Ese nombre de usuario ya existe.', 'auth/weak-password': 'La clave debe tener al menos 6 caracteres.', 'auth/network-request-failed': 'Sin conexión a internet.', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.', 'auth/operation-not-allowed': 'Activa "Correo/contraseña" en Firebase Authentication.', 'PERMISSION_DENIED': 'Sin permisos (revisa las reglas de la base de datos).' };
  if ((c === 'PERMISSION_DENIED' || /permission_denied/i.test((e && e.message) || '')) && S.perfil) return 'Sin permisos. Diagnóstico → usuario: ' + S.perfil.username + ' · rol: ' + S.perfil.rol + ' · faena: ' + S.perfil.faena + ' · faena activa: ' + S.faena + '. Revisa que las reglas con "faenas" estén publicadas y que estos valores sean exactos.';
  return m[c] || (e && e.message) || 'Error inesperado.';
}

/* ---------- Pantalla de acceso ---------- */
function showOnly(id) { if (window.Fondo) Fondo.modo(id === 'app' ? 'claro' : 'oscuro'); ['boot', 'auth', 'app'].forEach(x => $('#' + x).classList.toggle('hide', x !== id)); }
function logoHtml() { return `<div class="logo"><img src="logo.png" alt="CPF Ingeniería Ltda" style="width:210px;max-width:70%;height:auto"><h1>${esc(OPT.tituloApp || 'Control de Equipos')}</h1><div></div></div>`; }

function pantallaSetup() {
  const a = $('#auth'); showOnly('auth');
  a.innerHTML = logoHtml() + `<div class="card"><h3>Falta configurar Firebase</h3><p>Abre <b>firebase-config.js</b> y pega los datos de tu proyecto (ver LEEME.md, paso 2).</p></div>`;
}
function pantallaLogin(msg, tipo) {
  const a = $('#auth'); showOnly('auth');
  a.innerHTML = logoHtml() + `<div class="card"><h3>Ingresar</h3>
    ${msg ? `<div class="msg ${tipo || 'err'}">${esc(msg)}</div>` : ''}
    <label class="f">Usuario</label><input type="text" id="lUser" autocomplete="username" autocapitalize="none" autocorrect="off">
    <label class="f">Clave</label><input type="password" id="lPass" autocomplete="current-password">
    <p></p><button class="btn full" id="lGo">Ingresar</button>
    ${OPT.permitirAutoRegistro ? `<p class="muted" style="text-align:center">¿No tienes cuenta? <a href="#" id="lReg">Solicitar acceso</a></p>` : ''}</div>`;
  const go = async () => {
    const u = normUser($('#lUser').value), p = $('#lPass').value;
    if (!u || !p) return;
    $('#lGo').disabled = true;
    try { await auth.signInWithEmailAndPassword(emailDe(u), p); } catch (e) { pantallaLogin(errTxt(e)); }
  };
  $('#lGo').onclick = go; $('#lPass').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  if ($('#lReg')) $('#lReg').onclick = (e) => { e.preventDefault(); pantallaRegistro(); };
}
function pantallaRegistro(msg) {
  const a = $('#auth'); showOnly('auth');
  a.innerHTML = logoHtml() + `<div class="card"><h3>Solicitar acceso</h3>
    <p class="muted">Un manager debe validar tu cuenta antes de que puedas ingresar.</p>
    ${msg ? `<div class="msg err">${esc(msg)}</div>` : ''}
    <label class="f">Nombre completo</label><input type="text" id="rNom">
    <label class="f">Faena</label><select id="rFae"><option value="">— Selecciona —</option>${optsFaena('')}</select>
    <label class="f">Usuario (3-30: letras, números, . _ -)</label><input type="text" id="rUser" autocapitalize="none" autocorrect="off">
    <label class="f">Clave (mínimo 6 caracteres)</label><input type="password" id="rPass" autocomplete="new-password">
    <p></p><button class="btn full" id="rGo">Enviar solicitud</button>
    <p class="muted" style="text-align:center"><a href="#" id="rBack">Volver</a></p></div>`;
  $('#rBack').onclick = (e) => { e.preventDefault(); pantallaLogin(); };
  $('#rGo').onclick = async () => {
    const nom = $('#rNom').value.trim(), u = normUser($('#rUser').value), p = $('#rPass').value, fae = $('#rFae').value;
    if (nom.length < 3) return pantallaRegistro('Ingresa tu nombre completo.');
    if (!FAENAS[fae]) return pantallaRegistro('Selecciona tu faena.');
    if (!userOk(u)) return pantallaRegistro('Usuario no válido.');
    if (p.length < 6) return pantallaRegistro('La clave debe tener al menos 6 caracteres.');
    $('#rGo').disabled = true; S.registrando = true;
    try {
      const cr = await auth.createUserWithEmailAndPassword(emailDe(u), p);
      await db.ref('users/' + cr.user.uid).set({ username: u, nombre: nom, rol: 'invitado', faena: fae, estado: 'pendiente', creado: firebase.database.ServerValue.TIMESTAMP });
      await auth.signOut(); S.registrando = false;
      pantallaLogin('Solicitud enviada. Un manager debe validar tu cuenta.', 'ok');
    } catch (e) { S.registrando = false; try { await auth.signOut(); } catch (_) { } pantallaRegistro(errTxt(e)); }
  };
}

/* ---------- Sesión ---------- */
function limpiarListeners() { S.listeners.forEach(f => { try { f(); } catch (_) { } }); S.listeners = []; S.registros = null; S.usuarios = null; S.activos = {}; S.activosAll = {}; S.offActivos = null; }
async function onSesion(user) {
  if (S.registrando) return;
  limpiarListeners();
  if (!user) { S.user = null; S.perfil = null; return pantallaLogin(); }
  try {
    const snap = await db.ref('users/' + user.uid).get();
    const p = snap.val();
    if (!p) { await auth.signOut(); return pantallaLogin('Tu cuenta no está registrada en el sistema.'); }
    if (p.estado === 'pendiente') { await auth.signOut(); return pantallaLogin('Tu cuenta está pendiente de validación por un manager.', 'inf'); }
    if (p.estado !== 'activo') { await auth.signOut(); return pantallaLogin('Tu cuenta está bloqueada. Contacta a un manager.'); }
    if (!FAENAS[p.faena] && p.faena !== 'todas') { await auth.signOut(); return pantallaLogin('Tu cuenta no tiene faena asignada. Pide a un manager que te la asigne.'); }
    S.user = user; S.perfil = Object.assign({ uid: user.uid }, p);
    S.faena = p.faena === 'todas' ? (FAENAS[localStorage.getItem('ce_faena')] ? localStorage.getItem('ce_faena') : 'colorados') : p.faena;
    iniciarApp();
  } catch (e) { await auth.signOut().catch(() => { }); pantallaLogin(errTxt(e)); }
}

/* ---------- Shell ---------- */
function attachActivos() {
  if (S.offActivos) S.offActivos();
  const ref = db.ref(fp('activos'));
  const cb = ref.on('value', sn => { S.activosAll = sn.val() || {}; S.activos = {}; Object.entries(S.activosAll).forEach(([k, a]) => { if (!a.eliminado) S.activos[k] = a; }); if (['nuevo', 'panel', 'activos'].includes(S.tab)) render(); }, e => toast(errTxt(e)));
  S.offActivos = () => ref.off('value', cb);
}
function iniciarApp() {
  showOnly('app');
  const multi = S.perfil.faena === 'todas';
  $('#hTitulo').innerHTML = `<img src="logo.png" alt="CPF" class="hlogo">${esc(OPT.tituloApp || 'Control de Equipos')}<small>${esc(S.perfil.nombre)} · ${multi ? '' : esc(FAENAS[S.faena])}</small>`;
  const r = $('#hRol'); r.textContent = ROLES[S.perfil.rol] || 'Invitado'; r.className = 'badge' + (esManager() ? ' manager' : '');
  $('#btnSalir').onclick = () => auth.signOut();
  const fs = $('#faenaSel');
  fs.classList.toggle('hide', !multi);
  if (multi) { fs.innerHTML = optsFaena(S.faena); fs.onchange = () => { S.faena = fs.value; localStorage.setItem('ce_faena', S.faena); S.registros = null; S.activos = {}; S.activosAll = {}; CL.activoId = ''; CL.items = []; CL.fotos = []; attachActivos(); render(); }; }
  attachActivos(); S.listeners.push(() => S.offActivos && S.offActivos());
  const tabs = esManager() ? [['panel', 'Panel'], ['nuevo', 'Nuevo checklist'], ['registros', 'Registros'], ['activos', 'Activos'], ['usuarios', 'Usuarios']]
    : esIntermedio() ? [['panel', 'Panel'], ['registros', 'Registros'], ['activos', 'Activos']]
    : [['nuevo', 'Nuevo checklist'], ['registros', 'Mis registros']];
  $('#tabs').innerHTML = tabs.map(t => `<button data-t="${t[0]}">${t[1]}</button>`).join('');
  $('#tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) irTab(b.dataset.t); };
  irTab(tabs[0][0]);
}
function irTab(t) {
  S.tab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  window.scrollTo(0, 0); render();
}
function render() {
  const v = $('#view');
  ({ panel: vPanel, nuevo: vNuevo, registros: vRegistros, activos: vActivos, usuarios: vUsuarios }[S.tab])(v);
}

/* ---------- Carga de registros ---------- */
async function cargarRegistros(force) {
  if (S.registros && !force) return S.registros;
  const ref = verTodo() ? db.ref(fp('registros')) : db.ref(fp('registros/' + S.perfil.uid));
  const snap = await ref.get(); const val = snap.val() || {}; const out = [];
  if (verTodo()) Object.entries(val).forEach(([uid, regs]) => Object.entries(regs).forEach(([id, r]) => out.push(Object.assign({ id, uid }, r))));
  else Object.entries(val).forEach(([id, r]) => out.push(Object.assign({ id, uid: S.perfil.uid }, r)));
  out.sort((a, b) => b.ts - a.ts); S.registros = out; return out;
}
const pill = (e) => { const x = ESTADOS[e] || ['?', 'p-pen']; return `<span class="pill ${x[1]}">${x[0]}</span>`; };

/* ---------- Panel (manager) ---------- */
async function vPanel(v) {
  v.innerHTML = '<div class="card muted">Cargando panel…</div>';
  try {
    const regs = await cargarRegistros(true);
    const us = esManager() ? ((await db.ref('users').get()).val() || {}) : {};
    const pend = Object.values(us).filter(u => u.estado === 'pendiente' && (S.perfil.faena === 'todas' || u.faena === S.perfil.faena)).length;
    const h = hoy0(); const delDia = regs.filter(r => r.ts >= h);
    const fuera = delDia.filter(r => r.estado === 'fuera').length;
    const obs = delDia.filter(r => r.estado === 'observaciones').length;
    const activos = Object.entries(S.activos).filter(([, a]) => a.activo !== false);
    const sinCheck = activos.filter(([id]) => !delDia.some(r => r.activoId === id));
    const ultimoPorActivo = {}; regs.forEach(r => { if (!ultimoPorActivo[r.activoId]) ultimoPorActivo[r.activoId] = r; });
    const fueraAhora = activos.filter(([id]) => ultimoPorActivo[id] && ultimoPorActivo[id].estado === 'fuera');
    v.innerHTML = `<div class="grid">
      <div class="kpi"><b>${delDia.length}</b><span>Checklists hoy</span></div>
      <div class="kpi ${fuera ? 'bad' : ''}"><b>${fuera}</b><span>Fuera de servicio hoy</span></div>
      <div class="kpi"><b>${obs}</b><span>Con observaciones hoy</span></div>
      ${esManager() ? `<div class="kpi ${pend ? 'bad' : ''}"><b>${pend}</b><span>Usuarios por validar</span></div>` : ''}</div>
      <div class="card" style="margin-top:12px"><h3>Equipos fuera de servicio (último registro)</h3>${fueraAhora.length ? fueraAhora.map(([id, a]) => `<div>🔴 <b>${esc(a.nombre)}</b> <span class="muted">${esc(a.codigo || '')} – ${fmt(ultimoPorActivo[id].ts)} por ${esc(ultimoPorActivo[id].nombre)}</span></div>`).join('') : '<span class="muted">Ninguno.</span>'}</div>
      <div class="card"><h3>Equipos sin checklist hoy (${sinCheck.length})</h3>${sinCheck.length ? sinCheck.map(([, a]) => `<div>⚪ ${esc(a.nombre)} <span class="muted">${esc(a.codigo || '')}</span></div>`).join('') : '<span class="muted">Todos los equipos activos tienen checklist hoy.</span>'}${!activos.length ? '<span class="muted">Aún no hay activos: agrégalos en la pestaña Activos.</span>' : ''}</div>`;
  } catch (e) { v.innerHTML = `<div class="msg err">${esc(errTxt(e))}</div>`; }
}

/* ---------- Nuevo checklist ---------- */
const CL = { fase: 'antes', activoId: '', items: [], fotos: [], firmado: false };
function vNuevo(v) {
  const act = Object.entries(S.activos).filter(([, a]) => a.activo !== false);
  const a = S.activos[CL.activoId];
  if (CL.activoId && !a) CL.activoId = '';
  const items = a ? itemsPara(a.tipo, CL.fase) : [];
  if (CL.items.length !== items.length || CL.items.some((x, i) => x.id !== items[i].id)) CL.items = items.map(i => ({ id: i.id, t: i.t, crit: !!i.crit, r: '', c: '' }));
  v.innerHTML = `<div class="card"><h2>Checklist de uso de equipo</h2>
    <label class="f">Momento</label><div class="seg" id="cFase"><button data-f="antes" class="ok ${CL.fase === 'antes' ? 'on' : ''}">Antes del uso</button><button data-f="despues" class="ok ${CL.fase === 'despues' ? 'on' : ''}">Después del uso</button></div>
    <label class="f">Equipo</label><select id="cAct"><option value="">— Selecciona un equipo —</option>${act.map(([id, x]) => `<option value="${id}" ${id === CL.activoId ? 'selected' : ''}>${esc(x.codigo ? x.codigo + ' · ' : '')}${esc(x.nombre)}${/^F\/S/.test(x.estadoInv || '') ? ' (F/S)' : ''}</option>`).join('')}</select>
    ${!act.length ? '<div class="msg inf">No hay equipos cargados. Un manager debe crearlos en la pestaña Activos.</div>' : ''}
    <label class="f">Faena / lugar de trabajo</label><input type="text" id="cLugar" value="${esc(CL.lugar || localStorage.getItem('ce_lugar') || '')}" placeholder="Ej: Mina Los Colorados – Planta">
  </div>
  ${a ? `<div class="card"><h3>Inspección · ${esc(TIPOS[a.tipo] || '')}</h3>${CL.items.map((it, i) => `<div class="item ${it.crit ? 'crit' : ''}" data-i="${i}"><div class="t">${esc(it.t)}${it.crit ? ' <span class="pill p-fs">crítico</span>' : ''}</div>
      <div class="seg"><button class="ok ${it.r === 'ok' ? 'on' : ''}" data-r="ok">✔ OK</button><button class="falla ${it.r === 'falla' ? 'on' : ''}" data-r="falla">✖ Falla</button><button class="na ${it.r === 'na' ? 'on' : ''}" data-r="na">N/A</button></div>
      ${it.r === 'falla' ? `<input type="text" class="cm" placeholder="Describe la falla (obligatorio)" value="${esc(it.c)}">` : ''}</div>`).join('')}</div>
    <div class="card"><h3>Fotos del equipo <span class="muted">(mín. 1, máx. ${OPT.maxFotos || 6})</span></h3>
      <input type="file" id="cFoto" accept="image/*" capture="environment" class="hide"><input type="file" id="cFotoG" accept="image/*" multiple class="hide">
      <div class="row"><button class="btn ghost" id="bCam">📷 Tomar foto</button><button class="btn ghost" id="bGal">🖼 Desde galería</button></div>
      <div class="thumbs" id="thumbs"></div></div>
    <div class="card"><h3>Resultado</h3>
      <label class="f">Estado general del equipo</label><select id="cEst"><option value="">— Selecciona —</option>${Object.entries(ESTADOS).map(([k, x]) => `<option value="${k}" ${CL.estado === k ? 'selected' : ''}>${x[0]}</option>`).join('')}</select>
      <label class="f">Observaciones</label><textarea id="cObs" placeholder="Novedades, anomalías, acciones tomadas…">${esc(CL.obs || '')}</textarea></div>
    <div class="card"><h3>Firma del trabajador</h3>
      <p class="muted">Yo, <b>${esc(S.perfil.nombre)}</b>, declaro haber inspeccionado el equipo y que la información registrada es veraz.</p>
      <canvas id="firma"></canvas><div class="row" style="margin-top:8px"><button class="btn ghost sm" id="bLimpia">Borrar firma</button></div></div>
    <div class="stickybar"><div class="in"><button class="btn red full" id="bEnviar">Guardar checklist</button></div></div>` : ''}`;
  $('#cFase').onclick = (e) => { const b = e.target.closest('button'); if (b) { CL.fase = b.dataset.f; CL.estado = CL.estado; vNuevo(v); } };
  $('#cAct').onchange = (e) => { CL.activoId = e.target.value; CL.items = []; vNuevo(v); };
  $('#cLugar').oninput = (e) => { CL.lugar = e.target.value; };
  if (!a) return;
  v.querySelectorAll('.item').forEach(el => {
    const i = +el.dataset.i;
    el.querySelectorAll('.seg button').forEach(b => b.onclick = () => { CL.items[i].r = b.dataset.r; if (b.dataset.r !== 'falla') CL.items[i].c = ''; sugerirEstado(); const y = window.scrollY; vNuevo(v); window.scrollTo(0, y); });
    const cm = el.querySelector('.cm'); if (cm) cm.oninput = () => { CL.items[i].c = cm.value; };
  });
  $('#bCam').onclick = () => $('#cFoto').click(); $('#bGal').onclick = () => $('#cFotoG').click();
  $('#cFoto').onchange = (e) => agregarFotos(e.target.files, v); $('#cFotoG').onchange = (e) => agregarFotos(e.target.files, v);
  $('#cEst').onchange = (e) => { CL.estado = e.target.value; }; $('#cObs').oninput = (e) => { CL.obs = e.target.value; };
  pintaThumbs(); initFirma(); $('#bEnviar').onclick = enviar;
}
function sugerirEstado() {
  const f = CL.items.filter(i => i.r === 'falla');
  if (!f.length) { if (!CL.estado || CL.estado !== 'operativo') CL.estado = CL.items.every(i => i.r) ? 'operativo' : CL.estado; return; }
  CL.estado = f.some(i => i.crit) ? 'fuera' : 'observaciones';
}
function pintaThumbs() {
  const t = $('#thumbs'); if (!t) return;
  t.innerHTML = CL.fotos.map((f, i) => `<div class="thumb"><img src="${f}" data-z="${i}"><button data-d="${i}">×</button></div>`).join('');
  t.onclick = (e) => { const d = e.target.dataset; if (d.d != null) { CL.fotos.splice(+d.d, 1); pintaThumbs(); } else if (d.z != null) lightbox(CL.fotos[+d.z]); };
}
function lightbox(src) { const l = document.createElement('div'); l.className = 'lightbox'; l.innerHTML = `<img src="${src}">`; l.onclick = () => l.remove(); document.body.appendChild(l); }
function comprimir(file, sello) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const im = new Image();
    im.onload = () => {
      const M = 1100, k = Math.min(1, M / Math.max(im.width, im.height)); const w = Math.round(im.width * k), h = Math.round(im.height * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      const fs = Math.max(12, Math.round(w / 40)); x.font = `bold ${fs}px sans-serif`; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, h - fs * 1.7, w, fs * 1.7); x.fillStyle = '#fff'; x.fillText(sello, 8, h - fs * 0.5);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.6));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen')); }; im.src = url;
  });
}
async function agregarFotos(files, v) {
  const max = OPT.maxFotos || 6; const a = S.activos[CL.activoId];
  for (const f of Array.from(files)) {
    if (CL.fotos.length >= max) { toast('Máximo ' + max + ' fotos'); break; }
    try { const sello = `${fmt(Date.now())} · ${S.perfil.nombre} · ${a ? (a.codigo || a.nombre) : ''}`; CL.fotos.push(await comprimir(f, sello)); } catch (e) { toast(e.message); }
  }
  pintaThumbs();
}

/* Firma */
function initFirma() {
  const c = $('#firma'); if (!c) return; CL.firmado = false;
  const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1; c.width = r.width * d; c.height = r.height * d;
  const x = c.getContext('2d'); x.scale(d, d); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0B2A5B';
  let dib = false, last = null;
  const pos = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  c.onpointerdown = (e) => { dib = true; last = pos(e); c.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(last[0] + .1, last[1] + .1); x.stroke(); CL.firmado = true; e.preventDefault(); };
  c.onpointermove = (e) => { if (!dib) return; const p = pos(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; e.preventDefault(); };
  c.onpointerup = c.onpointercancel = () => { dib = false; };
  $('#bLimpia').onclick = () => { x.clearRect(0, 0, c.width, c.height); CL.firmado = false; };
}
function firmaDataUrl() {
  const c = $('#firma'); const o = document.createElement('canvas'); o.width = 500; o.height = Math.round(500 * c.height / c.width);
  const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/png');
}

async function enviar() {
  const a = S.activos[CL.activoId]; const err = [];
  if (!a) err.push('Selecciona un equipo.');
  const lugar = ($('#cLugar').value || '').trim(); if (!lugar) err.push('Indica la faena / lugar.');
  if (CL.items.some(i => !i.r)) err.push('Responde todos los ítems del checklist.');
  if (CL.items.some(i => i.r === 'falla' && !i.c.trim())) err.push('Describe cada falla marcada.');
  if (!CL.fotos.length) err.push('Agrega al menos una foto.');
  if (!CL.estado) err.push('Selecciona el estado general.');
  if (CL.items.some(i => i.r === 'falla' && i.crit) && CL.estado !== 'fuera') err.push('Hay una falla en un ítem crítico: el equipo debe quedar Fuera de servicio.');
  if (!CL.firmado) err.push('Falta la firma del trabajador.');
  if (err.length) return alert('Falta completar:\n\n• ' + err.join('\n• '));
  const btn = $('#bEnviar'); btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    localStorage.setItem('ce_lugar', lugar);
    const id = db.ref(fp('registros/' + S.perfil.uid)).push().key;
    const reg = { faena: S.faena, ts: firebase.database.ServerValue.TIMESTAMP, uid: S.perfil.uid, nombre: S.perfil.nombre, usuario: S.perfil.username, activoId: CL.activoId, activoNombre: a.nombre, activoCodigo: a.codigo || '', tipo: a.tipo, fase: CL.fase, lugar, estado: CL.estado, obs: (CL.obs || '').trim(), items: CL.items.map(i => ({ t: i.t, r: i.r, c: i.c || '', crit: i.crit })), nFotos: CL.fotos.length, fallas: CL.items.filter(i => i.r === 'falla').length, firma: firmaDataUrl() };
    const up = {}; up[fp('registros/' + S.perfil.uid + '/' + id)] = reg; up[fp('fotos/' + S.perfil.uid + '/' + id)] = CL.fotos;
    await db.ref().update(up);
    Object.assign(CL, { activoId: '', items: [], fotos: [], firmado: false, estado: '', obs: '' }); S.registros = null;
    toast('✔ Checklist guardado'); irTab(esManager() ? 'registros' : 'registros');
  } catch (e) { btn.disabled = false; btn.textContent = 'Guardar checklist'; alert('No se pudo guardar: ' + errTxt(e)); }
}

/* ---------- Registros ---------- */
async function vRegistros(v) {
  v.innerHTML = '<div class="card muted">Cargando registros…</div>';
  try {
    const regs = await cargarRegistros(true);
    const mgr = verTodo();
    v.innerHTML = `<div class="card noprint"><div class="row">
      <div><label class="f">Desde</label><input type="date" id="fD"></div><div><label class="f">Hasta</label><input type="date" id="fH"></div>
      <div><label class="f">Estado</label><select id="fE"><option value="">Todos</option>${Object.entries(ESTADOS).map(([k, x]) => `<option value="${k}">${x[0]}</option>`).join('')}</select></div>
      <div><label class="f">Buscar</label><input type="text" id="fQ" placeholder="equipo, usuario…"></div></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="fR">↻ Actualizar</button>${mgr ? '<button class="btn sm" id="fX">⬇ Exportar CSV</button>' : ''}<span class="muted">Faena: <b>${esc(FAENAS[S.faena])}</b></span></div></div>
      <div class="card"><div class="tablewrap"><table><thead><tr><th>Fecha</th>${mgr ? '<th>Trabajador</th>' : ''}<th>Equipo</th><th>Momento</th><th>Estado</th></tr></thead><tbody id="tb"></tbody></table></div><p class="muted" id="cnt"></p></div>`;
    let fil = regs;
    const aplicar = () => {
      const d = $('#fD').value ? new Date($('#fD').value + 'T00:00').getTime() : 0, h = $('#fH').value ? new Date($('#fH').value + 'T23:59:59').getTime() : Infinity, e = $('#fE').value, q = $('#fQ').value.toLowerCase();
      fil = regs.filter(r => r.ts >= d && r.ts <= h && (!e || r.estado === e) && (!q || (r.activoNombre + ' ' + r.activoCodigo + ' ' + r.nombre + ' ' + r.usuario).toLowerCase().includes(q)));
      const show = fil.slice(0, 300);
      $('#tb').innerHTML = show.map(r => `<tr class="click" data-k="${r.uid}/${r.id}"><td>${fmt(r.ts)}</td>${mgr ? `<td>${esc(r.nombre)}</td>` : ''}<td>${esc(r.activoNombre)}<div class="muted">${esc(r.activoCodigo)}</div></td><td>${r.fase === 'antes' ? 'Antes' : 'Después'}</td><td>${pill(r.estado)}${r.fallas ? `<div class="muted">${r.fallas} falla(s)</div>` : ''}</td></tr>`).join('') || `<tr><td colspan="5" class="muted">Sin registros.</td></tr>`;
      $('#cnt').textContent = `${fil.length} registro(s)` + (fil.length > 300 ? ' · mostrando los 300 más recientes (usa filtros o exporta)' : '');
    };
    ['fD', 'fH', 'fE'].forEach(i => $('#' + i).onchange = aplicar); $('#fQ').oninput = aplicar; aplicar();
    $('#fR').onclick = () => vRegistros(v);
    $('#tb').onclick = (e) => { const tr = e.target.closest('tr[data-k]'); if (!tr) return; const [uid, id] = tr.dataset.k.split('/'); detalle(regs.find(r => r.uid === uid && r.id === id)); };
    if (mgr) $('#fX').onclick = () => exportarCSV(fil);
  } catch (e) { v.innerHTML = `<div class="msg err">${esc(errTxt(e))}</div>`; }
}
function exportarCSV(rows) {
  const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
  const head = ['Faena', 'Fecha', 'Trabajador', 'Usuario', 'Equipo', 'Código', 'Tipo', 'Momento', 'Lugar', 'Estado', 'N° fallas', 'Fallas detectadas', 'Observaciones', 'N° fotos'];
  const lines = rows.map(r => [FAENAS[r.faena] || r.faena || '', fmt(r.ts), r.nombre, r.usuario, r.activoNombre, r.activoCodigo, TIPOS[r.tipo] || r.tipo, r.fase, r.lugar, (ESTADOS[r.estado] || [r.estado])[0], r.fallas || 0, (r.items || []).filter(i => i.r === 'falla').map(i => i.t + ': ' + i.c).join(' | '), r.obs, r.nFotos].map(q).join(';'));
  const blob = new Blob(['\ufeff' + head.map(q).join(';') + '\n' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'checklists_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function detalle(r) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal"><div class="box"><div class="row noprint"><button class="btn ghost sm" id="mC">← Cerrar</button><button class="btn sm" id="mP">🖨 Imprimir / PDF</button>${esManager() ? '<button class="btn red sm" id="mD">Eliminar</button>' : ''}</div>
    <h2 style="color:var(--azul);margin-bottom:4px">Checklist ${r.fase === 'antes' ? 'ANTES' : 'DESPUÉS'} del uso</h2><div class="muted">${esc(OPT.nombreEmpresa || '')} · ${fmt(r.ts)}</div>
    <p><b>${esc(r.activoNombre)}</b> (${esc(r.activoCodigo)}) · ${esc(TIPOS[r.tipo] || '')}<br>Lugar: ${esc(r.lugar)}<br>Trabajador: ${esc(r.nombre)} (${esc(r.usuario)})<br>Estado: ${pill(r.estado)}</p>
    <table><tbody>${(r.items || []).map(i => `<tr><td>${esc(i.t)}${i.crit ? ' <span class="pill p-fs">crítico</span>' : ''}${i.c ? `<div class="muted">↳ ${esc(i.c)}</div>` : ''}</td><td><b style="color:${i.r === 'ok' ? 'var(--ok)' : i.r === 'falla' ? 'var(--rojo)' : 'var(--mut)'}">${i.r === 'ok' ? 'OK' : i.r === 'falla' ? 'FALLA' : 'N/A'}</b></td></tr>`).join('')}</tbody></table>
    ${r.obs ? `<p><b>Observaciones:</b> ${esc(r.obs)}</p>` : ''}
    <h3 style="color:var(--azul)">Fotos</h3><div class="thumbs" id="mF"><span class="muted">Cargando fotos…</span></div>
    <h3 style="color:var(--azul)">Firma del trabajador</h3>${r.firma ? `<img src="${r.firma}" style="max-width:320px;width:100%;border:1px solid var(--bd);border-radius:10px">` : '<span class="muted">Sin firma</span>'}<div class="muted">${esc(r.nombre)} · ${fmt(r.ts)}</div></div></div>`;
  $('#mC').onclick = () => { root.innerHTML = ''; }; $('#mP').onclick = () => window.print();
  if ($('#mD')) $('#mD').onclick = async () => { if (!confirm('¿Eliminar este registro y sus fotos? No se puede deshacer.')) return; try { await db.ref().update({ [fp('registros/' + r.uid + '/' + r.id)]: null, [fp('fotos/' + r.uid + '/' + r.id)]: null }); root.innerHTML = ''; S.registros = null; vRegistros($('#view')); toast('Registro eliminado'); } catch (e) { alert(errTxt(e)); } };
  try {
    const f = (await db.ref(fp('fotos/' + r.uid + '/' + r.id)).get()).val() || [];
    $('#mF').innerHTML = f.map((s, i) => `<div class="thumb"><img src="${s}" data-z="${i}"></div>`).join('') || '<span class="muted">Sin fotos</span>';
    $('#mF').onclick = (e) => { if (e.target.dataset.z != null) lightbox(f[+e.target.dataset.z]); };
  } catch (e) { $('#mF').innerHTML = `<span class="muted">${esc(errTxt(e))}</span>`; }
}

/* ---------- Activos (manager) ---------- */
function vActivos(v) {
  const ro = !esManager();
  const lista = Object.entries(S.activos);
  const faltan = (!ro && S.faena === 'colorados') ? Object.keys(ACTIVOS_INVENTARIO).filter(k => !(S.activosAll || {})[k]).length : 0;
  v.innerHTML = `${ro ? '' : `<div class="card"><h3>Agregar / editar equipo</h3><input type="hidden" id="aId">
    <div class="row"><div><label class="f">Nombre</label><input type="text" id="aN"></div><div><label class="f">Código</label><input type="text" id="aC"></div></div>
    <div class="row"><div><label class="f">Tipo</label><select id="aT">${Object.entries(TIPOS).map(([k, x]) => `<option value="${k}">${x}</option>`).join('')}</select></div><div><label class="f">Ubicación base</label><input type="text" id="aU"></div></div>
    <p class="row"><button class="btn" id="aG">Guardar equipo</button><button class="btn ghost" id="aL">Limpiar</button></p>
    ${faltan ? `<button class="btn ghost full" id="aS">Cargar inventario Mina Los Colorados (${faltan} activos)</button>` : ''}</div>`}
    <div class="card"><h3>Equipos · ${esc(FAENAS[S.faena])} (${lista.length})</h3><div class="tablewrap"><table><thead><tr><th>Código</th><th>Equipo</th><th>Tipo</th><th></th></tr></thead><tbody>${lista.map(([id, a]) => `<tr><td>${esc(a.codigo)}</td><td>${esc(a.nombre)}${a.cantidad > 1 ? ' <b>(x' + a.cantidad + ')</b>' : ''}<div class="muted">${esc(a.marca || '')} · ${esc(a.ubicacion || '')}</div>${a.estadoInv && a.estadoInv !== 'Operativo' ? '<div class="muted" style="color:var(--rojo)">' + esc(a.estadoInv) + '</div>' : ''}</td><td>${esc(TIPOS[a.tipo] || '')}</td><td>${ro ? (a.activo === false ? '<span class="muted">Inactivo</span>' : '') : `<button class="btn ghost sm" data-e="${id}">Editar</button> <button class="btn sm ${a.activo === false ? 'ok' : 'ghost'}" data-x="${id}">${a.activo === false ? 'Activar' : 'Desactivar'}</button> <button class="btn red sm" data-del="${id}">Eliminar</button>`}</td></tr>`).join('')}</tbody></table></div></div>`;
  if (ro) return;
  const limpiar = () => { ['aId', 'aN', 'aC', 'aU'].forEach(i => $('#' + i).value = ''); };
  $('#aL').onclick = limpiar;
  $('#aG').onclick = async () => {
    const n = $('#aN').value.trim(); if (!n) return alert('Ingresa el nombre del equipo.');
    const id = $('#aId').value || db.ref(fp('activos')).push().key; const prev = S.activos[id] || {};
    try { await db.ref(fp('activos/' + id)).set(Object.assign({}, prev, { nombre: n, codigo: $('#aC').value.trim(), tipo: $('#aT').value, ubicacion: $('#aU').value.trim(), activo: prev.activo !== false })); toast('Equipo guardado'); } catch (e) { alert(errTxt(e)); }
  };
  if ($('#aS')) $('#aS').onclick = async () => { const up = {}; Object.entries(ACTIVOS_INVENTARIO).forEach(([k, a]) => { if (!(S.activosAll || {})[k]) up[fp('activos/' + k)] = a; }); try { await db.ref().update(up); toast('Inventario cargado'); } catch (e) { alert(errTxt(e)); } };
  v.querySelector('tbody').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e) { const a = S.activos[b.dataset.e]; $('#aId').value = b.dataset.e; $('#aN').value = a.nombre; $('#aC').value = a.codigo || ''; $('#aT').value = a.tipo; $('#aU').value = a.ubicacion || ''; window.scrollTo(0, 0); }
    if (b.dataset.del) { const a = S.activos[b.dataset.del]; if (!confirm('¿Eliminar "' + a.nombre + '" (' + (a.codigo || 's/código') + ')?\n\nDejará de aparecer en la plataforma. Los checklists ya guardados se conservan.')) return; try { await db.ref(fp('activos/' + b.dataset.del)).update({ eliminado: true, activo: false, bajaTs: firebase.database.ServerValue.TIMESTAMP, bajaPor: S.perfil.username }); toast('Activo eliminado'); } catch (x) { alert(errTxt(x)); } }
    if (b.dataset.x) { const a = S.activos[b.dataset.x]; await db.ref(fp('activos/' + b.dataset.x + '/activo')).set(a.activo === false); }
  };
}

/* ---------- Usuarios (manager) ---------- */
async function vUsuarios(v) {
  v.innerHTML = '<div class="card muted">Cargando usuarios…</div>';
  try {
    const us = (await db.ref('users').get()).val() || {};
    const propia = S.perfil.faena;
    const lista = Object.entries(us).filter(([, u]) => propia === 'todas' || u.faena === propia).sort((a, b) => (a[1].estado === 'pendiente' ? 0 : 1) - (b[1].estado === 'pendiente' ? 0 : 1) || a[1].nombre.localeCompare(b[1].nombre));
    v.innerHTML = `<div class="card"><h3>Crear usuario validado</h3><p class="muted">La cuenta se crea ya activa. Entrega usuario y clave al trabajador.</p>
      <div class="row"><div><label class="f">Nombre completo</label><input type="text" id="uN"></div><div><label class="f">Usuario</label><input type="text" id="uU" autocapitalize="none"></div></div>
      <div class="row"><div><label class="f">Clave inicial (mín. 6)</label><input type="text" id="uP"></div><div><label class="f">Perfil</label><select id="uR"><option value="invitado">Invitado</option><option value="intermedio">Intermedio (solo ver)</option><option value="manager">Manager</option></select></div></div>
      <div class="row"><div><label class="f">Faena</label><select id="uF">${propia === 'todas' ? optsFaena('colorados', true) : optsFaena(propia)}</select></div></div>
      <p><button class="btn" id="uG">Crear usuario</button></p></div>
    <div class="card"><h3>Usuarios (${lista.length})</h3><div class="tablewrap"><table><thead><tr><th>Usuario</th><th>Perfil</th><th>Faena</th><th>Estado</th><th></th></tr></thead><tbody>${lista.map(([id, u]) => { const yo = id === S.perfil.uid; return `<tr><td>${esc(u.nombre)}<div class="muted">${esc(u.username)}</div></td><td>${yo ? 'Manager (tú)' : `<select data-r="${id}">${Object.entries(ROLES).map(([k, n]) => `<option value="${k}" ${u.rol === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`}</td><td>${yo ? esc(FAENAS[u.faena] || 'Todas') : `<select data-f="${id}">${propia === 'todas' ? optsFaena(u.faena, true) : optsFaena(u.faena)}</select>`}</td><td><span class="pill ${u.estado === 'activo' ? 'p-op' : u.estado === 'pendiente' ? 'p-obs' : 'p-fs'}">${esc(u.estado)}</span></td><td>${yo ? '' : u.estado === 'activo' ? `<button class="btn ghost sm" data-s="${id}|bloqueado">Bloquear</button>` : `<button class="btn ok sm" data-s="${id}|activo">${u.estado === 'pendiente' ? 'Validar' : 'Reactivar'}</button>`}</td></tr>`; }).join('')}</tbody></table></div></div>`;
    v.onchange = async (e) => { const idf = e.target.dataset.f; if (idf) { try { await db.ref('users/' + idf + '/faena').set(e.target.value); toast('Faena actualizada'); } catch (x) { alert(errTxt(x)); } return; } const id = e.target.dataset.r; if (id) { try { await db.ref('users/' + id + '/rol').set(e.target.value); toast('Perfil actualizado'); } catch (x) { alert(errTxt(x)); } } };
    v.onclick = async (e) => { const b = e.target.closest('button[data-s]'); if (!b) return; const [id, st] = b.dataset.s.split('|'); try { await db.ref('users/' + id + '/estado').set(st); vUsuarios(v); } catch (x) { alert(errTxt(x)); } };
    $('#uG').onclick = async () => {
      const nom = $('#uN').value.trim(), u = normUser($('#uU').value), p = $('#uP').value, rol = $('#uR').value, fae = $('#uF').value;
      if (nom.length < 3 || !userOk(u) || p.length < 6) return alert('Revisa los datos: nombre, usuario (3-30 caracteres válidos) y clave de al menos 6 caracteres.');
      $('#uG').disabled = true;
      try {
        if (!secApp) secApp = firebase.initializeApp(cfg, 'secundaria');
        const sa = secApp.auth(); const cr = await sa.createUserWithEmailAndPassword(emailDe(u), p); const uid = cr.user.uid; await sa.signOut();
        await db.ref('users/' + uid).set({ username: u, nombre: nom, rol, faena: fae, estado: 'activo', creado: firebase.database.ServerValue.TIMESTAMP, creadoPor: S.perfil.uid });
        toast('Usuario creado'); vUsuarios(v);
      } catch (e) { $('#uG').disabled = false; alert(errTxt(e)); }
    };
  } catch (e) { v.innerHTML = `<div class="msg err">${esc(errTxt(e))}</div>`; }
}

/* ---------- Arranque ---------- */
if (!configurado) { pantallaSetup(); return; }
try {
  firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.database();
  auth.onAuthStateChanged(onSesion);
} catch (e) { $('#auth').innerHTML = `<div class="card"><div class="msg err">${esc(e.message)}</div></div>`; showOnly('auth'); }
})();
