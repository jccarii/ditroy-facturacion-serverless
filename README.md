# Ditroy S.A.C. — Sistema de Facturación Serverless

Interfaz web de emisión y consulta de comprobantes fiscales (**BOLETA** / **FACTURA**) integrada con una arquitectura serverless en **Microsoft Azure** (**Azure Functions**, **Azure Cosmos DB** y **Azure Blob Storage**).

## Arquitectura y Endpoint de Producción

- **Frontend:** Interfaz estática estilo talonario (`REGISTRO FISCAL`, series `B001` / `F001`) con envío `POST`, estados de carga/error y panel de **Constancia** (`HTTP 201 OK`).
- **Endpoint de producción:** `(https://ditroy-func-prod.azurewebsites.net/api/comprobantes)`
- **Persistencia:** Documentos JSON en **Azure Cosmos DB** (contenedor `comprobantes`, partition key `/localId`) y respaldo XML en **Azure Blob Storage**.

---

## Cómo levantar el frontend en local

### Requisitos previos

- **Node.js** (v18 o superior) con `npm` / `npx`.
- Acceso a internet para consumir el endpoint en Azure.

### Pasos

1. **Ubícate en la carpeta del frontend:**

   ```bash
   cd frontend
   ```

2. **Levanta un servidor estático local en el puerto `3000`:**

   ```bash
   npx serve -l 3000
   ```

   _(Alternativa con Python: `python -m http.server 3000`)_

3. **Abre la aplicación en el navegador:**
   ```text
   http://localhost:3000
   ```

---

## Cómo realizar una prueba de emisión

1. **Enlace de Servicio:**
   - Verifica que la URL apunte a `(https://ditroy-func-prod.azurewebsites.net/api/comprobantes)`.
   - Ingresa la `x-functions-key` de la función en Azure (`ditroy-func-prod`).
2. **Datos del Comprobante y Detalle de Ítems:**
   - Selecciona el local (`LOCAL-01` / `LOCAL-02`), tipo de comprobante (`BOLETA` o `FACTURA`), serie/correlativo, datos del cliente y los ítems (`codigoSku`, `descripcion`, `cantidad`, `precioUnitarioConIgv`).
3. **Emitir y verificar:**
   - Haz clic en **Emitir Comprobante** y verifica la respuesta **`HTTP 201 OK`** en el panel **IV. CONSTANCIA**.
   - Revisa `totalVenta`, `opGravadas`, `igv`, `hashXmlSimulado` y `creadoEn` en la respuesta JSON.
