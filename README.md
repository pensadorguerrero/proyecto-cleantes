# Proyecto Cleantes
**Gobierna tus actos, construye tu carácter.**

PWA en español, sin dependencias, sin cuenta, con datos locales. Contiene 29 hábitos iniciales, cantidades parciales, descansos, rachas, calendario editable, estadísticas, virtudes, diario, biblioteca, logros y balance semanal.

## Empezar
- En **Perfil**, elige el nombre del saludo, el tema y los hábitos que quieres conservar. Los nombres personales no vienen incrustados en la app pública.
- En **Hoy**, toca el círculo junto a un hábito para completarlo o desmarcarlo. Para anotar una cantidad parcial, observación o un descanso, toca **···**.
- La puntuación es la media del progreso de los hábitos programados, excluyendo los descansos. La racha cuenta días con al menos un hábito completado y salta descansos completos o días sin programación. Los cambios de objetivo, horario o eliminación se aplican desde el día actual; no reescriben los días previos.
- El balance del domingo se calcula con el registro del dispositivo al abrir **Estadísticas**: el domingo muestra la semana en curso; de lunes a sábado, la última semana cerrada.

## Publicar una copia en GitHub Pages
1. Los archivos de la app ya están en la raíz del repositorio. No subas tus copias JSON ni los CSV personales. Para habilitar Pages en un repositorio privado, comprueba si tu plan de GitHub lo permite.
2. En **Settings → Pages**, elige **Deploy from a branch**, `main` y `/(root)`, y pulsa **Save**.
3. Abre la dirección HTTPS que muestra GitHub en ese apartado. El sitio funciona bajo una ruta de repositorio: todos los recursos usan rutas relativas.
4. Si publicas una actualización, cambia el número en `CACHE` dentro de `sw.js` para renovar la caché.

[Documentación oficial de GitHub Pages](https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Instalar y usar sin conexión
- **Android (Chrome)**: menú del navegador → **Instalar aplicación** o **Añadir a pantalla de inicio**.
- **iPhone (Safari)**: **Compartir → Añadir a pantalla de inicio**. Confirma la instalación.
- Abre la app alojada una primera vez con conexión para que su service worker descargue los recursos. Para verificar: abre la app, espera a que cargue, activa el modo avión y vuelve a abrirla. Los registros y la app no requieren red una vez preparados; los enlaces de la biblioteca sí.
- La página local abierta directamente desde el disco no instala el service worker. Para probarla en ordenador, desde la raíz ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000/`.

## Recordatorios
**Perfil → Recordatorios**: ajusta los horarios, guarda los cambios y prueba el botón de permiso. Los avisos de la app requieren que esté abierta y que el navegador permita mostrarlos. No hay un servidor Web Push. Para recibir avisos con la app cerrada, exporta el calendario `.ics`, impórtalo en el calendario del dispositivo, y confirma que se importaron sus alarmas. No vuelvas a importar sin quitar antes los eventos anteriores si el calendario no los actualiza. Zona horaria: Europe/Madrid.

[Notificaciones y funcionamiento en segundo plano (MDN)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation).

## Privacidad y exportación
- El sitio puede ser público; tus registros se almacenan en IndexedDB en el navegador, sin un servidor de datos y sin sincronización entre dispositivos. Existe un almacenamiento alternativo si IndexedDB está bloqueado, y se indica el modo en Perfil.
- Para cambiar de dispositivo, exporta un **JSON** desde **Perfil** e impórtalo en el otro. Hacerlo sustituye el registro de destino, previa confirmación. La copia contiene datos personales legibles: no la subas a un repositorio.
- En **Estadísticas** puedes exportar el periodo a **CSV** o seleccionar **Guardar como PDF** en el cuadro de impresión del sistema.
- Borrar los datos del navegador borra el cuaderno local. Haz copias periódicas.

## Código y pruebas
La raíz contiene la app lista para servir. No requiere compilación. Pruebas del modelo: `node --test core.test.cjs` (Node 22 o superior).
