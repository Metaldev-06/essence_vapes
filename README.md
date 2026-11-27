# Essence Vapes — Frontend (tienda + panel admin)

SPA en Angular 22 (standalone, zoneless, signals, `httpResource`). Última actualización de este
README: 15/11/2026.

- Producción: `https://www.essencevapes.com.ar` (Vercel)
- API: `environment.prod.ts` → `https://essence-vapes.metaldev.cloud/api/v1`
- Visión general: `../ESTADO_DEL_PROYECTO.md` · Roadmap: `../ROADMAP.md`
- Reglas de código para asistentes de IA: `CLAUDE.md` / `AGENTS.md`

## Scripts (bun)

| Comando | Qué hace |
|---|---|
| `bun start` | `ng serve` en `http://localhost:4200` (usa `environment.ts` → API local en :3000) |
| `bun run build` | Build de producción en `dist/` |
| `bun run test --watch=false` | Tests con Vitest (266 en 47 archivos) |

## Estructura

```
src/app/
  core/        servicios transversales: auth, cart, favorites, compare, orders, payments (SDK MP),
               addresses, age-verification, http (interceptores, rate-limit 429), seo, routing
               (AdminExcludedPreloadingStrategy), whatsapp, config (api.config)
  ecommerce/   tienda: layout (header/footer), pages (home, products, view-product, compare,
               favorites, cart, checkout, account, auth, contact, arrepentimiento, legal), shared
               (product-card…), data (stores de filtros, helpers como cloudinary-url, style-group)
  admin/       panel: dashboard, products, product-form, orders, transactions, reports,
               withdrawal-requests, messages(+settings), notifications(+settings), login
  shared/      componentes compartidos
public/        robots.txt, sitemap.xml, favicon, admin-sw.js (service worker de Web Push), manifest
vercel.json    headers de seguridad (CSP, HSTS, X-Frame-Options, Permissions-Policy…)
```

## Rutas

- **Tienda:** `/`, `/productos`, `/productos/:id`, `/comparar`, `/favoritos`, `/carrito`,
  `/checkout/{direccion,resumen,pago,resultado}`, `/cuenta/{informacion-personal,direcciones,pedidos,pedidos/:id,seguridad}`,
  `/auth/{login,register,verificar-email,olvide-contrasena,verificar-codigo,restablecer-contrasena}`,
  `/contacto`, `/arrepentimiento`, `/legales/{terminos,privacidad,cookies,envios,cambios-y-devoluciones,identificacion}`.
- **Admin (`/admin`):** dashboard, productos (nuevo/editar), reportes, ventas (+detalle),
  transacciones, arrepentimientos, notificaciones (+configuración), mensajes (+configuración).
- Rutas inexistentes redirigen al home (no hay página 404 propia).

## Decisiones y gotchas

- **CSP estricta** en `vercel.json`. Cualquier dominio externo nuevo (scripts, imágenes, APIs)
  hay que agregarlo ahí o el navegador lo bloquea. Mercado Pago ya está habilitado.
- **No reactivar** `optimization.styles.inlineCritical` en `angular.json`: usa un `onload`
  inline que la CSP bloquea y la hoja de estilos nunca se aplica.
- Filtros de `/productos` en `sessionStorage` (no en la URL); para compartir se usa el link corto
  `?c=código` (backend `shared-filters`).
- Todo estado por producto es por **variante** (clave `productId::variantId`).
- Imágenes: siempre pasar por `cloudinaryUrl()` (`f_auto,q_auto,w_…`).
- `<select>` con opciones dinámicas: usar `[selected]` en cada `<option>`, no `[value]` en el
  `<select>`.
- Grids: `minmax(0, 1fr)` en vez de `1fr`; sin reset global de `box-sizing` (arreglos acotados).
- `effect()` que hace `.update()` de una señal que lee: comprobar que algo cambie antes de
  escribir (si no, loop infinito).
- Requests con plan B que no deben disparar el modal global de 429: `OPTIONAL_REQUEST`
  (`core/http/rate-limit.interceptor.ts`).
- Nuevos servicios singleton: `@Service()` (Angular 22).

## Deploy

Vercel, desde este repo. Deployar **antes** que el backend: las funciones nuevas degradan bien
si la API todavía no tiene el endpoint.
