# Proyecto Águila

Plataforma gratuita de oratoria, comunicación asertiva y liderazgo juvenil. La portada pública prepara un correo de inscripción. La persona interesada debe enviarlo. La dirección decide a quién admitir y le entrega un código individual por un medio privado.

## Desarrollo local

Usa Node 22.12 o superior y npm. Ejecuta `npm install`, `npm test`, `npm run build` y `npm run dev`. Abre http://localhost:5173. Si no hay dependencias, el último comando permite previsualizar la interfaz y el servidor sin WebGL mediante un renderizador local. Con dependencias carga React y Vite. La ruta de prueba /vista-estudiante solo existe en el servidor de desarrollo local.

Al iniciar el servidor de desarrollo por primera vez se generan dos valores aleatorios en .env.local. El valor AGUILA_ADMIN sirve para ingresar a la dirección desde «Ingresar al campus». El archivo .local conserva los enlaces en el servidor local. No subir ninguno de esos archivos.

## Producción en Vercel

Importa el repositorio con el preset Vite. Antes de publicar configura AGUILA_ADMIN y AGUILA_SIGNING_KEY como dos secretos aleatorios diferentes, solo del servidor, de 32 o más caracteres cada uno. Se puede generar cada uno con `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` en una terminal privada. No les agregues el prefijo VITE_. El campus devuelve 503 si faltan. Rotar la clave de firma invalida todos los códigos. Cada código puede reutilizarse durante 180 días. No existe revocación individual en esta versión.

La configuración opcional AGUILA_RESOURCES es un objeto JSON con claves m1 a m6 y valores con los campos url y meeting. El panel de dirección prepara ese JSON. Para actualizarlo en producción, guarda el valor en Vercel y despliega de nuevo. Sin almacenamiento compartido, modificar el formulario no modifica el despliegue. Los materiales educativos del repositorio público son visibles en el código. Las claves y los enlaces privados quedan fuera de Git.

## Alcance de la primera versión

El cuaderno e insignias quedan en localStorage por navegador y código. Evita información sensible. Un código compartido da acceso al campus a quien lo tenga. Las prácticas son autoevaluadas. La ruta desbloquea un hito presencial y no emite certificados. La dirección verifica la asistencia y entrega los certificados. No hay grabación de audio ni video, envío automático de correos ni base de datos de estudiantes.

## Créditos

Emblema facilitado por Proyecto Águila. Actividades y simulaciones adaptadas del boceto proporcionado. Iconos de Lucide bajo la licencia adjunta.
