// ============================================================
//  CONFIGURACIÓN DE FIREBASE  (pega aquí los datos de tu proyecto)
//  Consola Firebase > Configuración del proyecto > Tus apps > Web
// ============================================================
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD8_tMLwstGOnxdDk70t1ddq2j-8nGzOKc",
  authDomain: "checklist-equipos-moncon.firebaseapp.com",
  databaseURL: "https://checklist-equipos-moncon-default-rtdb.firebaseio.com",
  projectId: "checklist-equipos-moncon",
  storageBucket: "checklist-equipos-moncon.firebasestorage.app",
  messagingSenderId: "753802111891",
  appId: "1:753802111891:web:9d934886431f0daa889666"
};

window.APP_OPCIONES = {
  nombreEmpresa: "CPF Ingeniería",
  tituloApp: "Control de Equipos",
  permitirAutoRegistro: true,   // true: cualquiera puede solicitar cuenta (queda "pendiente" hasta que un manager la valide)
  correosNotificacion: ["adrian.jofre@ndtcpf.cl"], // reciben aviso de cada checklist, solicitud de cuenta y consulta (agrega más correos a la lista)
  maxFotos: 6,
  dominioInterno: "checklist-equipos.app" // el usuario "jperez" se guarda como jperez@checklist-equipos.app
};
