# Control de Equipos – Checklist con fotos y firma

App web (PC y smartphone) con Firebase Authentication + Realtime Database.
Archivos: `index.html`, `app.js`, `firebase-config.js`, `database.rules.json`.

## Puesta en marcha (≈15 min)

1. **Crear proyecto** en https://console.firebase.google.com
2. **Agregar app Web** (</>) y copiar los datos a `firebase-config.js`.
3. **Authentication → Sign-in method →** activar **Correo electrónico/contraseña**.
4. **Realtime Database → Crear base de datos** (elige la región) → pestaña **Reglas** → pegar el contenido de `database.rules.json` → Publicar.
5. **Primer manager** (una sola vez):
   - Abre la app y usa "Solicitar acceso" para crear tu usuario.
   - En Realtime Database → `users/<tu uid>` cambia `rol` a `manager`, `estado` a `activo` y `faena` a `todas`.
   - Desde ahí validas y creas al resto desde la pestaña **Usuarios**.
6. **Publicar online**: Hosting de Firebase (`firebase init hosting` + `firebase deploy`) u otro hosting estático (HTTPS obligatorio para usar la cámara).
7. Authentication → Settings → **Authorized domains**: agrega tu dominio de hosting.

## Faenas y perfiles
Faenas: `colorados` (Mina Los Colorados) y `pellets` (Planta de Pellets). Cada usuario pertenece a una faena y solo accede a sus datos (lo exigen las reglas de la base de datos). `todas` (solo para manager/intermedio) permite cambiar de faena desde la cabecera.

| | Invitado | Intermedio | Manager |
|---|---|---|---|
| Hacer checklist (fotos + firma) | ✔ | – | ✔ |
| Ver registros | solo los propios | todos de su faena | todos de su faena |
| Panel, ver activos, exportar CSV | – | ✔ (solo lectura) | ✔ |
| Editar/eliminar activos y registros, gestionar usuarios | – | – | ✔ |

## Notas
- Los usuarios se guardan como `usuario@checklist-equipos.app` (no se envían correos).
- Las fotos se comprimen (máx. 1100 px, JPEG) y se guardan en la base (`/fotos`), con fecha, nombre y equipo estampados. Si prefieres Firebase Storage (requiere plan Blaze), se puede migrar.
- Los registros no se pueden modificar una vez guardados (solo el manager puede eliminarlos).
- Los ítems del checklist por tipo de equipo están en `app.js` (`COMUNES` / `ESPECIFICOS`).

## Correos (consultas y avisos)
- Menú inferior "Consulta al administrador": envía nombre completo, usuario, faena y mensaje a `adrian.jofre@ndtcpf.cl`.
- Cada checklist de equipo, de camioneta y cada solicitud de cuenta envía un aviso por correo a los destinatarios de `correosNotificacion` (en `firebase-config.js`).
- Se usa FormSubmit.co. El primer envío manda un correo de activación a esa casilla: hay que pulsar "Activate Form" una sola vez.
