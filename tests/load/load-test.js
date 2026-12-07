import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 25 },
    { duration: '60s', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const BASE_URL = __ENV.API_URL || 'https://ditroy-func-prod.azurewebsites.net/api/comprobantes';
const FUNC_KEY = __ENV.FUNC_KEY || '';
const APIM_KEY = __ENV.APIM_KEY || '';

export default function () {
  const localId = __VU % 2 === 0 ? 'LOCAL-01' : 'LOCAL-02';
  const payload = JSON.stringify({
    localId,
    tipoComprobante: 'BOLETA',
    cliente: {
      tipoDoc: 'DNI',
      numeroDoc: '74859612',
      nombreRazonSocial: 'Cliente Minorista Demo',
    },
    items: [
      {
        codigoSku: 'CEL-A55-128',
        descripcion: 'Smartphone Galaxy A55 128GB',
        cantidad: 1,
        precioUnitarioConIgv: 1450.0,
      },
    ],
  });

  const headers = {
    'Content-Type': 'application/json',
  };

  if (FUNC_KEY) {
    headers['x-functions-key'] = FUNC_KEY;
  }
  if (APIM_KEY) {
    headers['Ocp-Apim-Subscription-Key'] = APIM_KEY;
  }

  const res = http.post(BASE_URL, payload, { headers });

  check(res, {
    'status es 201 o 429 controlado': (r) => r.status === 201 || r.status === 429,
  });
  sleep(0.5);
}
