# Backlog de Lukas

Fase → épica → tarea (un PR) → subtareas (commits).
Tamaños: S < 1 día · M 1–3 días · L 3–5 días.

Cada PR se titula `<tipo>(<alcance>): <título> [FIN-xxx]` y cierra su issue.

## F0 · Cimientos (2 semanas)

Repo listo, CI con previews por PR y autenticación funcionando.

### Épica: Repositorio y convenciones

#### FIN-001 · Inicializar monorepo

- Tipo: `chore` · Tamaño: S
- [x] pnpm workspace y estructura apps/ packages/
- [x] turbo.json con pipelines build, lint, test, typecheck
- [x] tsconfig base estricto y Biome
- [x] README, .editorconfig, .nvmrc

**Hecho cuando:** pnpm turbo run lint typecheck pasa en limpio.

#### FIN-002 · Convenciones de commits, PRs y ADRs

- Tipo: `docs` · Tamaño: S
- [x] commitlint + lefthook
- [x] Changesets configurado
- [x] Plantilla de PR y CODEOWNERS
- [x] ADR-0001 arquitectura y ADR-0002 modo gratuito

**Hecho cuando:** Un commit fuera de la convención es rechazado.

#### FIN-003 · CI base en GitHub Actions

- Tipo: `ci` · Tamaño: S
- [x] Workflow ci.yml con caché de pnpm y Turborepo
- [x] Solo paquetes afectados
- [x] Reporte de cobertura en el PR

**Hecho cuando:** El PR muestra checks verdes y cobertura.

#### FIN-004 · Seguridad de la cadena de suministro

- Tipo: `security` · Tamaño: S
- [x] Semgrep CE (CodeQL requiere repo público o plan pago)
- [x] gitleaks y OSV-Scanner
- [x] Dependabot agrupado semanal
- [x] Guía de protección de rama main

**Hecho cuando:** Un secreto de prueba en un commit hace fallar el CI.

### Épica: Núcleo de dominio y datos

#### FIN-005 · Paquete domain: dinero y utilidades

- Tipo: `feat` · Tamaño: M
- [x] Value object Money con bigint y moneda
- [x] Tipo Result y errores de dominio
- [x] Generador UUIDv7
- [x] Tests de propiedades con fast-check

**Hecho cuando:** Sumar, dividir y convertir Money nunca pierde centavos en 10 mil casos aleatorios.

#### FIN-006 · Esquema de base de datos inicial

- Tipo: `feat` · Tamaño: M · Requiere cuenta: Neon
- [x] Drizzle con users, accounts, categories, transactions, entries
- [x] Trigger diferido de doble partida
- [x] Tablas changes, idempotency, outbox, audit_log
- [x] Migración 0001 y semilla de categorías

**Hecho cuando:** Insertar asientos que no suman cero falla en el commit.

### Épica: Backend base

#### FIN-007 · API esqueleto en Workers

- Tipo: `feat` · Tamaño: M · Requiere cuenta: Cloudflare
- [x] Hono con /health y /v1
- [x] Errores RFC 9457 y logging estructurado
- [x] Zod + OpenAPI generado
- [x] wrangler.jsonc con entornos dev, staging, prod

**Hecho cuando:** /v1/health responde en workers.dev.

#### FIN-008 · Rate limiting y cabeceras de seguridad

- Tipo: `security` · Tamaño: S
- [x] Binding de Rate Limiting por IP y por usuario
- [x] CORS cerrado y secure headers
- [x] Respuesta 429 con Retry-After
- [x] Tests de abuso

**Hecho cuando:** El intento 6 de login en un minuto recibe 429.

#### FIN-009 · Autenticación con Better Auth

- Tipo: `feat` · Tamaño: L
- [x] Acceso sin contraseña con código por correo (ADR 0003: Argon2id no cabe en 10 ms de CPU del plan gratuito)
- [x] Passkeys (WebAuthn)
- [ ] TOTP y códigos de recuperación (diferido: el plugin de Better Auth no protege el acceso por código)
- [x] Sesiones de 30 días renovadas con el uso y cierre remoto
- [x] Turnstile antes de enviar el código

**Hecho cuando:** Se puede crear cuenta, entrar con passkey y cerrar sesión remota.

### Épica: App y entrega

#### FIN-010 · App Expo esqueleto

- Tipo: `feat` · Tamaño: M · Requiere cuenta: Expo
- [x] Expo Router con pestañas
- [x] Paquete ui con tokens claro y oscuro
- [x] i18n español / inglés
- [x] Pantallas de login conectadas a FIN-009

**Hecho cuando:** La app abre en Android y en web y permite iniciar sesión.

#### FIN-011 · Previews por PR

- Tipo: `ci` · Tamaño: L · Requiere cuenta: Secretos en GitHub
- [x] Rama Neon por PR con migraciones
- [x] Worker api-pr-N
- [ ] Web preview en Pages
- [ ] EAS Update en canal pr-N con QR
- [x] Comentario automático y limpieza al cerrar

**Hecho cuando:** Un PR de prueba comenta enlaces de API, web y QR de la app.

#### FIN-012 · Staging, producción gratuita y tablero de cuotas

- Tipo: `ci` · Tamaño: M
- [x] main → staging automático
- [x] Tag → producción con aprobación
- [x] APK firmado en GitHub Release
- [x] Documento de cuotas gratuitas y alertas de consumo

**Hecho cuando:** Un tag publica API, web y un APK descargable.

#### FIN-013 · Modelo de amenazas y política de seguridad

- Tipo: `docs` · Tamaño: S
- [x] STRIDE por módulo en docs/security/modelo-de-amenazas.md
- [x] security.txt
- [x] Checklist ASVS / MASVS en la plantilla de PR

**Hecho cuando:** Documento revisado y enlazado desde el README.

## F1 · MVP local-first (6–8 semanas)

La app sirve para llevar las finanzas del día a día, sin internet.

### Épica: Datos en el dispositivo

#### FIN-101 · SQLite cifrado en el dispositivo

- Tipo: `feat` · Tamaño: M
- [x] SQLCipher con expo-sqlite (oficial de Expo; reemplaza a op-sqlite)
- [x] Clave en Keystore / Keychain
- [x] Migraciones locales versionadas
- [x] Build de desarrollo Android

**Hecho cuando:** El archivo de base local no se puede abrir sin la clave.

#### FIN-102 · Repositorios locales y Unit of Work

- Tipo: `feat` · Tamaño: M
- [x] Puertos del dominio para cuentas y transacciones
- [x] Adaptadores SQLite
- [x] Unit of Work transaccional
- [x] Tests de integración

**Hecho cuando:** Una transferencia fallida a mitad no deja saldos descuadrados.

#### FIN-103 · Onboarding y bloqueo de la app

- Tipo: `feat` · Tamaño: M
- [x] Flujo de 3 pasos
- [x] Bloqueo con biometría o PIN
- [x] Datos de ejemplo opcionales
- [x] Modo discreto que oculta montos

**Hecho cuando:** Una persona nueva registra su primer gasto en menos de 1 minuto.

### Épica: Cuentas y transacciones

#### FIN-104 · Cuentas con plantillas colombianas

- Tipo: `feat` · Tamaño: M
- [x] CRUD de cuentas y grupos
- [x] Plantillas Nequi, Daviplata, Bancolombia, Nu, Lulo
- [x] Saldo inicial y archivado

**Hecho cuando:** Crear una cuenta Nequi toma un toque.

#### FIN-105 · Tarjetas de crédito

- Tipo: `feat` · Tamaño: M
- [x] Cupo, día de corte y de pago
- [x] Saldo del periodo y pago mínimo
- [x] Recordatorio de pago

**Hecho cuando:** La tarjeta muestra cuánto pagar y cuándo.

#### FIN-106 · Registro rápido de gastos e ingresos

- Tipo: `feat` · Tamaño: L
- [x] Botón flotante y teclado numérico propio
- [x] Autocompletar por comercio
- [x] Categoría sugerida
- [x] Fecha, nota y cuenta

**Hecho cuando:** Registrar un gasto toma menos de 5 segundos.

#### FIN-107 · Transferencias entre cuentas

- Tipo: `feat` · Tamaño: S
- [x] Caso de uso TransferFunds con doble partida
- [x] Comisiones opcionales
- [x] Multi-moneda en transferencias

**Hecho cuando:** El patrimonio total no cambia tras una transferencia.

#### FIN-108 · Split, etiquetas y adjuntos

- Tipo: `feat` · Tamaño: M
- [x] Transacciones divididas en varias categorías
- [x] Etiquetas
- [x] Foto de recibo guardada localmente

**Hecho cuando:** Un mercado se divide entre comida y aseo.

#### FIN-109 · Lista, búsqueda y filtros

- Tipo: `feat` · Tamaño: M
- [x] FlashList agrupada por día
- [x] Búsqueda por texto y monto
- [x] Filtros combinables (Specification)

**Hecho cuando:** Filtrar 10 mil transacciones responde en menos de 100 ms.

#### FIN-110 · Categorías y reglas

- Tipo: `feat` · Tamaño: M
- [x] Jerarquía padre / hijo con íconos
- [x] Reglas por comercio o palabra clave
- [x] Aprender de correcciones

**Hecho cuando:** Al corregir una categoría, la siguiente del mismo comercio sale bien.

#### FIN-111 · Recurrentes y recordatorios

- Tipo: `feat` · Tamaño: M
- [x] Reglas de repetición
- [x] Notificaciones locales
- [x] Generación automática al vencer

**Hecho cuando:** El arriendo aparece solo cada mes.

### Épica: Presupuestos y metas

#### FIN-112 · Presupuestos con alertas

- Tipo: `feat` · Tamaño: L
- [x] Por categoría y periodo
- [x] Sobres y 50/30/20
- [x] Alertas al 80 % y 100 %

**Hecho cuando:** Pasar el 80 % del presupuesto genera un aviso.

#### FIN-113 · Metas de ahorro

- Tipo: `feat` · Tamaño: S
- [x] Meta con monto y fecha
- [x] Aporte sugerido
- [x] Progreso visual

**Hecho cuando:** La meta muestra cuánto apartar por mes.

#### FIN-114 · Pantalla de inicio

- Tipo: `feat` · Tamaño: M
- [x] Disponible del mes
- [x] Top de categorías
- [x] Próximos pagos

**Hecho cuando:** Las tres respuestas se ven sin desplazar.

#### FIN-115 · Multi-moneda con TRM

- Tipo: `feat` · Tamaño: S
- [x] Cron diario de TRM (datos abiertos)
- [x] Conversión en reportes
- [x] Cuentas en USD

**Hecho cuando:** Una cuenta en USD suma al patrimonio en COP con la TRM del día.

#### FIN-116 · Respaldo y exportación local

- Tipo: `feat` · Tamaño: S
- [x] Respaldo cifrado en archivo
- [x] Exportar CSV
- [x] Restaurar respaldo

**Hecho cuando:** Borrar y restaurar la app recupera todos los datos.

#### FIN-117 · Widgets Android

- Tipo: `feat` · Tamaño: M
- [x] Widget de gasto rápido
- [x] Widget de disponible del mes

**Hecho cuando:** Se registra un gasto desde la pantalla de inicio del teléfono.

#### FIN-118 · E2E y presupuesto de rendimiento

- Tipo: `test` · Tamaño: M
- [x] Flujos Maestro críticos
- [x] Medición de arranque y tamaño del APK en CI

**Hecho cuando:** El CI falla si el arranque pasa de 1,5 s.

## F2 · Sync, web y reportes (4–6 semanas)

Los datos viajan entre teléfono y web; reportes de verdad e importación de extractos.

### Épica: Sincronización

#### FIN-201 · Esquema servidor con RLS

- Tipo: `security` · Tamaño: M
- [x] Políticas RLS por usuario y hogar
- [x] Tests de aislamiento entre usuarios
- [x] Auditoría de accesos

**Hecho cuando:** Ningún test logra leer datos de otro usuario.

#### FIN-202 · Protocolo de sync push / pull

- Tipo: `feat` · Tamaño: L
- [x] packages/sync con tipos compartidos
- [x] Endpoint /v1/sync con cursor
- [x] Cola local de cambios pendientes
- [x] Idempotencia por operación

**Hecho cuando:** Cambios offline en el teléfono aparecen en la web al reconectar.

#### FIN-203 · Conflictos y pruebas de sync

- Tipo: `test` · Tamaño: M
- [x] Resolución por campo y versión
- [x] Registro de conflictos
- [x] Tests con dos dispositivos simulados

**Hecho cuando:** Editar lo mismo en dos dispositivos no pierde datos.

### Épica: Web y reportes

#### FIN-204 · App web y PWA

- Tipo: `feat` · Tamaño: M
- [x] Expo Web con layout de escritorio
- [x] PWA instalable en iPhone y Android
- [x] CSP estricta

**Hecho cuando:** Se instala desde Safari en un iPhone.

#### FIN-205 · Reportes básicos

- Tipo: `feat` · Tamaño: L
- [x] Paquete charts (dibujado con react-native-svg; Skia se descartó por el peso del APK)
- [x] Flujo de caja, por categoría, patrimonio
- [x] ECharts en web

**Hecho cuando:** Tocar una barra filtra las transacciones.

#### FIN-206 · Reportes avanzados

- Tipo: `feat` · Tamaño: L
- [x] Sankey
- [x] Mapa de calor por día
- [x] Comparativos y vistas guardadas

**Hecho cuando:** Se compara octubre contra septiembre en un toque.

#### FIN-207 · Proyección de saldo a 90 días

- Tipo: `feat` · Tamaño: M
- [x] Recurrentes y promedios
- [x] Gráfico de proyección
- [x] Aviso de saldo negativo futuro

**Hecho cuando:** Avisa si una cuenta quedará en rojo.

#### FIN-208 · Importación CSV y Excel

- Tipo: `feat` · Tamaño: M
- [x] Mapeo de columnas
- [x] Vista previa
- [x] Deduplicación

**Hecho cuando:** Importar dos veces el mismo archivo no duplica.

#### FIN-209 · Extractos PDF de 5 bancos

- Tipo: `feat` · Tamaño: L
- [x] Parsers Bancolombia, Davivienda, BBVA, Nu, Nequi
- [x] Fixtures anonimizados
- [x] Conciliación con lo registrado

**Hecho cuando:** Un extracto real se concilia sin edición manual en el 90 % de líneas.

#### FIN-210 · Exportación PDF y Excel

- Tipo: `feat` · Tamaño: S
- [x] Reporte mensual en PDF
- [x] Excel con hojas por cuenta

**Hecho cuando:** El PDF del mes se descarga desde la app.

## F3 · Captura automática e IA (6 semanas)

La mayoría de los gastos entran solos y el asistente responde preguntas reales.

### Épica: Captura

#### FIN-301 · Pipeline de ingestión

- Tipo: `feat` · Tamaño: M
- [x] Normalización común
- [x] Huella de deduplicación
- [x] Asociación por últimos 4 dígitos
- [x] Bandeja por revisar

**Hecho cuando:** La misma compra capturada por dos vías aparece una vez.

#### FIN-302 · Lector de notificaciones Android

- Tipo: `feat` · Tamaño: L
- [x] Config plugin de Expo con NotificationListenerService
- [x] Pantalla de consentimiento clara
- [x] Filtro por apps permitidas
- [x] Procesamiento solo en el dispositivo

**Hecho cuando:** Un pago con Nequi aparece en la app en segundos.

#### FIN-303 · Parsers de notificaciones

- Tipo: `feat` · Tamaño: M
- [x] Nequi y Daviplata
- [x] Bancolombia y Davivienda
- [x] Nu y otros
- [x] Fixtures por banco

**Hecho cuando:** Cada parser pasa sus fixtures en CI.

#### FIN-304 · Detector de suscripciones y duplicados

- Tipo: `feat` · Tamaño: M
- [x] Patrones de periodicidad
- [x] Propuesta de recurrente
- [x] Alerta de cobro duplicado

**Hecho cuando:** Netflix se detecta como suscripción tras dos cobros.

### Épica: Agente de IA

#### FIN-305 · Herramientas del agente y servidor MCP

- Tipo: `feat` · Tamaño: L
- [x] packages/ai-tools con esquemas Zod
- [x] Herramientas de lectura
- [x] Herramientas de propuesta
- [x] Servidor MCP propio para pruebas

**Hecho cuando:** Cada herramienta tiene test y respeta el alcance del usuario.

#### FIN-306 · Agente en Workers AI

- Tipo: `feat` · Tamaño: L
- [x] AI SDK con proveedor intercambiable
- [x] Streaming
- [x] Cuota diaria de tokens
- [x] Limpieza de datos personales antes del modelo

**Hecho cuando:** Responde gasto por categoría con números correctos.

#### FIN-307 · Chat y aprobación de propuestas

- Tipo: `feat` · Tamaño: M
- [x] UI de chat
- [x] Tarjeta de propuesta con Aceptar / Editar
- [x] Interruptor para apagar la IA

**Hecho cuando:** Nada se escribe sin aprobación.

#### FIN-308 · Lectura de recibos

- Tipo: `feat` · Tamaño: M
- [x] Foto y compresión
- [x] Extracción con modelo de visión
- [x] Revisión antes de guardar

**Hecho cuando:** Una factura de supermercado se lee con monto y comercio.

#### FIN-309 · Resúmenes semanales

- Tipo: `feat` · Tamaño: S
- [x] Cron semanal
- [x] Push con Expo
- [x] Preferencias de aviso

**Hecho cuando:** Llega el resumen del domingo.

#### FIN-310 · Búsqueda semántica

- Tipo: `feat` · Tamaño: M
- [x] pgvector y embeddings
- [x] Búsqueda por significado
- [x] Pruebas de prompt injection

**Hecho cuando:** Buscar 'salidas a comer' encuentra restaurantes y domicilios.

## F4 · Premium en sandbox y beta cerrada (4 semanas)

Todo listo para cobrar, probado con pagos simulados y usuarios reales de prueba.

### Épica: Billing

#### FIN-401 · Módulo Billing y entitlements

- Tipo: `feat` · Tamaño: M
- [x] Planes y entitlements
- [x] Saga de suscripción
- [x] Feature gates en app y API

**Hecho cuando:** Activar premium en la base habilita funciones en todas las plataformas.

#### FIN-402 · Wompi en sandbox (web)

- Tipo: `feat` · Tamaño: M · Requiere cuenta: Wompi sandbox
- [x] Checkout de prueba (`POST /v1/billing/wompi/checkout`, botón en la web; se enciende con las llaves, ver `docs/pagos.md`)
- [x] Webhook con firma verificada
- [x] Idempotencia

**Hecho cuando:** Un pago de prueba activa premium.

#### FIN-403 · RevenueCat en modo de prueba

- Tipo: `feat` · Tamaño: M · Requiere cuenta: RevenueCat
- [x] SDK en la app (`react-native-purchases`; se enciende con la llave, ver `docs/pagos.md`)
- [x] Webhook a Billing (`POST /v1/billing/revenuecat/events`)
- [x] Restaurar compras

**Hecho cuando:** Una compra de prueba activa premium en Android.

#### FIN-404 · Paywall y prueba de 14 días

- Tipo: `feat` · Tamaño: S
- [x] Pantalla de planes
- [x] Prueba gratuita
- [x] Cupones

**Hecho cuando:** La prueba vence sola a los 14 días.

### Épica: Endurecimiento y beta

#### FIN-405 · Endurecimiento de seguridad

- Tipo: `security` · Tamaño: L
- [x] FLAG_SECURE, root detection, pinning
- [x] ZAP baseline en staging
- [x] MobSF sobre el APK
- [x] Pruebas IDOR

**Hecho cuando:** Sin hallazgos altos en ZAP y MobSF.

#### FIN-406 · Sentry y PostHog

- Tipo: `chore` · Tamaño: S · Requiere cuenta: Sentry, PostHog
- [x] Errores con scrubbing de PII (API y app, sin SDKs; ver `docs/observabilidad.md`)
- [x] Feature flags (`useTelemetry().flag`)
- [x] Embudo de activación

**Hecho cuando:** Un error forzado aparece en Sentry sin datos personales.

#### FIN-407 · Documentos legales

- Tipo: `docs` · Tamaño: S
- [x] Política de tratamiento de datos (Ley 1581)
- [x] Términos y condiciones
- [x] Autorización en el registro

**Hecho cuando:** Las políticas se aceptan al registrarse.

#### FIN-408 · Beta cerrada

- Tipo: `chore` · Tamaño: S
- [x] APK firmado y PWA (`eas.yml` y Pages; reparto en `docs/beta.md`)
- [x] Formulario de feedback en la app (Ajustes → Enviar comentarios, `POST /v1/feedback`)
- [x] Guía de instalación (`docs/beta.md`)

**Hecho cuando:** 10 personas usan la beta una semana.

#### FIN-409 · Auto-merge de PRs de bots

- Tipo: `ci` · Tamaño: S
- [x] Dependabot se fusiona cuando todo su CI pasa
- [x] El PR de versiones se fusiona una vez al día
- [x] Después de fusionar se disparan staging y releases

**Hecho cuando:** los PRs de bots llegan a `main` sin intervención.

#### FIN-410 · Borrar la cuenta desde la app

- Tipo: `feat` · Tamaño: S
- [x] Borrar la cuenta en la API (`POST /v1/auth/delete-user`, cascada en Neon)
- [x] Pantalla en Ajustes con confirmación
- [x] Dejar el teléfono como recién instalado después de borrar

**Hecho cuando:** Una persona borra su cuenta desde la app y no queda nada suyo en Neon ni en el
teléfono.

#### FIN-411 · Guía y build para producción

- Tipo: `docs` · Tamaño: S
- [x] Perfil `play` de EAS que compila el AAB para Google Play
- [x] Guía de paso a producción con solo los pasos del dueño (`docs/produccion.md`)

**Hecho cuando:** El dueño puede seguir una sola guía para encender todo y pasar a producción.

#### FIN-412 · Tutorial guiado

- Tipo: `feat` · Tamaño: S
- [x] "Primeros pasos" en el Resumen: primer gasto, presupuesto, meta, pago fijo, bloqueo y respaldo
- [x] Un consejo la primera vez que se abre cada pantalla
- [x] Ajustes → Ver el tutorial otra vez

**Hecho cuando:** Una persona nueva sabe qué hacer después del onboarding sin leer una guía.

#### FIN-414 · Recorrido guiado

- Tipo: `feat` · Tamaño: S
- [x] Siete láminas al terminar el onboarding: Resumen, registro, presupuestos, reportes, asistente y privacidad
- [x] Se puede saltar en cualquier lámina y no vuelve a abrirse solo
- [x] Ajustes → Ver el tutorial otra vez abre el recorrido de nuevo

**Hecho cuando:** Una persona nueva entiende qué hace cada parte de la app antes de usarla.

#### FIN-413 · Captcha en la app

- Tipo: `feat` · Tamaño: S
- [x] Página de Turnstile en la web con su propia CSP
- [x] WebView en Android e iOS y ventana emergente en la web
- [x] El token viaja en `x-captcha-response` al pedir el código

**Hecho cuando:** Con `TURNSTILE_SECRET_KEY` en la API se puede seguir entrando desde la app y la web.

#### FIN-415 · Entrada nueva con captcha automático

- Tipo: `feat` · Tamaño: S
- [x] CORS acepta `x-captcha-response` (la web no podía pedir el código con captcha)
- [x] Turnstile invisible dentro de la pantalla en la web (`/sign-in` sin COEP) y en el WebView
- [x] Pantalla de entrada en tarjeta, con casilla de autorización y enlaces a la política y los términos

**Hecho cuando:** Se entra desde la web y el teléfono sin tocar ningún botón de captcha.

#### FIN-416 · Diseño azul y recorrido sobre la app

- Tipo: `feat` · Tamaño: M
- [x] Paleta azul, tarjetas con sombra suave y avatares de color, con contraste AA en claro y oscuro
- [x] Resumen con encabezado de patrimonio, tarjeta del asistente y cuentas agrupadas
- [x] Íconos propios en las pestañas
- [x] El recorrido guiado resalta las partes reales de la app (FIN-414 pasa de láminas a la app)
- [x] Llevar el encabezado azul a Movimientos, Reportes, Presupuestos y Ajustes
- [x] Agrupar Presupuestos y Ajustes en tarjetas con nombre (privacidad, asistente, datos, herramientas, cuenta)

**Hecho cuando:** La app se ve como una app de finanzas moderna y el recorrido enseña sobre las pantallas reales.

#### FIN-417 · Usar la app sin iniciar sesión

- Tipo: `feat` · Tamaño: M
- [x] La app y el onboarding abren sin cuenta; los datos quedan en el dispositivo
- [x] Advertencia fija mientras no hay sesión (en la web: se borran al cerrar la pestaña), con botón para entrar
- [x] Al entrar, lo registrado sin sesión sube a la cuenta y se suma a lo que ya tenía (en la web sin recargar la página)
- [x] Al cerrar sesión en la web se recarga para no dejar los datos de la cuenta en memoria

**Hecho cuando:** Se puede registrar un gasto sin cuenta y aparece en la cuenta al iniciar sesión.

## F5 · Paso a servicios pagos (cuando haya presupuesto)

Cada tarea es independiente; se hacen en el orden que permita el presupuesto.

### Épica: Migración

#### FIN-501 · Dominio propio

- Tipo: `chore` · Tamaño: S · Pago: ~USD 10–40/año
- [ ] Comprar dominio y delegarlo a Cloudflare
- [ ] Custom domains para API y web
- [ ] Actualizar variables y redirecciones

**Hecho cuando:** La app usa el dominio sin publicar una versión nueva.

#### FIN-502 · Correo transaccional

- Tipo: `feat` · Tamaño: S · Pago: Gratis
- [x] Envío del código con Resend detrás del puerto `Mailer` (`docs/correo.md`)
- [x] SMTP gratis (Gmail con contraseña de aplicación) para entregar a cualquier correo sin dominio
- [x] `GET /health` dice qué proveedor de correo está activo
- [ ] Dominio verificado en Resend (depende de FIN-501)
- [x] Verificación y recuperación: el mismo código por correo, sin contraseña (ADR 0003)

**Hecho cuando:** Llega el correo de verificación.

#### FIN-503 · Captura por correo reenviado

- Tipo: `feat` · Tamaño: M · Pago: Gratis con dominio
- [ ] Email Routing y Email Worker
- [ ] Verificación DKIM
- [ ] Parsers de correos bancarios
- [ ] Guía de filtro en Gmail

**Hecho cuando:** Una compra con tarjeta llega a la app por correo.

#### FIN-504 · Google Play

- Tipo: `chore` · Tamaño: M · Pago: USD 25 una vez
- [ ] Ficha de la tienda
- [ ] Play Integrity
- [ ] Rollout gradual

**Hecho cuando:** La app está publicada en Play.

#### FIN-505 · App Store e iOS nativo

- Tipo: `feat` · Tamaño: L · Pago: USD 99/año
- [ ] Build iOS
- [ ] App Attest
- [ ] Atajo de Apple Wallet
- [ ] Widgets iOS

**Hecho cuando:** La app está publicada en App Store.

#### FIN-506 · Cobros reales

- Tipo: `feat` · Tamaño: M · Pago: Comisiones
- [ ] Llaves de producción de Wompi
- [ ] Productos en tiendas
- [ ] Facturación electrónica

**Hecho cuando:** Primera suscripción real cobrada.

#### FIN-507 · Modelos de IA premium y planes pagos

- Tipo: `chore` · Tamaño: S · Pago: Por uso
- [ ] Adaptador de Claude para Premium
- [ ] Revisión de cuotas de Neon y Workers

**Hecho cuando:** Premium usa el modelo más capaz.

## F6 · Profundidad (continuo)

Funciones que diferencian la app.

### Épica: Producto

#### FIN-601 · Inversiones

- Tipo: `feat` · Tamaño: L
- [x] Posiciones y precios
- [x] Simulador de CDT
- [x] Rentabilidad y asignación

**Hecho cuando:** El portafolio muestra rentabilidad anual.

#### FIN-602 · Deudas

- Tipo: `feat` · Tamaño: M
- [x] Bola de nieve y avalancha (`packages/domain/src/debts.ts`)
- [x] Simulador de abonos a capital (Ajustes → Deudas y fecha de libertad)

**Hecho cuando:** Muestra la fecha de libertad de deudas.

#### FIN-603 · Hogar compartido

- Tipo: `feat` · Tamaño: L
- [ ] Invitaciones
- [ ] Permisos por cuenta
- [ ] Gastos divididos

**Hecho cuando:** Dos personas comparten presupuesto.

#### FIN-604 · Ayuda tributaria Colombia

- Tipo: `feat` · Tamaño: M
- [x] 4×1000
- [x] Topes de renta en UVT
- [x] Resumen para la declaración

**Hecho cuando:** Indica si debes declarar renta.

#### FIN-605 · Evaluar open finance

- Tipo: `docs` · Tamaño: S
- [x] Comparar Belvo y Prometeo
- [x] Costos y requisitos legales
- [x] ADR de decisión

**Hecho cuando:** Decisión documentada. Ver [ADR 0007](adr/0007-open-finance.md): se revisa cuando la SFC publique el cronograma de APIs obligatorias.
