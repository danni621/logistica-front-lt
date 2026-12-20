import { HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import { liquidar } from '../domains/envios/domain/liquidacion';
import {
  Ciudad, ConfiguracionTarifas, EnvioDetalle, EnvioResumen, Factura, RegistrarEnvio, ResolucionEstado, Tercero,
} from '../domains/envios/domain/modelos';
import { PATRONES } from '../domains/envios/domain/reglas-formato';

/**
 * API SIMULADA — solo se incluye en el build "demo" (GitHub Pages), nunca en producción.
 * Reproduce el contrato de la API .NET (mismas rutas, DTO, códigos HTTP y ProblemDetails) para que
 * el demo público funcione sin servidor. La liquidación usa la MISMA función pura del dominio del
 * frontend, y la numeración DIAN imita la regla principal → contingencia del backend.
 * Los datos viven en localStorage del visitante.
 */

const CLAVE = 'logistica.demo.datos';
const PARAMETROS: ConfiguracionTarifas = {
  tarifaBase: 45000, pesoBaseKg: 5, valorKgAdicional: 2000, topeValorDeclarado: 1500000, limiteVolumenM3: 1.2,
  porcentajeIva: 19,
  rangosValorDeclarado: [
    { desde: 0, hasta: 100000, porcentaje: 1 }, { desde: 100000, hasta: 500000, porcentaje: 1.5 },
    { desde: 500000, hasta: 750000, porcentaje: 2.5 }, { desde: 750000, hasta: 1000000, porcentaje: 3 },
    { desde: 1000000, hasta: 1500000, porcentaje: 4 },
  ],
};

const CIUDADES: Ciudad[] = ([
  ['91001', 'Leticia', 'Amazonas'], ['05001', 'Medellín', 'Antioquia'], ['81001', 'Arauca', 'Arauca'],
  ['08001', 'Barranquilla', 'Atlántico'], ['11001', 'Bogotá D.C.', 'Bogotá D.C. / Cundinamarca'],
  ['13001', 'Cartagena de Indias', 'Bolívar'], ['15001', 'Tunja', 'Boyacá'], ['17001', 'Manizales', 'Caldas'],
  ['18001', 'Florencia', 'Caquetá'], ['85001', 'Yopal', 'Casanare'], ['19001', 'Popayán', 'Cauca'],
  ['20001', 'Valledupar', 'Cesar'], ['27001', 'Quibdó', 'Chocó'], ['23001', 'Montería', 'Córdoba'],
  ['94001', 'Inírida', 'Guainía'], ['95001', 'San José del Guaviare', 'Guaviare'], ['41001', 'Neiva', 'Huila'],
  ['44001', 'Riohacha', 'La Guajira'], ['47001', 'Santa Marta', 'Magdalena'], ['50001', 'Villavicencio', 'Meta'],
  ['52001', 'Pasto', 'Nariño'], ['54001', 'Cúcuta', 'Norte de Santander'], ['86001', 'Mocoa', 'Putumayo'],
  ['63001', 'Armenia', 'Quindío'], ['66001', 'Pereira', 'Risaralda'],
  ['88001', 'San Andrés', 'San Andrés, Providencia y Santa Catalina'], ['68001', 'Bucaramanga', 'Santander'],
  ['70001', 'Sincelejo', 'Sucre'], ['73001', 'Ibagué', 'Tolima'], ['76001', 'Cali', 'Valle del Cauca'],
  ['97001', 'Mitú', 'Vaupés'], ['99001', 'Puerto Carreño', 'Vichada'],
] as const).map(([codigo, nombre, departamento]) => ({ codigo, nombre, departamento }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

const USUARIOS: Record<string, { nombreCompleto: string; rol: 'Operador' | 'Coordinador' }> = {
  coordinador: { nombreCompleto: 'Coordinador Logístico de Prueba', rol: 'Coordinador' },
  operador: { nombreCompleto: 'Operador Logístico de Prueba', rol: 'Operador' },
};

interface Resolucion {
  numeroResolucion: string; prefijo: string; rangoDesde: number; rangoHasta: number; ultimoNumeroUsado: number;
  vigenciaDesde: string; vigenciaHasta: string; activa: boolean; esContingencia: boolean;
}

interface Datos { consecutivo: number; envios: EnvioDetalle[]; resoluciones: Resolucion[] }

/** La principal arranca casi agotada a propósito: a la 6.ª venta se ve entrar la contingencia. */
const datosIniciales = (): Datos => ({
  consecutivo: 1_000_000,
  envios: [],
  resoluciones: [
    { numeroResolucion: '18764000001234', prefijo: 'FELE', rangoDesde: 1, rangoHasta: 5000, ultimoNumeroUsado: 4995,
      vigenciaDesde: '2026-01-01', vigenciaHasta: '2027-12-31', activa: true, esContingencia: false },
    { numeroResolucion: '18764000005678', prefijo: 'FECO', rangoDesde: 1, rangoHasta: 1000, ultimoNumeroUsado: 0,
      vigenciaDesde: '2026-01-01', vigenciaHasta: '2027-12-31', activa: true, esContingencia: true },
  ],
});

function leer(): Datos {
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? (JSON.parse(crudo) as Datos) : datosIniciales();
  } catch {
    return datosIniciales();
  }
}

function guardar(d: Datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* almacenamiento no disponible: sigue en memoria */ }
}

const hoyColombia = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);
const puedeEmitir = (r: Resolucion, hoy: string) =>
  r.activa && hoy >= r.vigenciaDesde && hoy <= r.vigenciaHasta && r.ultimoNumeroUsado < r.rangoHasta;
const seleccionar = (rs: Resolucion[], hoy: string) =>
  rs.filter((r) => puedeEmitir(r, hoy))
    .sort((a, b) => Number(a.esContingencia) - Number(b.esContingencia) || a.vigenciaDesde.localeCompare(b.vigenciaDesde))[0];

// ---------- Respuestas ----------

const ok = <T>(cuerpo: T, status = 200): Observable<HttpResponse<T>> =>
  of(new HttpResponse({ status, body: cuerpo })).pipe(delay(250));

function problema(req: HttpRequest<unknown>, status: number, title: string, codigo: string, detail: string,
  errors?: Record<string, string[]>) {
  return throwError(() => new HttpErrorResponse({
    status, url: req.url, statusText: title,
    error: { status, title, detail, codigo, errors, traceId: 'demo-' + Math.random().toString(16).slice(2, 10) },
  })).pipe(delay(250));
}

function usuarioDelToken(req: HttpRequest<unknown>): string | null {
  const t = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  return t.startsWith('demo.') ? t.split('.')[1] : null;
}

// ---------- Validación de servidor (mismas reglas que el backend) ----------

function validarTercero(t: Tercero | undefined, p: string, e: Record<string, string[]>) {
  const err = (c: string, m: string): void => { e[`${p}.${c}`] = [m]; };
  if (!t) { err('', 'Es obligatorio.'); return; }
  if (!['CC', 'CE', 'NIT', 'PA'].includes(t.tipoDocumento)) err('tipoDocumento', 'Valores permitidos: CC, CE, NIT, PA.');
  else if (!PATRONES.documento[t.tipoDocumento].test(t.numeroDocumento ?? '')) err('numeroDocumento', 'Formato inválido para el tipo.');
  for (const c of ['primerNombre', 'primerApellido'] as const)
    if (!PATRONES.soloLetras.test(t[c] ?? '')) err(c, 'Obligatorio, solo letras.');
  for (const c of ['segundoNombre', 'segundoApellido'] as const)
    if (t[c] && !PATRONES.soloLetras.test(t[c]!)) err(c, 'Solo letras.');
  if (!CIUDADES.some((x) => x.codigo === t.codigoCiudad)) err('codigoCiudad', 'Debe ser una ciudad del catálogo.');
  if (!PATRONES.direccion.test(t.direccion ?? '')) err('direccion', 'Solo letras, números y # - . ,');
  if (!PATRONES.telefono.test(t.telefono ?? '')) err('telefono', 'Solo dígitos, entre 7 y 10.');
}

const detalleTercero = (t: Tercero) => ({
  ...t,
  nombreCompleto: [t.primerNombre, t.segundoNombre, t.primerApellido, t.segundoApellido].filter(Boolean).join(' '),
  ciudad: CIUDADES.find((c) => c.codigo === t.codigoCiudad)!.nombre,
});

// ---------- Interceptor ----------

export const apiSimuladaInterceptor: HttpInterceptorFn = (req) => {
  const ruta = new URL(req.url, location.origin).pathname.replace(/^.*\/api/, '');
  const datos = leer();

  if (ruta === '/auth/login' && req.method === 'POST') {
    const { usuario, contrasena } = req.body as { usuario: string; contrasena: string };
    const u = USUARIOS[usuario?.trim()];
    if (!u || contrasena !== 'Logistica2026*')
      return problema(req, 401, 'No autorizado', 'CREDENCIALES_INVALIDAS', 'Usuario o contraseña incorrectos.');
    return ok({ token: `demo.${usuario.trim()}.sin-firma`, expiraEn: new Date(Date.now() + 3600_000).toISOString(),
      usuario: usuario.trim(), ...u });
  }

  const usuario = usuarioDelToken(req);
  if (!usuario || !USUARIOS[usuario])
    return problema(req, 401, 'No autorizado', 'NO_AUTENTICADO', 'Se requiere un token JWT válido.');

  if (ruta === '/catalogos/ciudades') return ok(CIUDADES);
  if (ruta === '/configuracion/tarifas') return ok(PARAMETROS);

  if (ruta === '/envios' && req.method === 'POST') {
    const cmd = req.body as RegistrarEnvio;
    const errores: Record<string, string[]> = {};
    validarTercero(cmd.remitente, 'remitente', errores);
    validarTercero(cmd.destinatario, 'destinatario', errores);
    if (Object.keys(errores).length)
      return problema(req, 400, 'Datos de entrada inválidos', 'DATOS_INVALIDOS', 'Uno o más datos no son válidos.', errores);

    const r = liquidar(cmd.paquete, PARAMETROS);
    if (r.estado === 'incompleto')
      return problema(req, 400, 'Datos de entrada inválidos', 'DATOS_INVALIDOS', 'Paquete incompleto.');
    if (r.estado === 'bloqueado')
      return problema(req, 422, 'Regla de negocio incumplida',
        r.motivo === 'volumen' ? 'VOLUMEN_EXCEDIDO' : 'VALOR_DECLARADO_EXCEDIDO', r.mensaje);

    const hoy = hoyColombia();
    const res = seleccionar(datos.resoluciones, hoy);
    if (!res)
      return problema(req, 422, 'Regla de negocio incumplida', 'SIN_RESOLUCION_VIGENTE',
        'No hay resolución DIAN disponible (ni principal ni de contingencia).');
    res.ultimoNumeroUsado++;
    const factura: Factura = {
      numeroFactura: `${res.prefijo}${res.ultimoNumeroUsado}`, prefijo: res.prefijo, numero: res.ultimoNumeroUsado,
      numeroResolucion: res.numeroResolucion, rangoDesde: res.rangoDesde, rangoHasta: res.rangoHasta,
      vigenciaDesde: res.vigenciaDesde, vigenciaHasta: res.vigenciaHasta, esContingencia: res.esContingencia,
      estado: 'PendienteDian',
    };
    const remitente = detalleTercero(cmd.remitente);
    const envio: EnvioDetalle = {
      numeroRemesa: ++datos.consecutivo, fechaRegistro: new Date().toISOString(), usuarioRegistro: usuario,
      remitente, destinatario: detalleTercero(cmd.destinatario),
      paquete: { ...cmd.paquete, volumenM3: r.liquidacion.volumenM3 }, liquidacion: r.liquidacion,
      titularFactura: remitente, factura,
    };
    datos.envios.push(envio);
    guardar(datos);
    return ok(envio, 201);
  }

  const detalle = ruta.match(/^\/envios\/(\d+)$/);
  if (detalle && req.method === 'GET') {
    const e = datos.envios.find((x) => x.numeroRemesa === Number(detalle[1]));
    return e ? ok(e) : problema(req, 404, 'Recurso no encontrado', 'RECURSO_NO_ENCONTRADO', `La remesa '${detalle[1]}' no existe.`);
  }

  if (ruta === '/reportes/ventas' || ruta === '/facturacion/resoluciones') {
    if (USUARIOS[usuario].rol !== 'Coordinador')
      return problema(req, 403, 'Acceso denegado', 'SIN_PERMISO', 'Su rol no tiene permiso para este recurso.');

    if (ruta === '/facturacion/resoluciones') {
      const hoy = hoyColombia();
      const enUso = seleccionar(datos.resoluciones, hoy);
      return ok<ResolucionEstado[]>(datos.resoluciones.map((r) => {
        const total = r.rangoHasta - r.rangoDesde + 1;
        const porcentajeConsumo = Math.round(((r.ultimoNumeroUsado - r.rangoDesde + 1) * 10000) / total) / 100;
        const estado = r === enUso ? 'EnUso' : !r.activa ? 'Inactiva' : r.ultimoNumeroUsado >= r.rangoHasta ? 'Agotada'
          : hoy > r.vigenciaHasta ? 'Vencida' : 'Disponible';
        return { ...r, disponibles: r.rangoHasta - r.ultimoNumeroUsado, porcentajeConsumo, estado,
          alerta: estado === 'EnUso' && (porcentajeConsumo >= 90 || r.esContingencia) };
      }));
    }

    const pagina = Number(req.params.get('pagina') ?? 1);
    const tamano = Number(req.params.get('tamanoPagina') ?? 20);
    const items: EnvioResumen[] = [...datos.envios].reverse().slice((pagina - 1) * tamano, pagina * tamano).map((e) => ({
      numeroRemesa: e.numeroRemesa, numeroFactura: e.factura?.numeroFactura ?? null, fechaRegistro: e.fechaRegistro,
      ciudadOrigen: e.remitente.ciudad, direccionOrigen: e.remitente.direccion,
      ciudadDestino: e.destinatario.ciudad, direccionDestino: e.destinatario.direccion,
      pesoKg: e.paquete.pesoKg, valorDeclarado: e.paquete.valorDeclarado, total: e.liquidacion.total,
    }));
    return ok({ items, pagina, tamanoPagina: tamano, totalRegistros: datos.envios.length });
  }

  return problema(req, 404, 'Recurso no encontrado', 'RUTA_NO_ENCONTRADA', `Ruta ${req.method} ${ruta} no simulada.`);
};

/** Reinicia los datos del demo (lo usa el botón del aviso). */
export function reiniciarDemo() {
  localStorage.removeItem(CLAVE);
}
