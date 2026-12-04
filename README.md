# Weldor OS

Prólogo jugable para el lanzamiento. Los documentos del juego mencionan títulos de Instagram. Los posts se publican desde la cuenta de la campaña cuando el juego esté listo para abrirse.

## Prueba

Servir el directorio por HTTP y abrir `/pruebas.html`. La vista de pruebas tiene su propia partida, simula tres días desde la purga y prescinde de envíos y contadores de producción. La portada `/` consulta los datos de publicación reales. GitHub Pages puede servir la interfaz estática; el contador público y los correos requieren Cloudflare Pages Functions.

## Cloudflare Pages

Conectar el repositorio a Pages con el directorio raíz como salida estática y sin comando de compilación. Crear una D1, aplicar `migrations/0001_campaign.sql`, y vincularla como `WELDOR_DB` en la sección de bindings. Añadir las variables `LAUNCH_AT` (fecha ISO 8601 con zona horaria), `BOOK_URL` (HTTPS) y `PRIVACY_URL` (HTTPS, aviso de privacidad y contacto para retirar el consentimiento). Volver a desplegar. La función entrega el enlace del libro cuando llega el momento del lanzamiento.

Los correos y fechas de consentimiento quedan en la tabla privada `subscribers`; no hay API pública de listado. El autor consulta o exporta esa tabla desde D1. Para que el correo llegue al lanzamiento, queda conectar el proveedor de envío y un remitente, y programar la campaña a la lista con el consentimiento recogido. Mantener el aviso con el vínculo de baja o contacto.

Las pistas de Instagram se publican antes de anunciar la apertura, junto con un aviso que explique que el juego combina el perfil y la web. El archivo con soluciones está fuera del repositorio.
