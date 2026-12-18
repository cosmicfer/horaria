# Horaria · Cosmic Fer (versión de pago, solo texto)

Juicio de astrología horaria según William Lilly (*Christian Astrology*, 1647). Entrega **solo texto**: veredicto, consideraciones previas, significadores, perfección con fechas, Luna y dignidades. Sin carta dibujada y sin API de terceros. Casas Regiomontanus; términos egipcios y triplicidades de Dorotheus (tabla de Chris Brennan).

## Cómo funciona el cobro (una consulta = un código)
1. La persona paga con un enlace de pago de PagueloFacil.
2. Tú le entregas un código `HOR-XXXXXX-XXX-XXXXXX` (se generan en `/admin.html`).
3. Lo escribe en la página: primero llega a la **guía de cómo sí y cómo no preguntar** (el código se valida pero no se gasta), luego al formulario. Al enviar, el servidor calcula y devuelve el texto, y el código queda gastado.
El motor (`engine/`) solo vive en el servidor: no se publica en la carpeta `public/`.

## Publicar en Render (Web Service)
1. Sube el contenido de la carpeta a un repositorio de GitHub (puede ser **privado**).
2. En render.com: **New + → Web Service** → elige el repositorio.
3. Campos: Runtime **Node** · Build Command `npm install` · Start Command `npm start` · Instance Type **Free**.
4. En **Environment** agrega dos variables (textos largos y al azar, guárdalos): `CODE_SECRET` (mínimo 16 caracteres) y `ADMIN_KEY` (mínimo 12).
5. Crear. Al terminar, abre `https://TU-SERVICIO.onrender.com/admin.html`, escribe la `ADMIN_KEY` y genera códigos.
6. Crea en PagueloFacil el enlace de pago y pégalo en `public/js/config.js` (`PAY_LINK` y `PRICE_TEXT`). Cada cambio que subas a GitHub se republica solo.

## Límites que debes conocer
- **Almacenamiento:** el registro de códigos gastados se guarda en `data/used.txt`. En el plan gratuito de Render el disco no es permanente (confírmalo en su documentación): si el servicio se reinicia o se vuelve a publicar, un código ya usado podría volver a servir hasta que venza. Por eso conviene dar vigencia corta (7 días). Con un disco de pago, define `DATA_DIR` con la ruta del disco.
- Si cambias `CODE_SECRET`, todos los códigos anteriores dejan de valer.
- El plan gratuito se duerme; la primera consulta tarda más.
- Se bloquean 10 intentos fallidos por IP cada 15 minutos.
- Pendiente de verificar con datos reales: las posiciones planetarias usan `astronomy-engine` (en las pruebas se simulan). Compara la primera consulta con iPhemeris: el Ascendente aparece en las consideraciones y las posiciones, en "Planetas y dignidades".

## Estructura
`engine/` reglas y astronomía (privado) · `server/` servidor, códigos y cálculo · `public/` página, admin y estilos · `tests/` pruebas (`npm test`).

## Reglas implementadas
Radicalidad (hora planetaria, Asc <3°/≥27°, Luna en Vía Combusta, grados tardíos o vacía de curso, Saturno en 1/7, regente del Asc combusto, regente de la 7 en caída), significadores, perfección con fecha exacta (directa, traslación, colección), cambio de signo, refrenación, orbes de Lilly, prohibición, recepción y dignidades (cooperante: 2 puntos, regente de la secta: 3; pesos propios).
