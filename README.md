# GymTitan

Tienda online de ropa deportiva técnica construida con **Vite + React + TypeScript**, preparada para desplegarse como sitio estático en **Amazon S3 + CloudFront** mediante **GitHub Actions** y lista para conectarse a un backend serverless en AWS (**API Gateway + Lambda + DynamoDB**).

## Funcionalidades del MVP

- **Catálogo deportivo (12 productos):** categorías `Running`, `Gym`, `Outdoor` y `Accesorios`, filtros por categoría, búsqueda por texto o SKU, ordenación por precio o nombre, badge de stock, selector de color con previsualización y selector de talla (`XS`–`XL`, calzado `38`–`45` o `Talla única`).
- **Carrito de compras accesible:** drawer lateral implementado con `<dialog>` nativo (`showModal()`, `closedby="any"` y fallback de light dismiss), control de cantidades, barra de progreso para envío gratuito desde 70 €, cálculo de subtotal/envío/total y persistencia en `localStorage`.
- **Checkout con validación moderna:** formulario con etiquetas asociadas, sugerencias encima de cada campo, `autocomplete` estándar, validación tras interacción (`:user-invalid` sincronizada con `aria-invalid` y `aria-describedby`), elección de envío estándar o exprés, código único `ORD-2026-XXXX` y confirmación con copia al portapapeles.
- **Seguimiento de pedidos y panel demo:** buscador por código, listado de pedidos recientes (incluye `ORD-2026-1088` y `ORD-2026-1042` de ejemplo), línea temporal visual `RESERVADO` → `PREPARANDO` → `ENVIADO` → `ENTREGADO` (y soporte para `CANCELADO`), historial con timestamps y panel demo de administración para probar transiciones sin backend.
- **Capa de servicios desacoplada:** `frontend/src/services/ordersApi.ts` funciona en modo local por defecto y cambia automáticamente a `fetch` contra AWS cuando se define `VITE_API_URL`.

## Estructura del monorepo

```text
sport-store-aws/
├── frontend/                  # App Vite + React + TypeScript (build en frontend/dist/)
│   ├── src/
│   │   ├── components/        # Header, CatalogView, ProductCard, CartDrawer, CheckoutView, OrderTrackerView
│   │   ├── data/              # Catálogo inicial (12 productos)
│   │   ├── services/          # ordersApi.ts (modo local o AWS mediante VITE_API_URL)
│   │   ├── styles/            # Tokens y CSS moderno
│   │   ├── types/             # Modelos TypeScript
│   │   └── utils/             # Formateo de moneda y fechas
│   ├── .env.example
│   └── package.json
├── infra/                     # Plantillas de políticas S3 y respuestas SPA para CloudFront
│   ├── s3-bucket-policy-cloudfront-oac.json
│   ├── s3-bucket-policy-public-website.json
│   └── cloudfront-spa-error-responses.json
├── .github/
│   └── workflows/
│       └── deploy-frontend.yml
└── README.md
```

## Desarrollo local

Requisitos: Node.js 22+ y npm.

```bash
cd frontend
npm install
npm run dev
```

Comandos de verificación:

```bash
npm run typecheck   # Comprobación de tipos TypeScript
npm test            # Test de flujo completo con Vitest + Testing Library
npm run build       # Genera el build estático en frontend/dist/
npm run preview     # Sirve localmente el build de producción
```

## Despliegue en Amazon S3

### Opción recomendada: S3 privado + CloudFront (OAC)

1. Crea un bucket S3 en la región deseada (ej. `eu-west-1`) manteniendo **Block all public access** activado.
2. Crea una distribución de **CloudFront** apuntando al bucket S3 mediante **Origin Access Control (OAC)** y establece `index.html` como *Default root object*.
3. Aplica la política de [s3-bucket-policy-cloudfront-oac.json](infra/s3-bucket-policy-cloudfront-oac.json) sustituyendo el nombre del bucket, tu `ACCOUNT_ID` y el `DISTRIBUTION_ID`.
4. Configura las páginas de error personalizadas según [cloudfront-spa-error-responses.json](infra/cloudfront-spa-error-responses.json) para que las rutas SPA (`/checkout`, `/seguimiento`, `/seguimiento/ORD-2026-XXXX`) devuelvan `/index.html` con HTTP `200`.

### Opción rápida (solo demo): S3 Static Website Hosting

1. Activa *Static website hosting* con `index.html` como documento de índice y también como documento de error (para fallback SPA).
2. Desactiva el bloqueo de acceso público únicamente en ese bucket y aplica [s3-bucket-policy-public-website.json](infra/s3-bucket-policy-public-website.json).
3. Ten en cuenta que este modo sirve solo por **HTTP** (sin HTTPS).

## CI/CD con GitHub Actions

El workflow [.github/workflows/deploy-frontend.yml](.github/workflows/deploy-frontend.yml):

1. En **Pull Requests** y pushes a `main`, ejecuta `npm ci`, `npm run typecheck`, `npm test` y `npm run build`.
2. Al hacer push a `main` (o ejecución manual), sube `frontend/dist/` a S3 aplicando:
   - `Cache-Control: public, max-age=31536000, immutable` a los assets con hash.
   - `Cache-Control: no-cache, no-store, must-revalidate` a `index.html`.
3. Si está definido `CLOUDFRONT_DISTRIBUTION_ID`, crea una invalidación `/*` en CloudFront.

### Secretos y variables en GitHub

Configúralos en **Settings → Secrets and variables → Actions**:

| Tipo | Nombre | Descripción |
|---|---|---|
| Secret | `AWS_ROLE_ARN` | ARN del rol IAM confiado vía OIDC de GitHub Actions (recomendado) |
| Secret | `AWS_REGION` | Región del bucket (ej. `eu-west-1`) |
| Secret | `S3_BUCKET_NAME` | Nombre exacto del bucket S3 |
| Secret | `CLOUDFRONT_DISTRIBUTION_ID` | ID de la distribución de CloudFront (opcional) |
| Variable | `VITE_API_URL` | URL base de API Gateway (opcional; vacío = modo local) |

## Conectar el futuro backend serverless en AWS

Cuando despliegues **API Gateway + Lambda + DynamoDB**, configura `VITE_API_URL` en `frontend/.env.local` (o como variable de repositorio en GitHub). `ordersApi.ts` consumirá automáticamente estos endpoints:

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/products` | Devuelve el catálogo de productos (`Product[]`) |
| `GET` | `/orders` | Lista los pedidos recientes (`Order[]`) |
| `GET` | `/orders/{orderId}` | Obtiene el detalle y el historial de un pedido |
| `POST` | `/orders` | Valida el pedido, lo guarda con estado `RESERVADO` y devuelve `Order` |
| `PATCH` | `/orders/{orderId}/status` | Actualiza el estado (`{ status, note? }`) y devuelve `Order` |

Recuerda habilitar **CORS** en API Gateway permitiendo únicamente tu dominio de CloudFront (y `http://localhost:5173` en desarrollo).
