import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";
import { CosmosClient } from "@azure/cosmos";
import { validarYCalcularComprobante, SolicitudComprobante } from "../domain/comprobante";

export async function emitirComprobante(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  try {
    const body = (await request.json()) as SolicitudComprobante;
    const correlativoSimulado = Math.floor(100000 + Math.random() * 899999);
    const validacion = validarYCalcularComprobante(body, correlativoSimulado);

    if (!validacion.ok) {
      return {
        status: 400,
        jsonBody: { mensaje: "Solicitud de comprobante inválida", errores: validacion.errores }
      };
    }

    const comp = validacion.data;
    const xmlContenido = `<?xml version="1.0" encoding="UTF-8"?>
<ComprobanteElectronico emisor="DITROY S.A.C." local="${comp.localId}" numero="${comp.serieCorrelativo}">
  <Cliente tipoDoc="${comp.cliente.tipoDoc}" numDoc="${comp.cliente.numeroDoc}">${comp.cliente.nombreRazonSocial}</Cliente>
  <Totales moneda="PEN" opGravadas="${comp.opGravadas.toFixed(2)}" igv="${comp.igv.toFixed(2)}" total="${comp.totalVenta.toFixed(2)}" />
  <FirmaSimulada algoritmo="SHA-256-DEMO">${comp.hashXmlSimulado}</FirmaSimulada>
</ComprobanteElectronico>`;

    const blobConn = process.env.BLOB_STORAGE_CONNECTION_STRING || "";
    if (blobConn) {
      const blobService = BlobServiceClient.fromConnectionString(blobConn);
      const xmlContainer = blobService.getContainerClient("xml");
      await xmlContainer.createIfNotExists();
      const rutaBlob = `${comp.localId}/${comp.serieCorrelativo}.xml`;
      const blockBlob = xmlContainer.getBlockBlobClient(rutaBlob);
      await blockBlob.upload(xmlContenido, Buffer.byteLength(xmlContenido), {
        blobHTTPHeaders: { blobContentType: "application/xml" }
      });
    }

    const cosmosEndpoint = process.env.COSMOS_DB_ENDPOINT || "";
    const cosmosKey = process.env.COSMOS_DB_KEY || "";
    if (cosmosEndpoint && cosmosKey) {
      const cosmos = new CosmosClient({ endpoint: cosmosEndpoint, key: cosmosKey });
      const container = cosmos.database("facturacion").container("comprobantes");
      await container.items.upsert({
        ...comp,
        estado: "RECIBIDO",
        blobXmlPath: `${comp.localId}/${comp.serieCorrelativo}.xml`
      });
    }

    context.log(`Comprobante ${comp.serieCorrelativo} (${comp.localId}) procesado por S/. ${comp.totalVenta.toFixed(2)}`);
    return { status: 201, jsonBody: comp };
  } catch (err) {
    context.error("Error en emitirComprobante:", err);
    return { status: 500, jsonBody: { mensaje: "Error interno al procesar el comprobante" } };
  }
}

app.http("emitirComprobante", {
  methods: ["POST"],
  authLevel: "function",
  route: "comprobantes",
  handler: emitirComprobante
});
