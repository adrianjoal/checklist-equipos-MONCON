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
   - En Realtime Database → `users/<tu uid>` cambia `rol` a `manager` y `estado` a `activo`.
   - Desde ahí validas y creas al resto desde la pestaña **Usuarios**.
6. **Publicar online**: Hosting de Firebase (`firebase init hosting` + `firebase deploy`) u otro hosting estático (HTTPS obligatorio para usar la cámara).
7. Authentication → Settings → **Authorized domains**: agrega tu dominio de hosting.

## Perfiles
| | Invitado | Manager |
|---|---|---|
| Hacer checklist (fotos + firma) | ✔ | ✔ |
| Ver registros | solo los propios | todos |
| Panel, exportar CSV, eliminar registros | – | ✔ |
| Gestionar equipos y usuarios | – | ✔ |

## Notas
- Los usuarios se guardan como `usuario@checklist-equipos.app` (no se envían correos).
- Las fotos se comprimen (máx. 1100 px, JPEG) y se guardan en la base (`/fotos`), con fecha, nombre y equipo estampados. Si prefieres Firebase Storage (requiere plan Blaze), se puede migrar.
- Los registros no se pueden modificar una vez guardados (solo el manager puede eliminarlos).
- Los ítems del checklist por tipo de equipo están en `app.js` (`COMUNES` / `ESPECIFICOS`).
