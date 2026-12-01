import { performance } from 'node:perf_hooks';

const port = Number(process.env.LOAD_TEST_PORT ?? 3000);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('LOAD_TEST_PORT debe ser un puerto local válido entre 1024 y 65535.');
}

const target = `http://127.0.0.1:${port}/v1/welcome`;
const requestLimit = 10;
const concurrency = 2;
const requestTimeoutMs = 3000;

const latencies = [];
const statusCounts = new Map();
let networkErrors = 0;
let nextRequest = 0;

async function worker() {
  while (nextRequest < requestLimit) {
    nextRequest += 1;
    const requestStarted = performance.now();

    try {
      const response = await fetch(target, {
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      latencies.push(performance.now() - requestStarted);
      statusCounts.set(response.status, (statusCounts.get(response.status) ?? 0) + 1);
      await response.arrayBuffer();
    } catch (error) {
      networkErrors += 1;
      latencies.push(performance.now() - requestStarted);
      console.error(`Solicitud fallida: ${error.message}`);
    }
  }
}

function percentile(values, ratio) {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  return sorted[Math.ceil(sorted.length * ratio) - 1];
}

const startedAt = new Date().toISOString();
const timer = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const elapsedSeconds = (performance.now() - timer) / 1000;
const successfulResponses = [...statusCounts.entries()]
  .filter(([status]) => status >= 200 && status < 300)
  .reduce((total, [, count]) => total + count, 0);
const httpErrors = requestLimit - successfulResponses - networkErrors;

console.log(`Destino local: ${target}`);
console.log(`Inicio UTC: ${startedAt}`);
console.log(`Solicitudes: ${requestLimit}; concurrencia: ${concurrency}`);
console.log(`Duración observada: ${elapsedSeconds.toFixed(3)} s`);
console.log(`Respuestas 2xx: ${successfulResponses}; errores de red: ${networkErrors}`);
console.log(`Respuestas HTTP no-2xx: ${httpErrors}`);
console.log(
  `Códigos HTTP: ${[...statusCounts.entries()]
    .map(([status, count]) => `${status}=${count}`)
    .join(', ') || 'ninguno'}`,
);
console.log(`Latencia p50: ${percentile(latencies, 0.5).toFixed(2)} ms`);
console.log(`Latencia p95: ${percentile(latencies, 0.95).toFixed(2)} ms`);
console.log(`Latencia máxima: ${Math.max(...latencies, 0).toFixed(2)} ms`);
console.log(`Rendimiento observado: ${(requestLimit / elapsedSeconds).toFixed(2)} solicitudes/s`);

if (networkErrors > 0 || httpErrors > 0) process.exitCode = 1;
