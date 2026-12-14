# Proyecto Águila

Plataforma gratuita de oratoria, comunicación asertiva y liderazgo juvenil. La portada pública prepara un correo de inscripción. La persona interesada debe enviarlo. La dirección decide a quién admitir y le entrega un código individual por un medio privado.

## Desarrollo local

Usa Node 22.12 o superior y npm. Ejecuta `npm install`, `npm test`, `npm run build` y `npm run dev`. Abre http://localhost:5173. Si no hay dependencias, el último comando permite previsualizar la interfaz y el servidor sin WebGL mediante un renderizador local. Con dependencias carga React y Vite. La ruta de prueba /vista-estudiante solo existe en el servidor de desarrollo local.

Al iniciar el servidor de desarrollo por primera vez se generan dos valores aleatorios en .env.local. El valor AGUILA_ADMIN sirve para ingresar a la dirección desde «Ingresar al campus». El archivo .local conserva los enlaces en el servidor local. No subir ninguno de esos archivos.

## Producción en Vercel

Importa el repositorio con el preset Vite. Antes de publicar configura AGUILA_ADMIN y AGUILA_SIGNING_KEY como dos secretos aleatorios diferentes, solo del servidor, de 32 o más caracteres cada uno. Se puede generar cada uno con `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` en una terminal privada. No les agregues el prefijo VITE_. El campus devuelve 503 si faltan. Rotar la clave de firma invalida todos los códigos. Cada código puede reutilizarse durante 180 días. No existe revocación individual en esta versión.

## Sincronización con Supabase

El proyecto de Vercel está conectado a Supabase en producción. Las variables necesarias son POSTGRES_URL, SUPABASE_URL y SUPABASE_SECRET_KEY. La conexión no requiere introducir claves privadas en el navegador. No publiques el archivo de entorno.

El paso previo a la compilación aplica server/schema.sql en producción y comprueba permisos, aislamiento de perfiles y conservación del mayor avance. Un fallo impide activar la nueva versión. Las tablas tienen RLS activado y no se conceden accesos a los roles anon ni authenticated. El servidor valida cada código y determina el perfil. Tanto el contenido pedagógico como el código fuente son públicos. Los enlaces de las clases se entregan únicamente a los usuarios con acceso al campus.

En Dirección, selecciona un módulo y pulsa «Publicar enlaces». Para retirar un enlace deja vacío el campo correspondiente y guarda. Los cambios se reflejan al abrir el módulo, actualizar la ruta o volver a entrar. Usa una invitación por estudiante, sin compartirla. Quien la tenga recuperará el mismo avance. Si se cambia de código, el perfil también cambia.

Al entrar, el campus conserva el mayor número de módulos completados entre Supabase y la copia local del mismo código. El primer acceso tras la actualización debe hacerse en el navegador que conserva el progreso anterior. Las insignias dependen de ese número. El botón «Actualizar» permite volver a intentar una sincronización pendiente. Se almacena un identificador derivado del código, el número de módulos completados y la fecha de actualización. Los apuntes se conservan solo en el navegador del estudiante.

La práctica es autoevaluada. El progreso orienta al estudiante y no sustituye la verificación de asistencia ni acredita oficialmente la aprobación del curso. La dirección entrega los certificados en la jornada presencial. No hay grabación, envío automático de correos ni registro de datos personales de inscripción en estas tablas.

## Créditos

Emblema facilitado por Proyecto Águila. Actividades y simulaciones adaptadas del boceto proporcionado. Iconos de Lucide bajo la licencia adjunta.
