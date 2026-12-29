# Bazar de SaikiTeck

Catálogos digitales para comerciantes. Esta rama es la versión nueva; la aplicación anterior sigue en `main`.

## Probar en tu computadora

Necesitas Node 24 y Java 21 o posterior. Todo corre con un Firebase simulado: no toca el proyecto real ni cuesta.

```sh
npm install
npm run firebase   # terminal 1: Firebase simulado
npm run ejemplo    # terminal 2: crea al administrador (una vez por arranque)
npm run dev        # terminal 2: abre http://localhost:5173/admin
```

Entra con `admin@ejemplo.mx` y `bazar-local`. Los correos no salen de verdad: el enlace para elegir contraseña aparece en la terminal 1.

## Revisar

```sh
npm test               # enlaces, textos y pedidos
npm run test:reglas    # permisos de la base de datos
npm run build          # tipos y versión para publicar
```

## Cómo está organizado

- `firestore.rules`: quién puede leer y cambiar cada dato. Es la protección real; ocultar un botón no basta.
- `src/vendedores.ts`: altas, suspensiones y enlaces.
- `src/catalogo.ts`: productos, categorías y datos de contacto de cada negocio.
- `src/textos.ts`: limpia lo que escribe el vendedor (WhatsApp, redes, listas) y muestra los precios.
- `src/publico.ts`, `src/paginas/portada.ts` y `src/paginas/puesto.ts`: lo que ve quien compra, la portada en `/` y cada catálogo en `/enlace-del-negocio`. No descargan el panel.
- `src/apariencia.ts`: colores, letras y acomodos que puede elegir cada negocio. Los colores están al inicio de `src/estilos.css` y la lista permitida también en `firestore.rules`.
- `src/pedido.ts`: cuentas del pedido y el mensaje de WhatsApp.
- `src/panel.ts` y el resto de `src/paginas/`: acceso, panel del administrador y panel del vendedor (una sección por archivo).
- `src/marco.ts`: barra superior, encabezado y filtros que comparten los dos paneles.
- `src/dom.ts`: crea la interfaz sin insertar HTML, para que nadie pueda meter código en ella.

## Publicar

- `npm run publicar` compila y publica la página y los permisos en el proyecto real, `saiteck-bazar`. Pide antes `npx firebase login`.
- Los datos públicos de ese proyecto están en `.env.production`. `.firebaserc` apunta a un proyecto simulado para que ningún otro comando toque el real por accidente.
- El administrador es una sola cuenta de Firebase Authentication. Para cambiarla, pon su UID en `firestore.rules`, `.env.production` y `.env.development`, y vuelve a publicar.
