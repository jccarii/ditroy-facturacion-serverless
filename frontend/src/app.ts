interface ClientePayload {
  tipoDoc: 'DNI' | 'RUC';
  numeroDoc: string;
  nombreRazonSocial: string;
}

interface ItemPayload {
  codigoSku: string;
  descripcion: string;
  cantidad: number;
  precioUnitarioConIgv: number;
}

interface ComprobanteRequest {
  localId: 'LOCAL-01' | 'LOCAL-02';
  tipoComprobante: 'BOLETA' | 'FACTURA';
  cliente: ClientePayload;
  items: ItemPayload[];
}

function getInput(id: string): HTMLInputElement {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`No se encontró el input #${id}`);
  }
  return el;
}

function getSelect(id: string): HTMLSelectElement {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLSelectElement)) {
    throw new Error(`No se encontró el select #${id}`);
  }
  return el;
}

function parseNumeroDecimal(raw: string): number {
  const normalizado = raw.trim().replace(',', '.');
  return Number(normalizado);
}

const form = document.getElementById('comprobante-form') as HTMLFormElement | null;
const btnEmitir = document.getElementById('btn-emitir') as HTMLButtonElement | null;
const badgeEl = document.getElementById('estado-badge') as HTMLDivElement | null;
const preEl = document.getElementById('resultado-json') as HTMLPreElement | null;

if (form && btnEmitir && badgeEl && preEl) {
  form.addEventListener('submit', async (event: SubmitEvent) => {
    event.preventDefault();

    btnEmitir.disabled = true;
    badgeEl.className = 'badge';
    badgeEl.textContent = 'Enviando comprobante...';

    try {
      const endpoint = getInput('apiUrl').value.trim();
      const funcKeyValue = getInput('funcKey').value.trim();

      const payload: ComprobanteRequest = {
        localId: getSelect('localId').value as 'LOCAL-01' | 'LOCAL-02',
        tipoComprobante: getSelect('tipoComprobante').value as 'BOLETA' | 'FACTURA',
        cliente: {
          tipoDoc: getSelect('tipoDoc').value as 'DNI' | 'RUC',
          numeroDoc: getInput('numeroDoc').value.trim(),
          nombreRazonSocial: getInput('nombreRazonSocial').value.trim(),
        },
        items: [
          {
            codigoSku: getInput('codigoSku').value.trim(),
            descripcion: getInput('descripcion').value.trim(),
            cantidad: Number(getInput('cantidad').value),
            precioUnitarioConIgv: parseNumeroDecimal(getInput('precioUnitarioConIgv').value),
          },
        ],
      };

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (funcKeyValue) {
        headers['x-functions-key'] = funcKeyValue;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      const textBody = await response.text();
      let parsed: unknown = textBody;
      try {
        parsed = JSON.parse(textBody);
      } catch {}

      const ok = response.status >= 200 && response.status < 300;
      badgeEl.className = `badge ${ok ? 'ok' : 'err'}`;
      badgeEl.textContent = `HTTP ${response.status} ${response.statusText}`;
      preEl.textContent = JSON.stringify(parsed, null, 2);
    } catch (error) {
      badgeEl.className = 'badge err';
      badgeEl.textContent = 'Error de red o cliente';
      preEl.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      btnEmitir.disabled = false;
    }
  });
}
