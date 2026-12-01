# Evidencia · Avance de Etapa 4 · Semana 15

## Entorno

- Entorno autorizado: API local en Docker Desktop.
- Ruta medida: `GET /v1/welcome` (pública, sin consultas ni cambios en la base de datos).
- Límite de la práctica: 10 solicitudes, concurrencia 2, máximo 3 segundos por solicitud.
- Límite configurado en la API: 20 solicitudes por minuto.

## Resultado observado

Comando en PowerShell: `$env:LOAD_TEST_PORT='3001'; npm run load:local`.

```text
Destino local: http://127.0.0.1:3001/v1/welcome
Inicio UTC: 2026-12-01T04:55:11.244Z
Solicitudes: 10; concurrencia: 2
Duración observada: 0.184 s
Respuestas 2xx: 10; errores de red: 0
Códigos HTTP: 200=10
Latencia p50: 10.06 ms
Latencia p95: 133.54 ms
Latencia máxima: 133.54 ms
Rendimiento observado: 54.45 solicitudes/s
```

Observación: las 10 solicitudes recibieron `200` y no hubo errores de red ni respuestas limitadas. El p95 superó la mediana durante esta muestra corta. Esta medición se realizó contra la imagen final por el puerto local `3001`; no es una garantía de capacidad o escalabilidad.

## Extensión elegida: GraphQL

- Endpoint: `POST /graphql`.
- Consulta: `{ courses { id title level } }`.
- Alcance: consulta pública de solo lectura; usa `CoursesService` existente y limita la respuesta a 10 cursos.
- Evidencia de funcionamiento: consulta ejecutada por `POST /graphql` con `courses { id title level }`; respondió sin errores y devolvió 10 cursos con los tres campos solicitados.
- Prueba automatizada: `npm test -- src/courses/graphql/courses.resolver.spec.ts` (1 prueba aprobada).
- No se reemplaza REST; las escrituras y las rutas existentes mantienen su contrato y protección.

## Configuración y reproducción

La imagen multietapa, el uso de variables externas y los comandos para construir y ejecutar están documentados en la sección «Ejecutar con Docker» del README. `.dockerignore` excluye los archivos `.env`, dependencias locales y artefactos ajenos a la imagen.

Referencias técnicas: [GraphQL con NestJS](https://docs.nestjs.com/graphql/quick-start) y [límite de solicitudes con NestJS](https://docs.nestjs.com/security/rate-limiting).
