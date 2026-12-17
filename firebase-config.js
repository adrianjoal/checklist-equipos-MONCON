// ============================================================
//  CONFIGURACIÓN DE FIREBASE  (pega aquí los datos de tu proyecto)
//  Consola Firebase > Configuración del proyecto > Tus apps > Web
// ============================================================
window.FIREBASE_CONFIG = {
  apiKey: "PEGA_AQUI_TU_API_KEY",
  authDomain: "TU-PROYECTO.firebaseapp.com",
  databaseURL: "https://TU-PROYECTO-default-rtdb.firebaseio.com",
  projectId: "TU-PROYECTO",
  appId: "PEGA_AQUI_TU_APP_ID"
};

window.APP_OPCIONES = {
  nombreEmpresa: "CPF Ingeniería",
  tituloApp: "Control de Equipos",
  permitirAutoRegistro: true,   // true: cualquiera puede solicitar cuenta (queda "pendiente" hasta que un manager la valide)
  maxFotos: 6,
  dominioInterno: "checklist-equipos.app" // el usuario "jperez" se guarda como jperez@checklist-equipos.app
};
