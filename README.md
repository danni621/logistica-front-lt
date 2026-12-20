# Logística Web: Angular 22 · DDD · Signals · JWT

[![CI](https://github.com/danni621/logistica-front-lt/actions/workflows/ci.yml/badge.svg)](https://github.com/danni621/logistica-front-lt/actions/workflows/ci.yml) ![Angular 22](https://img.shields.io/badge/Angular-22-DD0031) ![Signals](https://img.shields.io/badge/estado-Signals-f5a623) ![DDD](https://img.shields.io/badge/arquitectura-DDD-0b7285)

SPA de **admisión, liquidación, facturación y consulta de envíos** (prueba técnica de Líder Técnico Full Stack).

> ⚙️ API .NET 10 hexagonal, base de datos y Anexo 2 (arquitectura AWS): **https://github.com/danni621/logistica-back-lt**

| Registro con liquidación reactiva | Factura con numeración DIAN | Reporte y resoluciones DIAN |
|---|---|---|
| ![Registro](docs/capturas/registro.png) | ![Factura](docs/capturas/factura.png) | ![Reporte](docs/capturas/reporte.png) |

---

## 1. Credenciales de prueba (las crea el seeding del backend)

| Usuario | Contraseña | Rol | Puede |
|---|---|---|---|
| `coordinador` | `Logistica2026*` | Coordinador | Todo: registrar envíos, consultar remesas y **ver el reporte de ventas** |
| `operador` | `Logistica2026*` | Operador | Registrar envíos y consultar remesas. El reporte devuelve **403** (demuestra la autorización por rol) |

Las contraseñas se guardan con **PBKDF2-HMAC-SHA512** (210.000 iteraciones y sal aleatoria), nunca en texto plano.


## 2. Requisitos

- Node.js **20.19+ / 22.12+ / 24** y npm
- La API en ejecución en `http://localhost:5080` (ver el [repositorio del backend](https://github.com/danni621/logistica-back-lt))

## 3. Ejecución

```bash
npm install
npm start                      # http://localhost:4200
npm test -- --watch=false      # Vitest: pre-cálculo de la liquidación (3 ejemplos oficiales y rechazos)
npm run build                  # build de producción en dist/
```

La URL de la API se configura en `src/environments/environment.ts` (desarrollo) y en `environment.prod.ts`
(producción, `/api` detrás de CloudFront).

## 4. Qué cubre

- **HU-01 Login** con JWT, cierre automático al expirar el token y redirección ante un 401.
- **HU-02 / HU-03 Registro:** 4 casillas de nombre, tipo y número de documento validados por tipo, ciudades del catálogo y control de teclado por campo. El pre-cálculo de la tarifa se recalcula en tiempo real con los parámetros que entrega la BD.
- **HU-04 Confirmación** con el N.º de remesa, **Imprimir Remesa** y **Generar Factura**. La factura sale a nombre del remitente, con la numeración DIAN y el sello de contingencia.
- **HU-05 Reporte** paginado con **Imprimir Guía** e **Imprimir Factura** por fila, más el panel de consumo de las resoluciones DIAN (solo el rol Coordinador).

## 5. Decisiones de arquitectura

### Frontend: DDD + Signals

```
src/app/
├── core/         auth (AuthStore con signals, guards), http (interceptores), notificaciones, layout
├── shared/       directiva appFiltro (control de teclado)
└── domains/
    ├── auth/      feature/login
    ├── envios/    domain (modelos, reglas, liquidación pura) · data-access (API) · ui · feature (registro, detalle)
    └── reportes/  data-access · feature (grid)
```

- **Standalone** por defecto, `inject()`, rutas **lazy** por dominio y `withComponentInputBinding` (los parámetros de ruta llegan como `input()`).
- **Signals:** `AuthStore` (sesión en `signal`; `autenticado`, `rol` y `esCoordinador` como `computed`; `effect` que persiste y programa el cierre automático al expirar el JWT). En el registro, `toSignal(valueChanges)` → `computed` (volumen, liquidación, puede registrar) y `effect` (revalidar cuando llegan los parámetros de BD y guardar un borrador). Las lecturas usan **`httpResource`**, API estable en Angular 22.
- **Reactive Forms tipados** en lugar de Signal Forms, que en Angular 22.3 sigue marcado como experimental. Por eso el subformulario usa `ChangeDetectionStrategy.Eager` (en Angular 22 OnPush ya es el valor por defecto).
- **Control de entradas:** la directiva `appFiltro` bloquea cada tecla no permitida (`beforeinput`) y sanea lo pegado (`input`). Los validadores replican los patrones del dominio .NET.
- **Seguridad:** interceptor funcional que adjunta `Bearer` solo a la API; interceptor de errores que ante un **401** cierra la sesión y redirige a `/login?expirada=1`; guards `CanActivateFn` de autenticación y de rol; la sesión vive en `sessionStorage`.
- **Impresión:** remesa y factura (siempre a nombre del remitente) como componentes con estilos `@media print`. El reporte reutiliza la misma vista con `?documento=remesa|factura`.

