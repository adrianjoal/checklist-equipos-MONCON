/* Control de Equipos – Checklist de uso con fotos y firma  (Firebase Auth + Realtime Database) */
(function () {
'use strict';
const OPT = window.APP_OPCIONES || {};
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (ts) => ts ? new Date(ts).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '-';
const hoy0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

/* ---------- Catálogos ---------- */
const TIPOS = { vibraciones: 'Vibraciones mecánicas', termografia: 'Termografía', end: 'Ensayos no destructivos', lubricantes: 'Lubricantes', informatica: 'Computador / pantalla / TV', comunicacion: 'Radios y baterías', camioneta: 'Camioneta', mobiliario: 'Mobiliario y sala', otro: 'Otro' };
const FAENAS = { colorados: 'Mina Los Colorados', pellets: 'Planta de Pellets' };
const ROLES = { invitado: 'Invitado', intermedio: 'Intermedio', manager: 'Manager' };
const ICONO_ESTADO = { operativo: '🟢', observaciones: '🟡', fuera: '🟡' };
const ESTADOS = { operativo: ['Operativo', 'p-op'], observaciones: ['Operativo con observaciones', 'p-obs'] };
Object.defineProperty(ESTADOS, 'fuera', { value: ESTADOS.observaciones });   // registros antiguos "fuera" se muestran como con observaciones (no seleccionable)

// fase: 'ambas' | 'antes' | 'despues'  
const COMUNES = [
  { id: 'fis', t: 'Sin golpes ni daños visibles en carcasa / pantalla', fase: 'ambas' },
  { id: 'bat', t: 'Batería con carga suficiente y cargador disponible', fase: 'ambas' },
  { id: 'cab', t: 'Cables, conectores y sensores sin cortes ni desgaste', fase: 'ambas' },
  { id: 'acc', t: 'Accesorios completos según inventario / maletín', fase: 'ambas' },
  { id: 'cal', t: 'Certificado de calibración vigente', fase: 'antes' },
  { id: 'lim', t: 'Equipo limpio y guardado en su maletín', fase: 'despues' },
  { id: 'dat', t: 'Datos / mediciones respaldados', fase: 'despues' },
  { id: 'nov', t: 'Novedades o fallas informadas al supervisor', fase: 'despues' }
];
const ESPECIFICOS = {
  vibraciones: [
    { id: 'v1', t: 'Acelerómetro y base magnética sin daño ni suciedad', fase: 'ambas' },
    { id: 'v2', t: 'Cable coaxial sin cortes; conectores firmes', fase: 'ambas' },
    { id: 'v3', t: 'Tacómetro / cinta reflectante disponible', fase: 'antes' },
    { id: 'v4', t: 'Colector de datos enciende y reconoce sensor', fase: 'antes' }
  ],
  termografia: [
    { id: 't1', t: 'Lente limpio, sin rayas ni humedad', fase: 'ambas' },
    { id: 't2', t: 'Tarjeta de memoria con espacio disponible', fase: 'antes' },
    { id: 't3', t: 'Parámetros (emisividad, temp. reflejada) configurados', fase: 'antes' },
    { id: 't4', t: 'Tapa de lente colocada para el transporte', fase: 'despues' }
  ],
  end: [
    { id: 'e1', t: 'Transductor / sonda sin desgaste ni daño', fase: 'ambas' },
    { id: 'e2', t: 'Bloque patrón y acoplante disponibles', fase: 'antes' },
    { id: 'e3', t: 'Verificación con patrón dentro de tolerancia', fase: 'antes' }
  ],
  lubricantes: [
    { id: 'l1', t: 'Bomba de extracción operativa, sin fugas', fase: 'ambas' },
    { id: 'l2', t: 'Mangueras limpias, sin contaminación cruzada', fase: 'ambas' },
    { id: 'l3', t: 'Botellas de muestra limpias y rotuladas', fase: 'antes' },
    { id: 'l4', t: 'Muestras identificadas y selladas', fase: 'despues' }
  ],
  informatica: [
    { id: 'i1', t: 'Equipo enciende y software de monitoreo abre sin errores', fase: 'ambas' },
    { id: 'i2', t: 'Antivirus / respaldo al día', fase: 'antes' }
  ],
  comunicacion: [
    { id: 'c1', t: 'Enciende y comunica / carga correctamente', fase: 'ambas' }
  ],
  mobiliario: [
    { id: 'm1', t: 'Sin daños, estable y en su lugar', fase: 'ambas' },
    { id: 'm2', t: 'Limpio y ordenado, sin objetos ajenos', fase: 'ambas' }
  ],
  otro: []
};
const OFICINA = { informatica: ['fis', 'cab'], mobiliario: [], otro: ['fis', 'bat', 'acc'], comunicacion: ['fis', 'bat', 'acc'] };
const itemsPara = (tipo, fase) => (OFICINA[tipo] ? COMUNES.filter(c => OFICINA[tipo].includes(c.id)) : COMUNES).concat(ESPECIFICOS[tipo] || []).filter(i => i.fase === 'ambas' || i.fase === fase);

const ACTIVOS_PELLETS = {"pel_eq_001": {"nombre": "Analizador de vibraciones Microlog 1", "codigo": "EQ-001", "tipo": "vibraciones", "marca": "SKF", "modelo": "CMXA80-F", "serie": "2112004", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "La funda dificulta la visualización de los resultados en terreno. El perno de la batería está rodado.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_002": {"nombre": "Analizador de vibraciones Microlog 2", "codigo": "EQ-002", "tipo": "vibraciones", "marca": "SKF", "modelo": "CMXA80-F", "serie": "2010052", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "La funda dificulta la visualización de los resultados en terreno. El traspaso de datos al programa SKF es lento.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_003": {"nombre": "Medidor de vibraciones 1", "codigo": "EQ-003", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "59350038", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Kit fotografiado.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_004": {"nombre": "Medidor de vibraciones 2", "codigo": "EQ-004", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "55410022", "estadoInv": "Equipo presenta error al medir", "propiedad": "CMP", "obs": "Enciende con normalidad, pero presenta un error al medir. Se reporta posible daño o soltura de la punta. La asociación con F072 se realizó por secuencia y está pendiente de confirmación.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true, "fs": true}, "pel_eq_005": {"nombre": "Medidor de vibraciones 3", "codigo": "EQ-005", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "60610001", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "El serial está parcialmente velado en la fotografía.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_006": {"nombre": "Medidor de vibraciones 4", "codigo": "EQ-006", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "61940019", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Frente y placa de serial fotografiados. La carcasa presenta marcas visibles de uso.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_007": {"nombre": "Medidor de vibraciones 5", "codigo": "EQ-007", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "62090022", "estadoInv": "Equipo se congela", "propiedad": "CMP", "obs": "Enciende con normalidad, pero se bloquea con frecuencia durante su uso (se congela).", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true, "fs": true}, "pel_eq_008": {"nombre": "Sensor QuickCollect", "codigo": "EQ-008", "tipo": "vibraciones", "marca": "SKF", "modelo": "CMDT 391", "serie": "2103011", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sensor y estuche fotografiados.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_ac_004": {"nombre": "Sensor de vibración con base magnética", "codigo": "AC-004", "tipo": "vibraciones", "marca": "Wilcoxon", "modelo": "No consignado", "serie": "No legible", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sensor operativo. El serial es poco visible.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_reg_001": {"nombre": "Medidor de vibraciones sin serial legible", "codigo": "REG-001", "tipo": "vibraciones", "marca": "FLUKE", "modelo": "805 FC", "serie": "No legible", "estadoInv": "Fuera de servicio", "propiedad": "", "obs": "Se conserva la condición de fuera de servicio indicada en la versión recibida. Las vistas F062 y F066 aún requieren asociación a una unidad identificada.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true, "fs": true}, "pel_eq_009": {"nombre": "Cámara fotográfica", "codigo": "EQ-009", "tipo": "otro", "marca": "Panasonic", "modelo": "DMC-TS30", "serie": "WL6KB006983", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Equipo sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_010": {"nombre": "Cámara termográfica", "codigo": "EQ-010", "tipo": "termografia", "marca": "HIKMICRO", "modelo": "G61H", "serie": "EA7335287", "estadoInv": "Operativo (sin funda protectora)", "propiedad": "CMP", "obs": "Kit con cargador, dos baterías y cables visibles. No cuenta con funda protectora; por este motivo no se utiliza en terreno, a fin de resguardar el activo.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_011": {"nombre": "Cámara termográfica", "codigo": "EQ-011", "tipo": "termografia", "marca": "FLIR", "modelo": "E95 1.1", "serie": "78500479", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Kit con cargador, dos baterías, funda protectora y tapa de lente. El botón de encendido y la protección de los botones se desprenden.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_ac_001": {"nombre": "Lente intercambiable 0,5x", "codigo": "AC-001", "tipo": "termografia", "marca": "HIKMICRO", "modelo": "HM-G320-LENS1", "serie": "EA0733422", "estadoInv": "Sin prueba documentada", "propiedad": "", "obs": "El accesorio no ha sido utilizado.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_ac_002": {"nombre": "Lente 42° con estuche", "codigo": "AC-002", "tipo": "termografia", "marca": "FLIR", "modelo": "T199590", "serie": "77703779", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "El accesorio no ha sido utilizado.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_012": {"nombre": "Termómetro infrarrojo", "codigo": "EQ-012", "tipo": "termografia", "marca": "FLUKE", "modelo": "561", "serie": "66670186WS", "estadoInv": "No se utiliza", "propiedad": "CMP", "obs": "No se utiliza debido a que la configuración de emisividad está predeterminada en niveles alto, medio y bajo.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_013": {"nombre": "Termómetro infrarrojo 1", "codigo": "EQ-013", "tipo": "termografia", "marca": "FLUKE", "modelo": "572-2", "serie": "54500751WS", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Presenta desgaste por uso, sin anomalías reportadas actualmente.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_014": {"nombre": "Termómetro infrarrojo 2", "codigo": "EQ-014", "tipo": "termografia", "marca": "FLUKE", "modelo": "572-2", "serie": "54500752WS", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Presenta desgaste por uso, sin anomalías reportadas actualmente.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_015": {"nombre": "Videoscopio de diagnóstico", "codigo": "EQ-015", "tipo": "end", "marca": "FLUKE", "modelo": "DS701", "serie": "DS701-22020024", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Equipo operativo. La maleta de transporte presenta el cierre en mal estado. La descarga de datos es lenta.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_016": {"nombre": "Medidor de espesor ultrasónico", "codigo": "EQ-016", "tipo": "end", "marca": "SIUI", "modelo": "CTS-59", "serie": "551312181049R", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Equipo, cargador, cables y bloque escalonado visibles en la maleta.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_017": {"nombre": "Detector de fallas ultrasónico", "codigo": "EQ-017", "tipo": "end", "marca": "OLYMPUS", "modelo": "EPOCH 650", "serie": "No legible", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Equipo sin anomalías reportadas.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_pt_001": {"nombre": "Bloque de calibración IIW", "codigo": "PT-001", "tipo": "end", "marca": "OLYMPUS", "modelo": "TB1054-1", "serie": "0854 07", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Grabado ASTM E 164, IIW TYPE CALIBRATION BLOCK (MM), acero 1018.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_pt_002": {"nombre": "Bloque de calibración MAB", "codigo": "PT-002", "tipo": "end", "marca": "OLYMPUS", "modelo": "TB7150-1", "serie": "1340 07", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Grabado ASTM E 164-03 MAB, acero 1018.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_pt_003": {"nombre": "Bloque escalonado de espesores", "codigo": "PT-003", "tipo": "end", "marca": "OLYMPUS", "modelo": "2214M", "serie": "1857 18", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Se observan escalones de 2,5 a 12,5 mm. F020 permite leer el serial. Mantener su identificación separada de la del bloque MAB.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_001": {"nombre": "Transductor de contacto Videoscan", "codigo": "TR-001", "tipo": "end", "marca": "OLYMPUS", "modelo": "V101", "serie": "1189377", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Modelo, frecuencia y serial grabados en el transductor.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_002": {"nombre": "Transductor ultrasónico", "codigo": "TR-002", "tipo": "end", "marca": "OLYMPUS", "modelo": "A541S-SM", "serie": "1187310", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "El accesorio se mantiene en su caja para el transporte.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_003": {"nombre": "Transductor ultrasónico", "codigo": "TR-003", "tipo": "end", "marca": "SONATEST", "modelo": "SLP2-15", "serie": "No consignado", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "El transductor está marcado SONATEST SLP2-15. El envase indica OLYMPUS A109S-RM, serial 1187527, ítem U8401027, fecha 2018-11-27 y una nota de 5 MHz / 0,5 pulgadas. Corroborar la correspondencia entre pieza y envase.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_004": {"nombre": "Transductor ultrasónico", "codigo": "TR-004", "tipo": "end", "marca": "OLYMPUS", "modelo": "D790-SM", "serie": "1191406", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "El accesorio se mantiene en su caja para el transporte.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_005": {"nombre": "Transductor ultrasónico", "codigo": "TR-005", "tipo": "end", "marca": "OLYMPUS", "modelo": "A542S-SM", "serie": "1181167", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "El accesorio se mantiene en su caja para el transporte.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_006": {"nombre": "Transductor ultrasónico", "codigo": "TR-006", "tipo": "end", "marca": "OLYMPUS", "modelo": "A543S-SM", "serie": "1186547", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "El accesorio se mantiene en su caja para el transporte.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_007": {"nombre": "Transductor ultrasónico", "codigo": "TR-007", "tipo": "end", "marca": "OLYMPUS", "modelo": "A540S-SM", "serie": "1177533", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Sin comentarios registrados.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_008": {"nombre": "Transductor ultrasónico", "codigo": "TR-008", "tipo": "end", "marca": "OLYMPUS", "modelo": "M1036", "serie": "1185442", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Sin comentarios registrados.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_tr_009": {"nombre": "Transductor de tapa dorada", "codigo": "TR-009", "tipo": "end", "marca": "Por confirmar", "modelo": "A540S", "serie": "Pendiente de confirmar", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Grabado A540S, 2.25/0.5 y lectura 626449, por confirmar en terreno. Esta lectura es distinta del serial del envase de TR-007.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_ac_003": {"nombre": "Juego de zapatas angulares", "codigo": "AC-003", "tipo": "end", "marca": "OLYMPUS / PANAMETRICS", "modelo": "Varios", "serie": "No consignado", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Se observan siete zapatas en F012/F013. Cinco envases documentan modelos y números de ítem. Las fotografías de los envases no representan piezas adicionales.", "cantidad": 7, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_019": {"nombre": "Estroboscopio", "codigo": "EQ-019", "tipo": "vibraciones", "marca": "SKF", "modelo": "TKRS 31", "serie": "Pendiente de confirmar", "estadoInv": "Funciona con pantalla rota", "propiedad": "CMP", "obs": "La pantalla está rota. Se indica gestionar la compra de un nuevo equipo.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_020": {"nombre": "Radio portátil 1", "codigo": "EQ-020", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5550e", "serie": "871XIG1654", "estadoInv": "Funcional", "propiedad": "CPF", "obs": "Equipo sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_021": {"nombre": "Radio portátil 2", "codigo": "EQ-021", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5050e", "serie": "807TWPE322", "estadoInv": "Operativa", "propiedad": "CMP", "obs": "Equipo sin observaciones. Modelo de placa LAH56JDC9SA1AN (F044).", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_022": {"nombre": "Radio portátil 3", "codigo": "EQ-022", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5050e", "serie": "807TTP2208", "estadoInv": "Funcional", "propiedad": "CMP", "obs": "Equipo sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_023": {"nombre": "Radio portátil 4", "codigo": "EQ-023", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5050e", "serie": "807TXRH930", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Equipo sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_024": {"nombre": "Radio portátil 5", "codigo": "EQ-024", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5050e", "serie": "807TTP1631", "estadoInv": "Sin prueba documentada", "propiedad": "CMP", "obs": "Equipo sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_eq_025": {"nombre": "Radio portátil 6", "codigo": "EQ-025", "tipo": "comunicacion", "marca": "Motorola", "modelo": "DGP 5050e", "serie": "807TYT8035", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Placa posterior fotografiada. No se observa una batería junto al equipo en esta toma.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_001": {"nombre": "Batería de radio 1", "codigo": "BT-001", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4409BR", "serie": "5000014CE1E1", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_002": {"nombre": "Radio y batería CPF 01", "codigo": "BT-002", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4409AR", "serie": "807TWPE322", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sin observaciones. Por corroborar: el serial registrado coincide con el radio EQ-021. Confirmar el serial propio de la batería.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_003": {"nombre": "Batería de radio 3", "codigo": "BT-003", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4544A", "serie": "807TTP2208", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sin observaciones. Por corroborar: el serial registrado coincide con el radio EQ-022. Confirmar el serial propio de la batería.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_004": {"nombre": "Batería de radio 4", "codigo": "BT-004", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4493A", "serie": "500002DCAD5D", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_005": {"nombre": "Batería de radio 5", "codigo": "BT-005", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4544A", "serie": "500002D927A3", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_bt_006": {"nombre": "Batería de radio 6", "codigo": "BT-006", "tipo": "comunicacion", "marca": "Motorola", "modelo": "PMNN4406BR", "serie": "50002D37C8D6", "estadoInv": "Operativa", "propiedad": "CMP", "obs": "Sin observaciones.", "cantidad": 1, "ubicacion": "Planta de Pellets", "activo": true}, "pel_sal_pc_sup": {"nombre": "Sala de monitoreo PC Supervisor", "codigo": "SAL-PC-SUP", "tipo": "informatica", "marca": "", "modelo": "IdeaPad 5 PRO 14A", "serie": "", "estadoInv": "Operativo", "propiedad": "CPF", "obs": "Propósito: Supervisor.", "cantidad": 1, "ubicacion": "Sala de monitoreo – Planta de Pellets", "activo": true}, "pel_sal_pant_2": {"nombre": "Pantalla 2 Sala de monitoreo", "codigo": "SAL-PANT-2", "tipo": "informatica", "marca": "", "modelo": "Samsung UN50AU7000G", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Supervisor.", "cantidad": 1, "ubicacion": "Sala de monitoreo – Planta de Pellets", "activo": true}, "pel_sal_pant_3": {"nombre": "Pantalla 3 Sala de monitoreo", "codigo": "SAL-PANT-3", "tipo": "informatica", "marca": "", "modelo": "Dell P2422H", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Supervisor.", "cantidad": 1, "ubicacion": "Sala de monitoreo – Planta de Pellets", "activo": true}, "pel_sal_pant_4": {"nombre": "Pantalla 4 Sala de monitoreo", "codigo": "SAL-PANT-4", "tipo": "informatica", "marca": "", "modelo": "Dell P2422H", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Supervisor.", "cantidad": 1, "ubicacion": "Sala de monitoreo – Planta de Pellets", "activo": true}, "pel_of_pc_1": {"nombre": "Oficina PC 1", "codigo": "OF-PC-1", "tipo": "informatica", "marca": "", "modelo": "Dell Core i7", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pc_2": {"nombre": "Oficina PC 2", "codigo": "OF-PC-2", "tipo": "informatica", "marca": "", "modelo": "Dell Core i5 Ultra", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pc_3a": {"nombre": "Oficina PC 3 (Dell)", "codigo": "OF-PC-3A", "tipo": "informatica", "marca": "", "modelo": "Dell Core i5", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Análisis vibraciones SKF. En el inventario figura como 'Oficina PC 3'.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pc_3b": {"nombre": "Oficina PC 3 (HP)", "codigo": "OF-PC-3B", "tipo": "informatica", "marca": "", "modelo": "HP Core i5", "serie": "", "estadoInv": "Operativo", "propiedad": "CPF", "obs": "Propósito: Resúmenes y análisis. En el inventario figura como 'Oficina PC 3'.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_ctrl_pc": {"nombre": "PC Controlador", "codigo": "CTRL-PC", "tipo": "informatica", "marca": "", "modelo": "Pavilion 15 Core i5", "serie": "", "estadoInv": "Operativo", "propiedad": "CPF", "obs": "Propósito: Monitoreo y control.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pant_1": {"nombre": "Oficina Pantalla 1", "codigo": "OF-PANT-1", "tipo": "informatica", "marca": "", "modelo": "Dell P2422H", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pant_2": {"nombre": "Oficina Pantalla 2", "codigo": "OF-PANT-2", "tipo": "informatica", "marca": "", "modelo": "Dell P2422H", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pant_3a": {"nombre": "Oficina Pantalla 3 (Dell)", "codigo": "OF-PANT-3A", "tipo": "informatica", "marca": "", "modelo": "Dell P2422H", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis. En el inventario figura como 'Oficina Pantalla 3'.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}, "pel_of_pant_3b": {"nombre": "Oficina Pantalla 3 (Samsung)", "codigo": "OF-PANT-3B", "tipo": "informatica", "marca": "", "modelo": "Samsung UN50AU7000G", "serie": "", "estadoInv": "Operativo", "propiedad": "CMP", "obs": "Propósito: Resúmenes y análisis. En el inventario figura como 'Oficina Pantalla 3'.", "cantidad": 1, "ubicacion": "Oficina – Planta de Pellets", "activo": true}};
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
      notifica('Nueva solicitud de cuenta – ' + nom, { Formulario: 'Solicitud de cuenta', Nombre: nom, Usuario: u, Faena: FAENAS[fae], Estado: 'Pendiente de validación', Fecha: new Date().toLocaleString('es-CL') });
      await auth.signOut(); S.registrando = false;
      pantallaLogin('Solicitud enviada. Un manager debe validar tu cuenta.', 'ok');
    } catch (e) { S.registrando = false; try { await auth.signOut(); } catch (_) { } pantallaRegistro(errTxt(e)); }
  };
}

/* ---------- Sesión ---------- */
function limpiarListeners() { S.listeners.forEach(f => { try { f(); } catch (_) { } }); S.listeners = []; S.registros = null; S.usuarios = null; S.activos = {}; S.vehiculos = {}; S.activosAll = {}; S.offActivos = null; }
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
  const cb = ref.on('value', sn => { S.activosAll = sn.val() || {}; S.activos = {}; S.vehiculos = {}; Object.entries(S.activosAll).forEach(([k, a]) => { if (a.eliminado) return; if (a.tipo === 'camioneta') S.vehiculos[k] = a; else S.activos[k] = a; }); if (S.modulo === 'inicio') { if (S.regsInicio) pintaInicio(); } else if (['nuevo', 'activos', 'vehiculos'].includes(S.tab)) render(); }, e => toast(errTxt(e)));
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
  if (multi) { fs.innerHTML = optsFaena(S.faena); fs.onchange = () => { S.regsInicio = null; S.faena = fs.value; localStorage.setItem('ce_faena', S.faena); S.registros = null; S.activos = {}; S.vehiculos = {}; S.activosAll = {}; CL.activoId = ''; CV.vehId = ''; CL.items = []; CL.fotos = []; attachActivos(); render(); }; }
  attachActivos(); S.listeners.push(() => S.offActivos && S.offActivos());
  const mn = $('#menu'); $('#btnMenu').onclick = () => mn.classList.toggle('open'); $('#menuBg').onclick = () => mn.classList.remove('open');
  ajustaHeader(); addEventListener('resize', ajustaHeader); addEventListener('orientationchange', () => setTimeout(ajustaHeader, 200)); if (window.ResizeObserver) new ResizeObserver(ajustaHeader).observe($('header.top'));
  new MutationObserver(etiquetaTablas).observe($('#view'), { childList: true, subtree: true });
  pintaMenu();
  mn.onclick = (e) => {
    const g = e.target.closest('button[data-g]');
    if (g) { if (S.modulo !== g.dataset.g) { S.modulo = g.dataset.g; S.registros = null; irTab(tabsDe(S.modulo)[0][0]); } return; }
    const b = e.target.closest('button[data-m]'); if (!b) return;
    if (S.modulo !== b.dataset.m) { S.modulo = b.dataset.m; S.registros = null; } irTab(b.dataset.t); mn.classList.remove('open');
  };
  S.modulo = 'inicio'; irTab('inicio');
}
function tabsDe(m) {
  if (m === 'camionetas') return esManager() ? [['nuevo', 'Nuevo checklist'], ['registros', 'Registros'], ['vehiculos', 'Camionetas']] : esIntermedio() ? [['registros', 'Registros'], ['vehiculos', 'Camionetas']] : [['nuevo', 'Nuevo checklist'], ['registros', 'Mis registros']];
  return esManager() ? [['nuevo', 'Nuevo checklist'], ['registros', 'Registros'], ['activos', 'Activos']]
    : esIntermedio() ? [['registros', 'Registros'], ['activos', 'Activos']]
    : [['nuevo', 'Nuevo checklist'], ['registros', 'Mis registros']];
}
const IC = {
  inicio: '<path d="M3 11 12 3l9 8M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5l-1 1-3-3-1 1 3 3-7.6 7.6a2.1 2.1 0 0 1-3-3l7.6-7.6-3-3 1-1 3 3 1-1a4 4 0 0 0-2-3z"/>',
  truck: '<path d="M2.5 16.5V7h11v9.5M13.5 10h4l3.5 3.5v3h-2.5M2.5 16.5H5M9 16.5h6.5"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.3c2 .8 3.2 2.7 3.2 5.7"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  panel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  nuevo: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v2H9zM12 10v6M9 13h6"/>',
  registros: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  activos: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
  vehiculos: '<path d="M2.5 16.5V7h11v9.5M13.5 10h4l3.5 3.5v3h-2.5M2.5 16.5H5M9 16.5h6.5"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>'
};
const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;
const TITULO_MOD = { equipos: 'Uso de Equipos', camionetas: 'Camionetas' };
function pintaMenu() {
  const g = (m, ic, t) => `<button class="rb" data-g="${m}" title="${t}">${ico(ic)}<span>${t}</span></button>`;
  const u = (m, ic, t, cl) => `<button class="rb ${cl || ''}" data-m="${m}" data-t="${m}" title="${t}">${ico(ic)}<span>${t}</span></button>`;
  $('#menu').innerHTML = '<nav id="rail">' + u('inicio', 'inicio', 'Inicio') + g('equipos', 'wrench', 'Equipos') + g('camionetas', 'truck', 'Camionetas') + (esManager() ? u('usuarios', 'users', 'Usuarios') : '') + u('consulta', 'mail', 'Consulta', 'fin') + '</nav><div id="subp"></div>';
}
function ajustaHeader() { document.documentElement.style.setProperty('--hh', $('header.top').offsetHeight + 'px'); }
function etiquetaTablas() { document.querySelectorAll('#view .tablewrap table').forEach(t => { const th = Array.from(t.querySelectorAll('thead th')).map(x => x.textContent.trim()); t.querySelectorAll('tbody tr').forEach(tr => Array.from(tr.children).forEach((td, i) => { if (td.tagName === 'TD' && td.getAttribute('data-l') === null) td.setAttribute('data-l', td.colSpan > 1 ? '' : (th[i] || '')); })); }); }
function sincMenu() {
  const mn = $('#menu'), grp = S.modulo === 'equipos' || S.modulo === 'camionetas';
  mn.classList.toggle('solo', !grp); document.documentElement.style.setProperty('--mw', grp ? '290px' : '78px');
  mn.querySelectorAll('#rail button[data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === S.modulo));
  const sp = $('#subp'); if (!sp) return;
  if (!grp) { sp.innerHTML = ''; sp.dataset.m = ''; return; }
  if (sp.dataset.m !== S.modulo) { sp.dataset.m = S.modulo; sp.innerHTML = `<div class="sg"><span>${TITULO_MOD[S.modulo]}</span>${ico('chev')}</div>` + tabsDe(S.modulo).map(t => `<button class="sb" data-m="${S.modulo}" data-t="${t[0]}">${ico(t[0])}<span>${t[1]}</span></button>`).join(''); }
}
function irTab(t) {
  if (S.modulo !== 'usuarios' && S.modulo !== 'consulta') S.menuAbierto = S.modulo; sincMenu();
  S.tab = t; document.querySelectorAll('#menu button[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.modulo && b.dataset.t === t));
  window.scrollTo(0, 0); render();
}
function render() {
  const v = $('#view');
  const mapa = S.modulo === 'inicio' ? { inicio: vInicio } : S.modulo === 'consulta' ? { consulta: vConsulta } : S.modulo === 'usuarios' ? { usuarios: vUsuarios } : S.modulo === 'camionetas' ? { nuevo: vNuevoCam, registros: vRegistros, vehiculos: vVehiculos } : { nuevo: vNuevo, registros: vRegistros, activos: vActivos, usuarios: vUsuarios };
  (mapa[S.tab] || vNuevo)(v);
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

/* ---------- Inicio: dashboard general ---------- */
const COL = { operativo: '#1b8a4b', observaciones: '#d98a00', fuera: '#C8102E', sin: '#b6c2d6' };
const DIA = 86400000;
const hace = (ts) => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'ahora'; if (m < 60) return 'hace ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'hace ' + h + ' h'; const d = Math.round(h / 24); return 'hace ' + d + (d === 1 ? ' día' : ' días'); };
const lista = (arr, n) => arr.slice(0, n).map(esc).join(', ') + (arr.length > n ? ' y ' + (arr.length - n) + ' más' : '');
function svgBarras(regs) {
  const h0 = hoy0(), dias = [];
  for (let i = 13; i >= 0; i--) dias.push({ t: h0 - i * DIA, op: 0, ob: 0 });
  regs.forEach(r => { const d = dias.find(x => r.ts >= x.t && r.ts < x.t + DIA); if (!d) return; if (r.estado === 'observaciones' || r.estado === 'fuera') d.ob++; else d.op++; });
  const W = 560, H = 210, pl = 30, pb = 26, pt = 10, pr = 6;
  const nice = Math.ceil(Math.max(4, ...dias.map(d => d.op + d.ob)) / 4) * 4, bw = (W - pl - pr) / 14, y = (v) => pt + (H - pt - pb) * (1 - v / nice);
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = nice / 4 * k; g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end" class="ax">${v}</text>`; }
  dias.forEach((d, i) => {
    const x = pl + i * bw + bw * .2, w = bw * .6, f = new Date(d.t), tot = d.op + d.ob; let acc = 0;
    [['op', COL.operativo], ['ob', COL.observaciones]].forEach(([k, c]) => { if (!d[k]) return; const y1 = y(acc + d[k]), y0 = y(acc); g += `<rect x="${x}" y="${y1}" width="${w}" height="${y0 - y1}" fill="${c}" rx="2"/>`; acc += d[k]; });
    g += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle" class="ax ${i === 13 ? 'hoy' : ''}">${f.getDate()}</text><rect x="${pl + i * bw}" y="${pt}" width="${bw}" height="${H - pt - pb}" fill="transparent"><title>${f.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })}: ${tot} checklist(s) — ${d.op} operativo, ${d.ob} con observaciones</title></rect>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Checklists por día, últimos 14 días">${g}</svg>`;
}
function svgDonut(c) {
  const seg = [['Operativo', c.op, COL.operativo], ['Con observaciones', c.ob, COL.observaciones], ['Sin registros', c.sin, COL.sin]];
  const tot = seg.reduce((a, x) => a + x[1], 0), R = 52, C = 2 * Math.PI * R; let off = 0, arcs = '';
  seg.forEach(([n, v, col]) => { if (!v) return; const len = v / tot * C; arcs += `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${col}" stroke-width="16" stroke-dasharray="${Math.max(len - 1.5, .5)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${n}: ${v}</title></circle>`; off += len; });
  return `<div class="dwrap"><svg viewBox="0 0 140 140" class="donut" role="img" aria-label="Estado actual de equipos y camionetas"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#e6ecf6" stroke-width="16"/>${arcs}<text x="70" y="70" text-anchor="middle" class="dn">${tot}</text><text x="70" y="86" text-anchor="middle" class="ds">activos</text></svg>
    <div class="lg">${seg.map(([n, v, col]) => `<span><i style="background:${col}"></i>${n}<b>${v}</b></span>`).join('')}</div></div>`;
}
function hbars(list, col) {
  const max = Math.max(1, ...list.map(x => x[1]));
  return list.length ? list.map(([n, v]) => `<div class="hb"><div class="hbt"><span>${esc(n)}</span><b>${v}</b></div><div class="hbb"><i style="width:${v / max * 100}%;background:${col}"></i></div></div>`).join('') : '<p class="muted">Sin fallas registradas en los últimos 30 días.</p>';
}
async function vInicio(v) {
  v.innerHTML = '<div class="card muted">Cargando resumen…</div>';
  try {
    S.regsInicio = await cargarRegistros(true);
    S.usersInicio = esManager() ? ((await db.ref('users').get()).val() || {}) : null;
    pintaInicio(v);
  } catch (e) { v.innerHTML = `<div class="msg err">${esc(errTxt(e))}</div>`; }
}
function pintaInicio(v) {
  v = v || $('#view'); if (S.modulo !== 'inicio') return;
  const regs = S.regsInicio || [], todo = verTodo(), ahora = Date.now(), h = hoy0();
  const delDia = regs.filter(r => r.ts >= h), r30 = regs.filter(r => r.ts >= ahora - 30 * DIA), r7 = regs.filter(r => r.ts >= ahora - 7 * DIA);
  const fecha = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const puedeCrear = !esIntermedio();
  const cab = `<div class="dh"><div><h2>Resumen de operación</h2><p class="muted">${esc(FAENAS[S.faena] || '')} · ${fecha}</p></div><button class="btn ghost sm" id="dRef">↻ Actualizar</button></div>`;
  const acc = puedeCrear ? `<div class="acc"><button class="btn" data-go="equipos:nuevo">🛠 Nuevo checklist de equipo</button><button class="btn" data-go="camionetas:nuevo">🛻 Nuevo checklist de camioneta</button></div>` : '';
  const tabla = (lst) => `<div class="tablewrap"><table><thead><tr><th>Fecha</th>${todo ? '<th>Trabajador</th>' : ''}<th>Activo</th><th>Estado</th></tr></thead><tbody>${lst.map((r, i) => `<tr class="click" data-i="${i}"><td>${fmt(r.ts)}</td>${todo ? `<td>${esc(r.nombre)}</td>` : ''}<td>${r.modulo === 'camioneta' ? '🛻' : '🛠'} ${esc(r.activoNombre)}<div class="muted">${esc(r.activoCodigo || '')}</div></td><td>${pill(r.estado)}${r.fallas ? `<div class="muted">${r.fallas} falla(s)</div>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Aún no hay registros.</td></tr>'}</tbody></table></div>`;
  let html = cab;
  const reciente = regs.slice(0, 8);
  if (!todo) {
    const fallas30 = r30.reduce((a, r) => a + (r.fallas || 0), 0);
    html += acc + `<div class="dg"><div class="kpi"><b>${delDia.length}</b><span>Mis checklists hoy</span></div><div class="kpi"><b>${r30.length}</b><span>Mis checklists (30 días)</span></div><div class="kpi ${fallas30 ? 'bad' : ''}"><b>${fallas30}</b><span>Fallas reportadas (30 días)</span></div></div>
      <div class="card"><h3>Mis checklists por día <span class="muted">(últimos 14 días)</span></h3>${svgBarras(regs)}</div>
      <div class="card"><h3>Mi actividad reciente</h3>${tabla(reciente)}</div>`;
  } else {
    const eq = Object.entries(S.activos).filter(([, a]) => a.activo !== false).map(([id, a]) => ({ id, a, mod: 'equipos' }));
    const ve = Object.entries(S.vehiculos).filter(([, a]) => a.activo !== false).map(([id, a]) => ({ id, a, mod: 'camionetas' }));
    const flota = eq.concat(ve), ultimo = {};
    regs.forEach(r => { if (!ultimo[r.activoId]) ultimo[r.activoId] = r; });
    const est = (x) => (ultimo[x.id] && ultimo[x.id].estado) || 'sin';
    const cnt = { op: 0, ob: 0, sin: 0 }; flota.forEach(x => { const e = est(x); cnt[e === 'operativo' ? 'op' : (e === 'observaciones' || e === 'fuera') ? 'ob' : 'sin']++; });
    const idsHoy = new Set(delDia.map(r => r.activoId));
    const sinEq = eq.filter(x => !idsHoy.has(x.id)), sinVe = ve.filter(x => !idsHoy.has(x.id));
    const cumpl = flota.length ? Math.round(flota.filter(x => idsHoy.has(x.id)).length / flota.length * 100) : 0;
    const porActivo = {}; r30.filter(r => r.fallas).forEach(r => { const k = r.activoNombre + (r.activoCodigo ? ' · ' + r.activoCodigo : ''); porActivo[k] = (porActivo[k] || 0) + 1; });
    const recurr = Object.entries(porActivo).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
    const pend = S.usersInicio ? Object.values(S.usersInicio).filter(u => u.estado === 'pendiente' && (S.perfil.faena === 'todas' || u.faena === S.perfil.faena)).length : 0;
    const al = [];
    if (recurr.length) al.push(['a', '🔁', `<b>Falla recurrente en ${recurr.length} activo(s)</b><small>${lista(recurr.map(([k, n]) => k + ' (' + n + ' registros con fallas / 30 días)'), 3)}</small>`, 'equipos:registros']);
    if (sinEq.length) al.push(['i', '⏱', `<b>${sinEq.length} equipo(s) sin checklist hoy</b><small>${lista(sinEq.map(x => x.a.nombre), 4)}</small>`, 'equipos:registros']);
    if (sinVe.length) al.push(['i', '⏱', `<b>${sinVe.length} camioneta(s) sin checklist hoy</b><small>${lista(sinVe.map(x => x.a.nombre), 4)}</small>`, 'camionetas:registros']);
    if (pend) al.push(['i', '👤', `<b>${pend} solicitud(es) de acceso por validar</b>`, 'usuarios:usuarios']);
    const alertas = al.length ? al.map(([n, ic, t, go]) => `<button class="al ${n}" data-go="${go}"><span class="ai">${ic}</span><span>${t}</span><span class="go">Ver ›</span></button>`).join('') : '<div class="msg ok">✔ Sin alertas: no hay fallas recurrentes.</div>';
    const cuenta = (lst) => { const m = {}; lst.forEach(r => (r.items || []).forEach(i => { if (i.r === 'falla') m[i.t] = (m[i.t] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6); };
    const camCards = ve.length ? `<div class="card"><h3>Estado de camionetas</h3><div class="vg">${ve.map(x => { const u = ultimo[x.id], e = est(x), c = COL[e] || COL.sin; return `<div class="vcard" style="--c:${c}"><b>${esc(x.a.nombre)}</b><span class="muted">${esc(x.a.codigo || '')}</span><div style="margin:6px 0">${u ? pill(e) : '<span class="muted">Sin registros</span>'}</div><div class="muted">${u ? 'Última revisión ' + hace(u.ts) + (u.km ? ' · ' + esc(Number(String(u.km).replace(',', '.')).toLocaleString('es-CL')) + ' km' : '') : 'Aún sin checklist'}</div></div>`; }).join('')}</div></div>` : '';
    html += acc + `<div class="card"><h3>Requiere atención</h3>${alertas}</div>
      <div class="dg"><div class="kpi"><b>${delDia.length}</b><span>Checklists hoy</span></div>
      <div class="kpi"><b>${cumpl}%</b><span>Cumplimiento hoy (${flota.filter(x => idsHoy.has(x.id)).length} de ${flota.length} activos)</span></div>
      <div class="kpi"><b>${cnt.ob}</b><span>Con observaciones ahora</span></div>
      <div class="kpi ${r7.reduce((a, r) => a + (r.fallas || 0), 0) ? 'bad' : ''}"><b>${r7.reduce((a, r) => a + (r.fallas || 0), 0)}</b><span>Fallas detectadas (7 días)</span></div></div>
      <div class="dc"><div class="card"><h3>Checklists por día <span class="muted">(últimos 14 días)</span></h3>${svgBarras(regs)}<div class="lg row2"><span><i style="background:${COL.operativo}"></i>Operativo</span><span><i style="background:${COL.observaciones}"></i>Con observaciones</span></div></div>
      <div class="card"><h3>Estado actual de los activos</h3>${svgDonut(cnt)}</div></div>
      <div class="dc2"><div class="card"><h3>Fallas más frecuentes <span class="muted">(30 días)</span></h3>${hbars(cuenta(r30), COL.fuera)}</div>
      <div class="card"><h3>Activos con más revisiones con falla <span class="muted">(30 días)</span></h3>${hbars(Object.entries(porActivo).sort((a, b) => b[1] - a[1]).slice(0, 6), COL.observaciones)}</div></div>
      ${camCards}<div class="card"><h3>Actividad reciente</h3>${tabla(reciente)}</div>`;
  }
  v.innerHTML = html;
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [m, t] = b.dataset.go.split(':'); if (S.modulo !== m) { S.modulo = m; S.registros = null; } irTab(t); });
  v.querySelectorAll('tr.click').forEach(tr => tr.onclick = () => detalle(reciente[+tr.dataset.i]));
  const rf = $('#dRef'); if (rf) rf.onclick = () => vInicio(v);
}

/* ---------- Nuevo checklist ---------- */
const CL = { fase: 'antes', activoId: '', items: [], fotos: [], firmado: false };
function vNuevo(v) {
  const act = Object.entries(S.activos).filter(([, a]) => a.activo !== false);
  const a = S.activos[CL.activoId];
  if (CL.activoId && !a) CL.activoId = '';
  const items = a ? itemsPara(a.tipo, CL.fase) : [];
  if (CL.items.length !== items.length || CL.items.some((x, i) => x.id !== items[i].id)) CL.items = items.map(i => ({ id: i.id, t: i.t, r: '', c: '' }));
  v.innerHTML = `<div class="card"><h2>Checklist de uso de equipo</h2>
    <label class="f">Momento</label><div class="seg" id="cFase"><button data-f="antes" class="ok ${CL.fase === 'antes' ? 'on' : ''}">Antes del uso</button><button data-f="despues" class="ok ${CL.fase === 'despues' ? 'on' : ''}">Después del uso</button></div>
    <label class="f">Equipo</label><select id="cAct"><option value="">— Selecciona un equipo —</option>${act.map(([id, x]) => `<option value="${id}" ${id === CL.activoId ? 'selected' : ''}>${esc(x.codigo ? x.codigo + ' · ' : '')}${esc(x.nombre)}${(x.fs || /^F\/S/.test(x.estadoInv || '')) ? ' (F/S)' : ''}</option>`).join('')}</select>
    ${!act.length ? '<div class="msg inf">No hay equipos cargados. Un manager debe crearlos en la pestaña Activos.</div>' : ''}
    <label class="f">Faena / lugar de trabajo</label><input type="text" id="cLugar" value="${esc(CL.lugar || '')}" placeholder="Ej: Mina Los Colorados – Planta">
  </div>
  ${a ? `<div class="card"><h3>Inspección · ${esc(TIPOS[a.tipo] || '')}</h3>${CL.items.map((it, i) => `<div class="item " data-i="${i}"><div class="t">${esc(it.t)}</div>
      <div class="seg"><button class="ok ${it.r === 'ok' ? 'on' : ''}" data-r="ok">✔ OK</button><button class="falla ${it.r === 'falla' ? 'on' : ''}" data-r="falla">✖ Falla</button><button class="na ${it.r === 'na' ? 'on' : ''}" data-r="na">N/A</button></div>
      ${it.r === 'falla' ? `<input type="text" class="cm" placeholder="Describe la falla (opcional)" value="${esc(it.c)}">` : ''}</div>`).join('')}</div>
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
  CL.estado = 'observaciones';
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
  if (!CL.fotos.length) err.push('Agrega al menos una foto.');
  if (!CL.estado) err.push('Selecciona el estado general.');
  if (!CL.firmado) err.push('Falta la firma del trabajador.');
  if (err.length) return alert('Falta completar:\n\n• ' + err.join('\n• '));
  const btn = $('#bEnviar'); btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    const id = db.ref(fp('registros/' + S.perfil.uid)).push().key;
    const reg = { faena: S.faena, ts: firebase.database.ServerValue.TIMESTAMP, uid: S.perfil.uid, nombre: S.perfil.nombre, usuario: S.perfil.username, activoId: CL.activoId, activoNombre: a.nombre, activoCodigo: a.codigo || '', tipo: a.tipo, fase: CL.fase, lugar, estado: CL.estado, obs: (CL.obs || '').trim(), items: CL.items.map(i => ({ t: i.t, r: i.r, c: i.c || '' })), nFotos: CL.fotos.length, fallas: CL.items.filter(i => i.r === 'falla').length, firma: firmaDataUrl() };
    const up = {}; up[fp('registros/' + S.perfil.uid + '/' + id)] = reg; up[fp('fotos/' + S.perfil.uid + '/' + id)] = CL.fotos;
    await db.ref().update(up);
    Object.assign(CL, { activoId: '', items: [], fotos: [], firmado: false, estado: '', obs: '' }); S.registros = null;
    notifica((ICONO_ESTADO[reg.estado] || '⚪') + ' ' + (ESTADOS[reg.estado] || [reg.estado])[0] + ' – Checklist de equipo – ' + reg.activoNombre, resumenReg('Check List de Uso de Equipos', reg));
    toast('✔ Checklist guardado'); irTab(esManager() ? 'registros' : 'registros');
  } catch (e) { btn.disabled = false; btn.textContent = 'Guardar checklist'; alert('No se pudo guardar: ' + errTxt(e)); }
}

/* ---------- Registros ---------- */
async function vRegistros(v) {
  v.innerHTML = '<div class="card muted">Cargando registros…</div>';
  try {
    const regs = (await cargarRegistros(true)).filter(r => (r.modulo === 'camioneta') === (S.modulo === 'camionetas'));
    const mgr = verTodo();
    v.innerHTML = `<div class="card noprint"><div class="row">
      <div><label class="f">Desde</label><input type="date" id="fD"></div><div><label class="f">Hasta</label><input type="date" id="fH"></div>
      <div><label class="f">Estado</label><select id="fE"><option value="">Todos</option>${Object.entries(ESTADOS).map(([k, x]) => `<option value="${k}">${x[0]}</option>`).join('')}</select></div>
      <div><label class="f">Buscar</label><input type="text" id="fQ" placeholder="equipo, usuario…"></div></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="fR">↻ Actualizar</button>${mgr ? '<button class="btn sm" id="fX">⬇ Exportar CSV</button>' : ''}<span class="muted">Faena: <b>${esc(FAENAS[S.faena])}</b></span></div></div>
      <div class="card"><div class="tablewrap"><table><thead><tr><th>Fecha</th>${mgr ? '<th>Trabajador</th>' : ''}<th>${S.modulo === 'camionetas' ? 'Camioneta' : 'Equipo'}</th><th>Momento</th><th>Estado</th></tr></thead><tbody id="tb"></tbody></table></div><p class="muted" id="cnt"></p></div>`;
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
    <p><b>${esc(r.activoNombre)}</b> (${esc(r.activoCodigo)}) · ${esc(TIPOS[r.tipo] || '')}<br>${r.modulo === 'camioneta' ? 'Km: ' + esc(r.km) + ' · Combustible: ' + esc(r.comb) + '<br>' : ''}Lugar: ${esc(r.lugar)}<br>Trabajador: ${esc(r.nombre)} (${esc(r.usuario)})<br>Estado: ${pill(r.estado)}</p>
    <table><tbody>${(r.items || []).map(i => `<tr><td>${esc(i.t)}${i.c ? `<div class="muted">↳ ${esc(i.c)}</div>` : ''}</td><td><b style="color:${i.r === 'ok' ? 'var(--ok)' : i.r === 'falla' ? 'var(--rojo)' : 'var(--mut)'}">${i.r === 'ok' ? 'OK' : i.r === 'falla' ? 'FALLA' : 'N/A'}</b></td></tr>`).join('')}</tbody></table>
    ${r.obs ? `<p><b>Observaciones:</b> ${esc(r.obs)}</p>` : ''}
    <h3 style="color:var(--azul)">Fotos</h3><div class="thumbs" id="mF"><span class="muted">Cargando fotos…</span></div>
    <h3 style="color:var(--azul)">Firma del trabajador</h3>${r.firma ? `<img src="${r.firma}" style="max-width:320px;width:100%;border:1px solid var(--bd);border-radius:10px">` : '<span class="muted">Sin firma</span>'}<div class="muted">${esc(r.nombre)} · ${fmt(r.ts)}</div></div></div>`;
  $('#mC').onclick = () => { root.innerHTML = ''; }; $('#mP').onclick = () => window.print();
  if ($('#mD')) $('#mD').onclick = async () => { if (!confirm('¿Eliminar este registro y sus fotos? No se puede deshacer.')) return; try { await db.ref().update({ [fp('registros/' + r.uid + '/' + r.id)]: null, [fp('fotos/' + r.uid + '/' + r.id)]: null }); root.innerHTML = ''; S.registros = null; vRegistros($('#view')); toast('Registro eliminado'); } catch (e) { alert(errTxt(e)); } };
  try {
    const f = (await db.ref(fp('fotos/' + r.uid + '/' + r.id)).get()).val() || [];
    $('#mF').innerHTML = f.map((s, i) => `<div class="thumb"><img src="${s}" data-z="${i}">${r.fotosLabels && r.fotosLabels[i] ? '<div class="muted" style="text-align:center;font-size:.72rem">' + esc(r.fotosLabels[i]) + '</div>' : ''}</div>`).join('') || '<span class="muted">Sin fotos</span>';
    $('#mF').onclick = (e) => { if (e.target.dataset.z != null) lightbox(f[+e.target.dataset.z]); };
  } catch (e) { $('#mF').innerHTML = `<span class="muted">${esc(errTxt(e))}</span>`; }
}

/* ---------- Activos (manager) ---------- */
const INVENTARIOS = () => ({ colorados: ACTIVOS_INVENTARIO, pellets: ACTIVOS_PELLETS }[S.faena] || {});
function vActivos(v) {
  const ro = !esManager();
  const lista = Object.entries(S.activos);
  const faltan = !ro ? Object.keys(INVENTARIOS()).filter(k => !(S.activosAll || {})[k]).length : 0;
  v.innerHTML = `${ro ? '' : `<div class="card"><h3>Agregar / editar equipo</h3><input type="hidden" id="aId">
    <div class="row"><div><label class="f">Nombre</label><input type="text" id="aN"></div><div><label class="f">Código</label><input type="text" id="aC"></div></div>
    <div class="row"><div><label class="f">Tipo</label><select id="aT">${Object.entries(TIPOS).map(([k, x]) => `<option value="${k}">${x}</option>`).join('')}</select></div><div><label class="f">Ubicación base</label><input type="text" id="aU"></div></div>
    <p class="row"><button class="btn" id="aG">Guardar equipo</button><button class="btn ghost" id="aL">Limpiar</button></p>
    ${faltan ? `<button class="btn ghost full" id="aS">Cargar inventario ${esc(FAENAS[S.faena])} (${faltan} activos)</button>` : ''}</div>`}
    <div class="card"><h3>Equipos · ${esc(FAENAS[S.faena])} (${lista.length})</h3><div class="tablewrap"><table><thead><tr><th>Código</th><th>Equipo</th><th>Tipo</th><th></th></tr></thead><tbody>${lista.map(([id, a]) => `<tr><td>${esc(a.codigo)}</td><td>${esc(a.nombre)}${a.cantidad > 1 ? ' <b>(x' + a.cantidad + ')</b>' : ''}<div class="muted">${esc([a.marca, a.modelo].filter(Boolean).join(' '))}${a.serie ? ' · S/N ' + esc(a.serie) : ''}${a.propiedad ? ' · ' + esc(a.propiedad) : ''}</div><div class="muted">${esc(a.ubicacion || '')}</div>${a.estadoInv && a.estadoInv !== 'Operativo' ? '<div class="muted" style="color:var(--rojo)">' + esc(a.estadoInv) + '</div>' : ''}</td><td>${esc(TIPOS[a.tipo] || '')}</td><td>${ro ? (a.activo === false ? '<span class="muted">Inactivo</span>' : '') : `<button class="btn ghost sm" data-e="${id}">Editar</button> <button class="btn sm ${a.activo === false ? 'ok' : 'ghost'}" data-x="${id}">${a.activo === false ? 'Activar' : 'Desactivar'}</button> <button class="btn red sm" data-del="${id}">Eliminar</button>`}</td></tr>`).join('')}</tbody></table></div></div>`;
  if (ro) return;
  const limpiar = () => { ['aId', 'aN', 'aC', 'aU'].forEach(i => $('#' + i).value = ''); };
  $('#aL').onclick = limpiar;
  $('#aG').onclick = async () => {
    const n = $('#aN').value.trim(); if (!n) return alert('Ingresa el nombre del equipo.');
    const id = $('#aId').value || db.ref(fp('activos')).push().key; const prev = S.activos[id] || {};
    try { await db.ref(fp('activos/' + id)).set(Object.assign({}, prev, { nombre: n, codigo: $('#aC').value.trim(), tipo: $('#aT').value, ubicacion: $('#aU').value.trim(), activo: prev.activo !== false })); toast('Equipo guardado'); } catch (e) { alert(errTxt(e)); }
  };
  if ($('#aS')) $('#aS').onclick = async () => { const up = {}; Object.entries(INVENTARIOS()).forEach(([k, a]) => { if (!(S.activosAll || {})[k]) up[fp('activos/' + k)] = a; }); try { await db.ref().update(up); toast('Inventario cargado'); } catch (e) { alert(errTxt(e)); } };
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


/* =====================================================================
   CHECK LIST DE CAMIONETAS
   ===================================================================== */
const LADOS = [
  { k: 'frontal', t: 'Frontal', tip: 'Párate a 3–4 m, frente al centro de la camioneta. Cámara a la altura del pecho y en horizontal. Debe verse completa, con la patente.' },
  { k: 'trasera', t: 'Trasera', tip: 'Párate a 3–4 m, detrás del centro de la camioneta. Debe verse la tolva, la tapa trasera y la patente.' },
  { k: 'izq', t: 'Lateral izquierdo (conductor)', tip: 'Párate a 3–4 m, a la altura de la puerta del conductor. Debe verse el costado completo, de punta a punta.' },
  { k: 'der', t: 'Lateral derecho (pasajero)', tip: 'Párate a 3–4 m, a la altura de la puerta del pasajero. Debe verse el costado completo, de punta a punta.' }
];
const ITEMS_CAM = [
  { id: 'neu', g: 'Seguridad', t: 'Neumáticos con presión y desgaste adecuados (incluye repuesto)', fase: 'ambas' },
  { id: 'fre', g: 'Seguridad', t: 'Frenos y freno de mano funcionan correctamente', fase: 'antes' },
  { id: 'dir', g: 'Seguridad', t: 'Dirección sin juego ni ruidos anormales', fase: 'antes' },
  { id: 'luc', g: 'Seguridad', t: 'Luces (bajas, altas, freno, retroceso, intermitentes) funcionando', fase: 'ambas' },
  { id: 'cin', g: 'Seguridad', t: 'Cinturones de seguridad en buen estado', fase: 'antes' },
  { id: 'bal', g: 'Seguridad', t: 'Baliza, antena/banderín y alarma de retroceso operativos', fase: 'ambas' },
  { id: 'ext', g: 'Seguridad', t: 'Extintor vigente y botiquín disponibles', fase: 'antes' },
  { id: 'kit', g: 'Seguridad', t: 'Gata, llave de ruedas y triángulos disponibles', fase: 'antes' },
  { id: 'par', g: 'Visibilidad y tablero', t: 'Parabrisas sin fisuras y limpiaparabrisas operativos', fase: 'ambas' },
  { id: 'esp', g: 'Visibilidad y tablero', t: 'Espejos retrovisores completos y regulados', fase: 'antes' },
  { id: 'vid', g: 'Visibilidad y tablero', t: 'Espejos y vidrios limpios', fase: 'ambas' },
  { id: 'tab', g: 'Visibilidad y tablero', t: 'Tablero sin alertas encendidas y bocina operativa', fase: 'antes' },
  { id: 'niv', g: 'Niveles y documentos', t: 'Niveles de aceite, refrigerante y líquido de frenos correctos', fase: 'antes' },
  { id: 'doc', g: 'Niveles y documentos', t: 'Documentación vigente (revisión técnica, permiso de circulación, seguro)', fase: 'antes' },
  { id: 'car', g: 'Carrocería y limpieza', t: 'Carrocería sin daños nuevos (comparar con las fotos)', fase: 'ambas' },
  { id: 'lim', g: 'Carrocería y limpieza', t: 'Cabina y tolva limpias y ordenadas', fase: 'despues' },
  { id: 'nov', g: 'Carrocería y limpieza', t: 'Daños, ruidos o fallas durante el uso fueron informados', fase: 'despues' }
];
const COMBUSTIBLE = ['Reserva', '1/4', '1/2', '3/4', 'Lleno'];
const CV = { fase: 'antes', vehId: '', items: [], fotos: {}, extras: [], km: '', comb: '', estado: '', obs: '' };

/* Bosquejos (SVG) – camioneta clara con logo CPF translúcido en las puertas (efecto "fantasma" para no ser invasivo) */
const SVG_DEFS = (p) => `<defs>
  <linearGradient id="${p}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".2" stop-color="#f1f3f7"/><stop offset=".52" stop-color="#e0e4ea"/><stop offset=".82" stop-color="#bcc4cf"/><stop offset="1" stop-color="#96a0ae"/></linearGradient>
  <linearGradient id="${p}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9bfd9"/><stop offset=".5" stop-color="#5c7ba3"/><stop offset="1" stop-color="#1d3150"/></linearGradient>
  <linearGradient id="${p}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c95a3"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".6" stop-color="#b6bfcb"/><stop offset="1" stop-color="#f4f6f9"/></linearGradient>
  <radialGradient id="${p}w" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f3f5f8"/><stop offset=".5" stop-color="#b3bcc9"/><stop offset="1" stop-color="#6c7686"/></radialGradient>
  <radialGradient id="${p}t" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#14171c"/><stop offset="1" stop-color="#363b45"/></radialGradient>
  <filter id="${p}f" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
const LOGO = (x, y, w) => `<g transform="translate(${x} ${y}) scale(${(w / 100).toFixed(3)})" opacity=".7"><g fill="none" stroke="#e11d2e" stroke-width="2.4" stroke-linecap="round"><path d="M70 6 A30 30 0 0 1 70 52"/><path d="M76 -2 A40 40 0 0 1 76 60"/><path d="M82 -10 A50 50 0 0 1 82 68" opacity=".8"/></g><text x="2" y="46" font-family="Arial Black,Arial,sans-serif" font-size="48" font-weight="900" font-style="italic" fill="#0b1f6b" textLength="92" lengthAdjust="spacingAndGlyphs">CPF</text><text x="3" y="60" font-family="Arial,sans-serif" font-size="8.6" font-weight="700" fill="#0b1f6b" textLength="90" lengthAdjust="spacing">INGENIERIA LTDA</text></g>`;
const FANTASMA = '.62';   // transparencia de la camioneta

function svgDonde(k) {
  const p = 'd' + k;
  const cam = { frontal: [60, 15, 90], trasera: [60, 177, -90], izq: [10, 92, 0], der: [110, 92, 180] }[k];
  const cone = { frontal: '60,24 26,50 94,50', trasera: '60,168 26,142 94,142', izq: '19,92 36,44 36,140', der: '101,92 84,44 84,140' }[k];
  const lin = { frontal: [43, 43, 77, 43], trasera: [43, 139, 77, 139], izq: [38, 50, 38, 134], der: [82, 50, 82, 134] }[k];
  const dist = { frontal: [75, 30], trasera: [77, 160], izq: [1, 118], der: [90, 118] }[k];
  return `<svg viewBox="0 0 120 190" class="sk" role="img" aria-label="Dónde pararse">${SVG_DEFS(p)}
    <polygon points="${cone}" fill="rgba(200,16,46,.12)" stroke="#C8102E" stroke-width=".8" stroke-dasharray="3 2"/>
    <ellipse cx="60" cy="96" rx="28" ry="53" fill="#0b1a33" opacity=".16" filter="url(#${p}f)"/>
    <g opacity="${FANTASMA}">
    <rect x="34" y="54" width="6" height="17" rx="2.4" fill="#1b1e24"/><rect x="80" y="54" width="6" height="17" rx="2.4" fill="#1b1e24"/><rect x="34" y="108" width="6" height="17" rx="2.4" fill="#1b1e24"/><rect x="80" y="108" width="6" height="17" rx="2.4" fill="#1b1e24"/>
    <path d="M36 72 L41 70 L41 77 L37 78Z" fill="#eef1f6" stroke="#7c8696" stroke-width=".6"/><path d="M84 72 L79 70 L79 77 L83 78Z" fill="#eef1f6" stroke="#7c8696" stroke-width=".6"/>
    <path d="M44 46 Q60 39 76 46 L79.5 63 L80.5 72 L80.5 132 Q80.5 139 73 139 L47 139 Q39.5 139 39.5 132 L39.5 72 L40.5 63 Z" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1"/>
    <path d="M47 51 Q54 55 53 62 M73 51 Q66 55 67 62" stroke="#c4ccd9" stroke-width="1" fill="none"/>
    <path d="M46 63 L74 63 L72 77 L48 77 Z" fill="url(#${p}g)" stroke="#14171c" stroke-width=".8"/><path d="M48.5 66 L60 66 L58 75 L48 75Z" fill="#fff" opacity=".22"/><path d="M49 70 L71 66" stroke="#14171c" stroke-width=".5"/>
    <rect x="48" y="77" width="24" height="20" rx="3.5" fill="url(#${p}b)" stroke="#c9d0db" stroke-width=".7"/><rect x="51" y="80" width="18" height="6" rx="2" fill="#fff" opacity=".6"/>
    <path d="M49 97 L71 97 L69.5 103 L50.5 103 Z" fill="url(#${p}g)" stroke="#14171c" stroke-width=".7"/>
    <rect x="43.5" y="105" width="33" height="31" rx="2.5" fill="#bcc4cf" stroke="#8b96a8" stroke-width=".7"/><rect x="43" y="106" width="34" height="2.8" rx="1.2" fill="#14171c"/>
    <g stroke="#9aa5b6" stroke-width=".8"><line x1="46" y1="112" x2="74" y2="112"/><line x1="46" y1="118" x2="74" y2="118"/><line x1="46" y1="124" x2="74" y2="124"/><line x1="46" y1="130" x2="74" y2="130"/></g>
    <rect x="43" y="47" width="7" height="3.2" rx="1.4" fill="#fff6cf" stroke="#b8a437" stroke-width=".4"/><rect x="70" y="47" width="7" height="3.2" rx="1.4" fill="#fff6cf" stroke="#b8a437" stroke-width=".4"/>
    <rect x="42.5" y="135" width="7" height="3" rx="1.2" fill="#c8102e"/><rect x="70.5" y="135" width="7" height="3" rx="1.2" fill="#c8102e"/></g>
    <text x="60" y="58" font-size="5.6" text-anchor="middle" fill="#0B2A5B" font-weight="800">FRENTE</text>
    <line x1="${lin[0]}" y1="${lin[1]}" x2="${lin[2]}" y2="${lin[3]}" stroke="#C8102E" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(${cam[0]} ${cam[1]}) rotate(${cam[2]})"><rect x="-8" y="-6" width="16" height="12" rx="3" fill="#C8102E"/><circle cx="3" cy="0" r="3.6" fill="#fff"/><circle cx="3" cy="0" r="1.6" fill="#0B2A5B"/><rect x="-5" y="-8" width="6" height="3" fill="#C8102E"/></g>
    <text x="${dist[0]}" y="${dist[1]}" font-size="7" fill="#C8102E" font-weight="700">3–4 m</text></svg>`;
}

function svgComo(k) {
  const p = 'c' + k;
  const rueda = (cx, cy) => {
    const spokes = [0, 72, 144, 216, 288].map(a => { const r = a * Math.PI / 180, r2 = r + .5, r3 = r - .12; const f = (rr, q) => `${(cx + Math.cos(rr) * q).toFixed(1)} ${(cy + Math.sin(rr) * q).toFixed(1)}`; return `<path d="M${f(r3, 5)} L${f(r3, 13.4)} L${f(r2, 13.4)} L${f(r2 - .2, 5)}Z" fill="#8f99a8" stroke="#5d6676" stroke-width=".5"/><path d="M${f(r3, 5.5)} L${f(r3, 12.6)}" stroke="#e8ecf2" stroke-width=".9" opacity=".8"/>`; }).join('');
    const nuts = [0, 72, 144, 216, 288].map(a => `<circle cx="${(cx + Math.cos((a + 36) * Math.PI / 180) * 6.6).toFixed(1)}" cy="${(cy + Math.sin((a + 36) * Math.PI / 180) * 6.6).toFixed(1)}" r="1.1" fill="#3a404b"/>`).join('');
    return `<circle cx="${cx}" cy="${cy}" r="24.5" fill="url(#${p}t)"/><circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#3b414c" stroke-width="2.2" stroke-dasharray="2.6 1.8"/><circle cx="${cx}" cy="${cy}" r="18.6" fill="none" stroke="#2a2e36" stroke-width="1.4"/><circle cx="${cx}" cy="${cy}" r="15" fill="#1a1d23"/><circle cx="${cx}" cy="${cy}" r="14.4" fill="url(#${p}w)" stroke="#6c7686" stroke-width=".8"/>${spokes}<circle cx="${cx}" cy="${cy}" r="5" fill="#2f353f"/><circle cx="${cx}" cy="${cy}" r="3.4" fill="url(#${p}w)"/>${nuts}`;
  };
  const lado = (k === 'izq' || k === 'der');
  let body = '';
  if (lado) {
    const mir = k === 'izq';
    const lx = (x, w) => mir ? 320 - x - w : x;      // los logos no se espejan, para que se lean bien
    body = `<ellipse cx="164" cy="134" rx="150" ry="6" fill="#0b1a33" opacity=".24" filter="url(#${p}f)"/>
    <g opacity="${FANTASMA}"><g ${mir ? 'transform="translate(320 0) scale(-1 1)"' : ''}>
      <path d="M112 108 L214 108 L214 124 L112 124Z" fill="#171a20" opacity=".9"/><path d="M130 112 L206 112" stroke="#3a404b" stroke-width="2"/>
      <path d="M28 104 L28 82 Q28 71 36 71 L119 71 L123 47 Q127 29 148 28 L194 28 Q205 28 213 40 L233 64 L282 70 Q298 74 299 88 L299 103 Q299 109 292 109 Z" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.3"/>
      <path d="M30 81 L119 81 L119 71 L36 71 Q30 71 30 78Z" fill="#c8cfda"/><path d="M30 71 L119 71" stroke="#fff" stroke-width="1.6" opacity=".9"/>
      <path d="M126 75 L228 71" stroke="#fff" stroke-width="1.8" opacity=".95"/><path d="M126 78 L228 74" stroke="#aab3c0" stroke-width="1"/><path d="M30 92 L122 92" stroke="#aab3c0" stroke-width="1"/>
      <path d="M233 64 L282 70" stroke="#aeb7c4" stroke-width="2"/><path d="M240 63 Q262 64 280 68" stroke="#fff" stroke-width="2.4" opacity=".85" fill="none"/>
      <path d="M130 44 Q133 31 148 30 L158 30 L158 60 L128 60Z" fill="url(#${p}g)" stroke="#14171c" stroke-width="1.8"/><path d="M134 44 Q137 34 148 33 L152 33 L142 58 L132 58Z" fill="#fff" opacity=".24"/>
      <path d="M163 30 L192 30 Q200 30 206 38 L215 60 L163 60Z" fill="url(#${p}g)" stroke="#14171c" stroke-width="1.8"/><path d="M167 33 L190 33 L171 58 L167 58Z" fill="#fff" opacity=".24"/><path d="M180 58 L196 33 L199 33 L184 58Z" fill="#fff" opacity=".12"/>
      <rect x="158.5" y="29" width="4.5" height="32" fill="#14171c"/>
      <g stroke="#7f8a9b" stroke-width="1" fill="none"><path d="M126 60 L126 103"/><path d="M213 60 L216 103"/><path d="M160.8 60 L160.8 103"/></g><g stroke="#fff" stroke-width=".7" opacity=".8"><path d="M127.2 62 L127.2 102"/><path d="M162 62 L162 102"/><path d="M214.2 62 L217 102"/></g>
      <rect x="146" y="68" width="10" height="3.2" rx="1.6" fill="url(#${p}c)" stroke="#6b7586" stroke-width=".4"/><rect x="198" y="68" width="10" height="3.2" rx="1.6" fill="url(#${p}c)" stroke="#6b7586" stroke-width=".4"/>
      <path d="M204 49 L219 45 L221 57 L208 61Z" fill="url(#${p}c)" stroke="#6b7586" stroke-width="1"/><path d="M208 50.5 L218 47.5 L219 55 L210 58Z" fill="#8aa0bf"/><rect x="214" y="45.8" width="5" height="1.6" fill="#ffb347"/>
      <rect x="100" y="76" width="9" height="12" rx="1.5" fill="#cdd4de" stroke="#9aa5b6" stroke-width=".6"/>
      <path d="M110 71 L111 49 Q112 41 119 41 L123 41" stroke="#14171c" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M111.6 70 L112.4 50" stroke="#5d6676" stroke-width=".9"/>
      <path d="M264 69 L294 77 L294 85 L262 81Z" fill="url(#${p}c)" stroke="#6b7586" stroke-width=".9"/><path d="M268 72 L290 78 L290 82 L267 79Z" fill="#141923"/><path d="M270 73.5 L288 78.4" stroke="#bfe3ff" stroke-width="1"/><ellipse cx="277" cy="77.5" rx="4" ry="2.4" fill="#4a5a78"/>
      <rect x="280" y="93" width="14" height="10" rx="2" fill="#14171c"/><circle cx="287" cy="98" r="3.2" fill="#fff3b8"/><circle cx="287" cy="98" r="1.4" fill="#fff"/>
      <rect x="266" y="102" width="33" height="8" rx="2.5" fill="#1a1d23"/><rect x="274" y="104" width="18" height="2.4" rx="1.2" fill="#6c7686"/>
      <rect x="26" y="101" width="15" height="9" rx="2.5" fill="#1a1d23"/><rect x="28" y="77" width="4.4" height="12" rx="1.6" fill="#c8102e" stroke="#7a0a1c" stroke-width=".6"/><rect x="29.5" y="78.5" width="1.6" height="9" fill="#ff8a98" opacity=".7"/>
      <path d="M124 102 L216 102 L216 109 L124 109Z" fill="#1a1d23"/>
      <path d="M42 109 A35 35 0 0 1 112 109Z" fill="#0f1217" stroke="#1a1d23" stroke-width="3"/><path d="M197 109 A35 35 0 0 1 267 109Z" fill="#0f1217" stroke="#1a1d23" stroke-width="3"/>
      ${rueda(77, 108)}${rueda(232, 108)}</g>${LOGO(lx(130, 28), 76, 28)}${LOGO(lx(166, 38), 76, 38)}</g>`;
    body = `<g transform="translate(0 22)">${body}</g>`;
  } else {
    const tr = k === 'trasera';
    const neumatico = `<rect x="80" y="90" width="15" height="42" rx="6.5" fill="#14171c"/><rect x="225" y="90" width="15" height="42" rx="6.5" fill="#14171c"/><g stroke="#3a404b" stroke-width="1.1"><path d="M82 98h11M82 106h11M82 114h11M82 122h11M227 98h11M227 106h11M227 114h11M227 122h11"/></g>`;
    body = `<g transform="translate(0 18)"><ellipse cx="160" cy="134" rx="100" ry="6" fill="#0b1a33" opacity=".24" filter="url(#${p}f)"/><g opacity="${FANTASMA}">
      ${tr ? `<path d="M112 48 Q115 28 134 26 L186 26 Q205 28 208 48Z" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.3"/><path d="M120 46 Q123 33 137 31 L183 31 Q197 33 200 46Z" fill="url(#${p}g)" stroke="#14171c" stroke-width="1.6"/><path d="M124 44 L142 32 L158 32 L140 44Z" fill="#fff" opacity=".22"/><path d="M160 32 L160 46" stroke="#14171c" stroke-width="1"/>
        <path d="M110 64 L110 36 Q110 29 117 29 L203 29 Q210 29 210 36 L210 64" stroke="#14171c" stroke-width="5.4" fill="none" stroke-linecap="round"/><path d="M111 62 L111 37" stroke="#5d6676" stroke-width="1"/>
        <rect x="96" y="50" width="128" height="58" rx="7" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.4"/><path d="M98 56 L222 56" stroke="#fff" stroke-width="1.6" opacity=".9"/><rect x="104" y="60" width="112" height="40" rx="4" fill="none" stroke="#aab3c0" stroke-width="1.2"/><rect x="146" y="62" width="28" height="6" rx="3" fill="url(#${p}c)" stroke="#6b7586" stroke-width=".5"/>
        <text x="160" y="80" font-size="8" text-anchor="middle" fill="#8b96a8" font-weight="800" letter-spacing="1.5">JMC</text>
        <rect x="98" y="55" width="12" height="38" rx="3.5" fill="#c8102e" stroke="#7a0a1c" stroke-width=".8"/><rect x="100" y="58" width="3" height="30" fill="#ff8a98" opacity=".7"/><rect x="210" y="55" width="12" height="38" rx="3.5" fill="#c8102e" stroke="#7a0a1c" stroke-width=".8"/><rect x="217" y="58" width="3" height="30" fill="#ff8a98" opacity=".7"/>
        <rect x="138" y="83" width="44" height="14" rx="1.5" fill="#fff" stroke="#6b7586" stroke-width="1"/><text x="160" y="93.5" font-size="8" text-anchor="middle" fill="#0B2A5B" font-weight="800">PATENTE</text>
        <rect x="90" y="106" width="140" height="15" rx="4.5" fill="#1a1d23"/><rect x="98" y="108" width="34" height="4.4" rx="2.2" fill="#7c8696"/><rect x="188" y="108" width="34" height="4.4" rx="2.2" fill="#7c8696"/><rect x="148" y="108" width="24" height="3" rx="1.5" fill="#3a404b"/>`
      : `<path d="M106 56 Q110 28 132 26 L188 26 Q210 28 214 56Z" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.3"/><path d="M113 54 Q117 34 134 32 L186 32 Q203 34 207 54Z" fill="url(#${p}g)" stroke="#14171c" stroke-width="1.8"/><path d="M121 52 L141 34 L163 34 L143 52Z" fill="#fff" opacity=".24"/><path d="M170 52 L188 34 L193 34 L176 52Z" fill="#fff" opacity=".12"/>
        <path d="M130 52 L164 36 M170 52 L198 38" stroke="#14171c" stroke-width="1.4"/><path d="M114 54 L128 36 M206 54 L192 36" stroke="#14171c" stroke-width="3.2"/>
        <path d="M94 56 L226 56 L233 84 L233 108 L87 108 L87 84Z" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.4"/><path d="M110 58 Q130 70 142 60M210 58 Q190 70 178 60" stroke="#fff" stroke-width="1.8" fill="none" opacity=".9"/><path d="M110 61 Q130 73 142 63M210 61 Q190 73 178 63" stroke="#aab3c0" stroke-width="1" fill="none"/>
        <path d="M117 71 L203 71 Q206 71 206 74 L203 98 L117 98 L114 74 Q114 71 117 71Z" fill="url(#${p}c)" stroke="#6b7586" stroke-width="1.2"/><path d="M120 76 L200 76 L203 96 L117 96Z" fill="#10141a"/>
        <g stroke="#454c58" stroke-width=".9"><path d="M122 82H198M121 88H199M120 93H200"/><path d="M130 76L128 96M140 76L139 96M150 76L150 96M160 76V96M170 76L170 96M180 76L181 96M190 76L192 96"/></g>
        <text x="160" y="73.4" font-size="5.2" text-anchor="middle" fill="#14171c" font-weight="900" letter-spacing="1.2">JMC</text>
        <path d="M94 65 L117 69 L115 85 L95 81Z" fill="#eef2f8" stroke="#6b7586" stroke-width="1"/><path d="M98 70 L113 73 L112 80 L98 77Z" fill="#141923"/><ellipse cx="105" cy="75.4" rx="5" ry="3" fill="#4a5a78"/><path d="M99 69 L112 71.6" stroke="#bfe3ff" stroke-width="1.1"/>
        <path d="M226 65 L203 69 L205 85 L225 81Z" fill="#eef2f8" stroke="#6b7586" stroke-width="1"/><path d="M222 70 L207 73 L208 80 L222 77Z" fill="#141923"/><ellipse cx="215" cy="75.4" rx="5" ry="3" fill="#4a5a78"/><path d="M221 69 L208 71.6" stroke="#bfe3ff" stroke-width="1.1"/>
        <rect x="90" y="96" width="140" height="22" rx="6" fill="url(#${p}b)" stroke="#7f8a9b" stroke-width="1.2"/><rect x="96" y="106" width="128" height="12" rx="4" fill="#1a1d23"/><rect x="128" y="109" width="64" height="5" rx="2" fill="#8b96a8"/>
        <rect x="140" y="98" width="40" height="11" rx="1.5" fill="#fff" stroke="#6b7586" stroke-width="1"/><text x="160" y="106.5" font-size="7" text-anchor="middle" fill="#0B2A5B" font-weight="800">PATENTE</text>
        <rect x="98" y="97" width="16" height="11" rx="3" fill="#14171c"/><circle cx="106" cy="102.5" r="3.4" fill="#fff3b8"/><circle cx="106" cy="102.5" r="1.5" fill="#fff"/><rect x="206" y="97" width="16" height="11" rx="3" fill="#14171c"/><circle cx="214" cy="102.5" r="3.4" fill="#fff3b8"/><circle cx="214" cy="102.5" r="1.5" fill="#fff"/>
        <path d="M84 60 L96 58 L98 76 L86 79Z" fill="url(#${p}c)" stroke="#6b7586" stroke-width="1"/><path d="M87 62 L95 60.5 L96 72 L88 74Z" fill="#8aa0bf"/><path d="M236 60 L224 58 L222 76 L234 79Z" fill="url(#${p}c)" stroke="#6b7586" stroke-width="1"/><path d="M233 62 L225 60.5 L224 72 L232 74Z" fill="#8aa0bf"/>`}
      ${neumatico}</g></g>`;
  }
  return `<svg viewBox="0 0 320 190" class="sk" role="img" aria-label="Cómo debe verse la foto">${SVG_DEFS(p)}
    <rect x="3" y="3" width="314" height="184" rx="10" fill="#f7f9fc" stroke="#0B2A5B" stroke-width="1.6" stroke-dasharray="6 4"/>
    <path d="M16 38v-22h22M304 38v-22h-22M16 152v22h22M304 152v22h-22" stroke="#C8102E" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${body}<text x="160" y="181" font-size="9" text-anchor="middle" fill="#667488">Vehículo completo dentro del recuadro</text></svg>`;
}

/* Vehículos (manager / solo lectura intermedio) */
function vVehiculos(v) {
  const ro = !esManager();
  const lista = Object.entries(S.vehiculos || {});
  v.innerHTML = `${ro ? '' : `<div class="card"><h3>Agregar / editar camioneta</h3><input type="hidden" id="vId">
    <div class="row"><div><label class="f">Patente</label><input type="text" id="vP" autocapitalize="characters" placeholder="Ej: ABCD-12"></div><div><label class="f">Marca y modelo</label><input type="text" id="vN" placeholder="Ej: Toyota Hilux"></div></div>
    <div class="row"><div><label class="f">Año</label><input type="text" id="vA" inputmode="numeric"></div><div><label class="f">Ubicación / asignación</label><input type="text" id="vU"></div></div>
    <p class="row"><button class="btn" id="vG">Guardar camioneta</button><button class="btn ghost" id="vL">Limpiar</button></p></div>`}
    <div class="card"><h3>Camionetas · ${esc(FAENAS[S.faena])} (${lista.length})</h3>${lista.length ? `<div class="tablewrap"><table><thead><tr><th>Patente</th><th>Vehículo</th><th></th></tr></thead><tbody>${lista.map(([id, a]) => `<tr><td><b>${esc(a.codigo)}</b></td><td>${esc(a.nombre)}<div class="muted">${esc(a.anio || '')} ${esc(a.ubicacion || '')}</div></td><td>${ro ? (a.activo === false ? '<span class="muted">Inactiva</span>' : '') : `<button class="btn ghost sm" data-e="${id}">Editar</button> <button class="btn sm ${a.activo === false ? 'ok' : 'ghost'}" data-x="${id}">${a.activo === false ? 'Activar' : 'Desactivar'}</button> <button class="btn red sm" data-del="${id}">Eliminar</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<span class="muted">Aún no hay camionetas registradas.</span>'}</div>`;
  if (ro) return;
  const limpiar = () => { ['vId', 'vP', 'vN', 'vA', 'vU'].forEach(i => $('#' + i).value = ''); };
  $('#vL').onclick = limpiar;
  $('#vG').onclick = async () => {
    const pat = $('#vP').value.trim().toUpperCase(), n = $('#vN').value.trim();
    if (!pat || !n) return alert('Ingresa la patente y la marca/modelo.');
    const id = $('#vId').value || db.ref(fp('activos')).push().key; const prev = S.vehiculos[id] || {};
    try { await db.ref(fp('activos/' + id)).set(Object.assign({}, prev, { nombre: n, codigo: pat, tipo: 'camioneta', anio: $('#vA').value.trim(), ubicacion: $('#vU').value.trim(), activo: prev.activo !== false })); toast('Camioneta guardada'); limpiar(); } catch (e) { alert(errTxt(e)); }
  };
  v.querySelector('tbody') && (v.querySelector('tbody').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.e) { const a = S.vehiculos[b.dataset.e]; $('#vId').value = b.dataset.e; $('#vP').value = a.codigo || ''; $('#vN').value = a.nombre; $('#vA').value = a.anio || ''; $('#vU').value = a.ubicacion || ''; window.scrollTo(0, 0); }
    if (b.dataset.del) { const a = S.vehiculos[b.dataset.del]; if (!confirm('¿Eliminar la camioneta ' + a.codigo + '?\n\nDejará de aparecer. Los checklists ya guardados se conservan.')) return; try { await db.ref(fp('activos/' + b.dataset.del)).update({ eliminado: true, activo: false, bajaTs: firebase.database.ServerValue.TIMESTAMP, bajaPor: S.perfil.username }); toast('Camioneta eliminada'); } catch (x) { alert(errTxt(x)); } }
    if (b.dataset.x) { const a = S.vehiculos[b.dataset.x]; try { await db.ref(fp('activos/' + b.dataset.x + '/activo')).set(a.activo === false); } catch (x) { alert(errTxt(x)); } }
  });
}

/* Nuevo checklist de camioneta */
function vNuevoCam(v) {
  const veh = Object.entries(S.vehiculos || {}).filter(([, a]) => a.activo !== false);
  const a = S.vehiculos[CV.vehId]; if (CV.vehId && !a) CV.vehId = '';
  const items = ITEMS_CAM.filter(i => i.fase === 'ambas' || i.fase === CV.fase);
  if (CV.items.length !== items.length || CV.items.some((x, i) => x.id !== items[i].id)) CV.items = items.map(i => ({ id: i.id, g: i.g, t: i.t, r: '', c: '' }));
  let grupo = '';
  v.innerHTML = `<div class="card"><h2>Check list de camioneta</h2>
    <label class="f">Momento</label><div class="seg" id="vFase"><button data-f="antes" class="ok ${CV.fase === 'antes' ? 'on' : ''}">Salida (antes del uso)</button><button data-f="despues" class="ok ${CV.fase === 'despues' ? 'on' : ''}">Retorno (después del uso)</button></div>
    <label class="f">Camioneta</label><select id="vSel"><option value="">— Selecciona una camioneta —</option>${veh.map(([id, x]) => `<option value="${id}" ${id === CV.vehId ? 'selected' : ''}>${esc(x.codigo)} · ${esc(x.nombre)}</option>`).join('')}</select>
    ${!veh.length ? '<div class="msg inf">No hay camionetas cargadas. Un manager debe crearlas en la pestaña Camionetas.</div>' : ''}
    <label class="f">Faena / lugar de trabajo</label><input type="text" id="vLugar" value="${esc(CV.lugar || '')}" placeholder="Ej: Mina Los Colorados – Planta">
    <div class="row"><div><label class="f">Kilometraje (km)</label><input type="text" id="vKm" inputmode="numeric" value="${esc(CV.km)}"></div><div><label class="f">Combustible</label><select id="vComb"><option value="">—</option>${COMBUSTIBLE.map(c => `<option ${CV.comb === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div></div>
  ${a ? `<div class="card"><h3>Inspección · ${esc(a.codigo)}</h3>${CV.items.map((it, i) => { const h = it.g !== grupo ? `<div class="muted" style="margin:10px 0 6px;font-weight:700;text-transform:uppercase">${esc(it.g)}</div>` : ''; grupo = it.g; return h + `<div class="item " data-i="${i}"><div class="t">${esc(it.t)}</div>
      <div class="seg"><button class="ok ${it.r === 'ok' ? 'on' : ''}" data-r="ok">✔ OK</button><button class="falla ${it.r === 'falla' ? 'on' : ''}" data-r="falla">✖ Falla</button><button class="na ${it.r === 'na' ? 'on' : ''}" data-r="na">N/A</button></div>
      ${it.r === 'falla' ? `<input type="text" class="cm" placeholder="Describe la falla (opcional)" value="${esc(it.c)}">` : ''}</div>`; }).join('')}</div>
    <div class="card"><h3>Fotografías de los 4 lados <span class="muted">(obligatorias)</span></h3>
      <img src="camioneta-ref.png" class="ref" alt="Camioneta de referencia JMC Vigus"><p class="muted">Sigue el bosquejo de cada lado: la figura de la izquierda muestra <b>dónde pararse</b> y la de la derecha <b>cómo debe verse</b> la foto. Cada foto queda con fecha, hora y patente.</p>
      <input type="file" id="vFile" accept="image/*" capture="environment" class="hide">
      <div class="lados">${LADOS.map(l => `<div class="lado ${CV.fotos[l.k] ? 'listo' : ''}"><h4>${l.t}</h4><div class="skrow">${svgDonde(l.k)}${CV.fotos[l.k] ? `<img src="${CV.fotos[l.k]}" class="foto" data-z="${l.k}">` : svgComo(l.k)}</div><p class="muted">${l.tip}</p><button class="btn ${CV.fotos[l.k] ? 'ghost' : ''} full" data-l="${l.k}">${CV.fotos[l.k] ? '↻ Repetir foto' : '📷 Tomar foto ' + l.t.toLowerCase().split(' (')[0]}</button></div>`).join('')}</div>
      <h3 style="margin-top:14px">Fotos adicionales <span class="muted">(daños, tablero, tolva – máx. 3)</span></h3>
      <div class="row"><button class="btn ghost" data-l="extra">📷 Agregar foto adicional</button></div><div class="thumbs" id="vExtras"></div></div>
    <div class="card"><h3>Resultado</h3>
      <label class="f">Estado general de la camioneta</label><select id="vEst"><option value="">— Selecciona —</option>${Object.entries(ESTADOS).map(([k, x]) => `<option value="${k}" ${CV.estado === k ? 'selected' : ''}>${x[0]}</option>`).join('')}</select>
      <label class="f">Observaciones</label><textarea id="vObs" placeholder="Novedades, daños, acciones tomadas…">${esc(CV.obs)}</textarea></div>
    <div class="card"><h3>Firma del trabajador</h3><p class="muted">Yo, <b>${esc(S.perfil.nombre)}</b>, declaro haber inspeccionado la camioneta y que la información registrada es veraz.</p>
      <canvas id="firma"></canvas><div class="row" style="margin-top:8px"><button class="btn ghost sm" id="bLimpia">Borrar firma</button></div></div>
    <div class="stickybar"><div class="in"><button class="btn red full" id="vEnviar">Guardar checklist</button></div></div>` : ''}`;
  $('#vFase').onclick = (e) => { const b = e.target.closest('button'); if (b) { CV.fase = b.dataset.f; vNuevoCam(v); } };
  $('#vSel').onchange = (e) => { CV.vehId = e.target.value; CV.items = []; vNuevoCam(v); };
  $('#vLugar').oninput = (e) => { CV.lugar = e.target.value; }; $('#vKm').oninput = (e) => { CV.km = e.target.value; }; $('#vComb').onchange = (e) => { CV.comb = e.target.value; };
  if (!a) return;
  v.querySelectorAll('.item').forEach(el => {
    const i = +el.dataset.i;
    el.querySelectorAll('.seg button').forEach(b => b.onclick = () => { CV.items[i].r = b.dataset.r; if (b.dataset.r !== 'falla') CV.items[i].c = ''; const f = CV.items.filter(x => x.r === 'falla'); if (f.length) CV.estado = 'observaciones'; else if (CV.items.every(x => x.r)) CV.estado = 'operativo'; const y = window.scrollY; vNuevoCam(v); window.scrollTo(0, y); });
    const cm = el.querySelector('.cm'); if (cm) cm.oninput = () => { CV.items[i].c = cm.value; };
  });
  let destino = null;
  v.querySelectorAll('button[data-l]').forEach(b => b.onclick = () => { destino = b.dataset.l; if (destino === 'extra' && CV.extras.length >= 3) return toast('Máximo 3 fotos adicionales'); $('#vFile').value = ''; $('#vFile').click(); });
  $('#vFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f || !destino) return;
    const lado = LADOS.find(l => l.k === destino); const etq = lado ? lado.t : 'Adicional';
    try { const img = await comprimir(f, `${fmt(Date.now())} · ${S.perfil.nombre} · ${a.codigo} · ${etq}`); if (lado) CV.fotos[destino] = img; else CV.extras.push(img); const y = window.scrollY; vNuevoCam(v); window.scrollTo(0, y); } catch (x) { toast(x.message); }
  };
  v.querySelectorAll('img.foto').forEach(im => im.onclick = () => lightbox(im.src));
  const ex = $('#vExtras'); ex.innerHTML = CV.extras.map((f, i) => `<div class="thumb"><img src="${f}" data-z="${i}"><button data-d="${i}">×</button></div>`).join('');
  ex.onclick = (e) => { const d = e.target.dataset; if (d.d != null) { CV.extras.splice(+d.d, 1); vNuevoCam(v); } else if (d.z != null) lightbox(CV.extras[+d.z]); };
  $('#vEst').onchange = (e) => { CV.estado = e.target.value; }; $('#vObs').oninput = (e) => { CV.obs = e.target.value; };
  initFirma(); $('#vEnviar').onclick = enviarCam;
}
async function enviarCam() {
  const a = S.vehiculos[CV.vehId]; const err = [];
  if (!a) err.push('Selecciona una camioneta.');
  const lugar = ($('#vLugar').value || '').trim(); if (!lugar) err.push('Indica la faena / lugar.');
  if (!/^\d+([.,]\d+)?$/.test((CV.km || '').trim())) err.push('Ingresa el kilometraje (solo números).');
  if (!CV.comb) err.push('Indica el nivel de combustible.');
  if (CV.items.some(i => !i.r)) err.push('Responde todos los ítems del checklist.');
  const faltan = LADOS.filter(l => !CV.fotos[l.k]).map(l => l.t); if (faltan.length) err.push('Faltan fotos: ' + faltan.join(', ') + '.');
  if (!CV.estado) err.push('Selecciona el estado general.');
  if (!CL.firmado) err.push('Falta la firma del trabajador.');
  if (err.length) return alert('Falta completar:\n\n• ' + err.join('\n• '));
  const btn = $('#vEnviar'); btn.disabled = true; btn.textContent = 'Guardando…';
  try {
    const id = db.ref(fp('registros/' + S.perfil.uid)).push().key;
    const fotos = LADOS.map(l => CV.fotos[l.k]).concat(CV.extras); const labels = LADOS.map(l => l.t).concat(CV.extras.map((_, i) => 'Adicional ' + (i + 1)));
    const reg = { modulo: 'camioneta', faena: S.faena, ts: firebase.database.ServerValue.TIMESTAMP, uid: S.perfil.uid, nombre: S.perfil.nombre, usuario: S.perfil.username, activoId: CV.vehId, activoNombre: a.nombre, activoCodigo: a.codigo, tipo: 'camioneta', fase: CV.fase, lugar, km: CV.km.trim(), comb: CV.comb, estado: CV.estado, obs: (CV.obs || '').trim(), items: CV.items.map(i => ({ t: i.t, r: i.r, c: i.c || '' })), nFotos: fotos.length, fotosLabels: labels, fallas: CV.items.filter(i => i.r === 'falla').length, firma: firmaDataUrl() };
    const up = {}; up[fp('registros/' + S.perfil.uid + '/' + id)] = reg; up[fp('fotos/' + S.perfil.uid + '/' + id)] = fotos;
    await db.ref().update(up);
    Object.assign(CV, { vehId: '', items: [], fotos: {}, extras: [], km: '', comb: '', estado: '', obs: '' }); S.registros = null;
    notifica((ICONO_ESTADO[reg.estado] || '⚪') + ' ' + (ESTADOS[reg.estado] || [reg.estado])[0] + ' – Checklist de camioneta – ' + reg.activoNombre, resumenReg('Check List de Camionetas', reg, { Kilometraje: reg.km, Combustible: reg.comb }));
    toast('✔ Checklist de camioneta guardado'); irTab('registros');
  } catch (e) { btn.disabled = false; btn.textContent = 'Guardar checklist'; alert('No se pudo guardar: ' + errTxt(e)); }
}

/* ---------- Correo (notificaciones y consultas) ---------- */
const CORREOS = (OPT.correosNotificacion && OPT.correosNotificacion.length) ? OPT.correosNotificacion : ['adrian.jofre@ndtcpf.cl'];
async function enviaCorreo(asunto, campos, replyTo) {
  const body = Object.assign({ _subject: asunto, _template: 'table', _captcha: 'false' }, campos);
  if (CORREOS.length > 1) body._cc = CORREOS.slice(1).join(',');
  if (replyTo) body._replyto = replyTo;
  const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(CORREOS[0]), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (/activat/i.test(j.message || '')) throw new Error('el correo de destino aún no está activado: abre el mensaje de FormSubmit en ' + CORREOS[0] + ' (revisa spam) y pulsa "Activate Form"');
  if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || 'El servicio de correo no respondió.');
  return j;
}
const notifica = (asunto, campos) => { try { enviaCorreo(asunto, campos).then(() => setTimeout(() => toast('📧 Aviso enviado a ' + CORREOS.join(', ') + ' (si no llega, revisa spam)'), 1800)).catch(e => setTimeout(() => toast('⚠ Guardado, pero el aviso por correo falló: ' + e.message), 1800)); } catch (_) { } };   // aviso en segundo plano: nunca bloquea el guardado
function resumenReg(titulo, reg, extra) {
  const fallas = (reg.items || []).filter(i => i.r === 'falla').map(i => '• ' + i.t + ': ' + (i.c || '')).join('\n');
  return Object.assign({ Formulario: titulo, Trabajador: reg.nombre, Usuario: reg.usuario, Faena: FAENAS[reg.faena] || reg.faena, [reg.modulo === 'camioneta' ? 'Camioneta' : 'Equipo']: reg.activoNombre + (reg.activoCodigo ? ' (' + reg.activoCodigo + ')' : ''), Momento: reg.fase === 'antes' ? 'Antes del uso' : 'Después del uso', Lugar: reg.lugar, 'Estado general': (ESTADOS[reg.estado] || [reg.estado])[0], 'Fallas': reg.fallas ? reg.fallas + '\n' + fallas : 'Sin fallas', Observaciones: reg.obs || '-', Fotos: reg.nFotos, Fecha: new Date().toLocaleString('es-CL') }, extra || {});
}
async function vConsulta(v) {
  const p = S.perfil;
  v.innerHTML = `<div class="card"><h2>✉️ Consulta al administrador</h2><p class="muted">Escribe tu consulta o problema. Se enviará por correo al administrador junto con tu nombre completo.</p>
    <label class="f">Nombre completo</label><input type="text" id="qNom" value="${esc(p.nombre)}" readonly>
    <div class="row"><div><label class="f">Usuario</label><input type="text" value="${esc(p.username)}" readonly></div><div><label class="f">Faena</label><input type="text" value="${esc(FAENAS[S.faena] || S.faena)}" readonly></div></div>
    <label class="f">Tipo de consulta</label><select id="qTipo"><option>Consulta general</option><option>Problema con un equipo o camioneta</option><option>Acceso o cuenta de usuario</option><option>Error en la plataforma</option><option>Otro</option></select>
    <label class="f">Mensaje</label><textarea id="qMsg" rows="6" placeholder="Describe tu consulta con el mayor detalle posible…"></textarea>
    <div id="qOut"></div><div style="margin-top:12px"><button class="btn" id="qEnv">Enviar consulta</button></div></div>
    ${esManager() ? '<div class="card"><h3>Diagnóstico de correo</h3><p class="muted">Envía un correo de prueba a ' + esc(CORREOS.join(', ')) + ' y muestra la respuesta exacta del servicio.</p><div id="tOut"></div><button class="btn ghost" id="tEnv">Enviar correo de prueba</button></div>' : ''}`;
  const tb = $('#tEnv'); if (tb) tb.onclick = async () => {
    const o = $('#tOut'); tb.disabled = true; o.innerHTML = '<div class="msg">Enviando…</div>';
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(CORREOS[0]), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ _subject: '🟢 Prueba de aviso – Control de Equipos', _template: 'table', _captcha: 'false', Mensaje: 'Correo de prueba enviado por ' + S.perfil.nombre, Fecha: new Date().toLocaleString('es-CL') }) });
      const t = await r.text(); o.innerHTML = '<div class="msg ' + (r.ok ? 'ok' : 'err') + '">Respuesta del servicio (HTTP ' + r.status + '):<br><code style="word-break:break-all">' + esc(t.slice(0, 500)) + '</code></div>';
    } catch (e) { o.innerHTML = '<div class="msg err">No se pudo contactar al servicio de correo: ' + esc(e.message) + '</div>'; }
    tb.disabled = false;
  };
  $('#qEnv').onclick = async () => {
    const msg = $('#qMsg').value.trim(), out = $('#qOut');
    if (msg.length < 5) { out.innerHTML = '<div class="msg err">Escribe tu consulta.</div>'; return; }
    const b = $('#qEnv'); b.disabled = true; b.textContent = 'Enviando…'; out.innerHTML = '';
    try {
      await enviaCorreo('Consulta al administrador – ' + p.nombre, { 'Nombre completo': p.nombre, Usuario: p.username, Rol: ROLES[p.rol] || p.rol, Faena: FAENAS[S.faena] || S.faena, Tipo: $('#qTipo').value, Mensaje: msg, Fecha: new Date().toLocaleString('es-CL') });
      $('#qMsg').value = ''; b.disabled = false; b.textContent = 'Enviar consulta';
      out.innerHTML = '<div class="msg ok">✔ Consulta enviada al administrador.</div>';
    } catch (e) { b.disabled = false; b.textContent = 'Enviar consulta'; out.innerHTML = '<div class="msg err">No se pudo enviar: ' + esc(e.message) + '. Tu mensaje sigue aquí, inténtalo de nuevo.</div>'; }
  };
}

/* ---------- Arranque ---------- */
if (!configurado) { pantallaSetup(); return; }
try {
  firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.database();
  auth.onAuthStateChanged(onSesion);
} catch (e) { $('#auth').innerHTML = `<div class="card"><div class="msg err">${esc(e.message)}</div></div>`; showOnly('auth'); }
})();
