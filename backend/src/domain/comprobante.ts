export type LocalId = "LOCAL-01" | "LOCAL-02";
export type TipoComprobante = "BOLETA" | "FACTURA";
export type EstadoComprobante = "RECIBIDO" | "VALIDADO" | "EMITIDO" | "ERROR";

export interface ItemVenta {
  codigoSku: string;
  descripcion: string;
  cantidad: number;
  precioUnitarioConIgv: number;
}

export interface ClienteMinorista {
  tipoDoc: "DNI" | "RUC";
  numeroDoc: string;
  nombreRazonSocial: string;
  correo?: string;
}

export interface SolicitudComprobante {
  localId: LocalId;
  tipoComprobante: TipoComprobante;
  cliente: ClienteMinorista;
  items: ItemVenta[];
  idempotencyKey?: string;
}

export interface ComprobanteCalculado {
  id: string;
  localId: LocalId;
  tipoComprobante: TipoComprobante;
  serieCorrelativo: string;
  estado: EstadoComprobante;
  cliente: ClienteMinorista;
  items: Array<ItemVenta & { subtotalLinea: number }>;
  totalVenta: number;
  opGravadas: number;
  igv: number;
  hashXmlSimulado: string;
  creadoEn: string;
}

const IGV_TASA = 0.18;
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export function validarYCalcularComprobante(
  input: SolicitudComprobante,
  correlativoNum: number
): { ok: true; data: ComprobanteCalculado } | { ok: false; errores: string[] } {
  const errores: string[] = [];

  if (!["LOCAL-01", "LOCAL-02"].includes(input.localId)) {
    errores.push("El localId debe ser LOCAL-01 o LOCAL-02.");
  }
  if (input.tipoComprobante === "FACTURA" && input.cliente.tipoDoc !== "RUC") {
    errores.push("Las facturas minoristas requieren cliente con RUC.");
  }
  if (input.cliente.tipoDoc === "DNI" && !/^\d{8}$/.test(input.cliente.numeroDoc)) {
    errores.push("El DNI debe tener exactamente 8 dígitos numéricos.");
  }
  if (input.cliente.tipoDoc === "RUC" && !/^(10|20)\d{9}$/.test(input.cliente.numeroDoc)) {
    errores.push("El RUC debe tener 11 dígitos y comenzar con 10 o 20.");
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    errores.push("Debe incluir al menos un teléfono celular o accesorio en la venta.");
  }

  let totalVenta = 0;
  const itemsCalculados = (input.items || []).map((item, idx) => {
    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      errores.push(`Ítem #${idx + 1}: la cantidad debe ser un entero positivo.`);
    }
    if (typeof item.precioUnitarioConIgv !== "number" || item.precioUnitarioConIgv <= 0) {
      errores.push(`Ítem #${idx + 1}: el precio unitario debe ser mayor a cero.`);
    }
    const subtotalLinea = round2(item.cantidad * item.precioUnitarioConIgv);
    totalVenta = round2(totalVenta + subtotalLinea);
    return { ...item, subtotalLinea };
  });

  if (errores.length > 0) {
    return { ok: false, errores };
  }

  const opGravadas = round2(totalVenta / (1 + IGV_TASA));
  const igv = round2(totalVenta - opGravadas);
  const serie = input.localId === "LOCAL-01"
    ? (input.tipoComprobante === "FACTURA" ? "F001" : "B001")
    : (input.tipoComprobante === "FACTURA" ? "F002" : "B002");
  const correlativoStr = String(correlativoNum).padStart(6, "0");
  const serieCorrelativo = `${serie}-${correlativoStr}`;

  return {
    ok: true,
    data: {
      id: `${input.localId}-${serieCorrelativo}-${Date.now()}`,
      localId: input.localId,
      tipoComprobante: input.tipoComprobante,
      serieCorrelativo,
      estado: "VALIDADO",
      cliente: input.cliente,
      items: itemsCalculados,
      totalVenta,
      opGravadas,
      igv,
      hashXmlSimulado: `SHA256-SIM-${Buffer.from(serieCorrelativo + "|" + totalVenta).toString("base64url")}`,
      creadoEn: new Date().toISOString()
    }
  };
}
