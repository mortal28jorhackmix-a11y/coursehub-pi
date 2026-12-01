# CourseHub API

API REST desarrollada con NestJS para administrar cursos, estudiantes e inscripciones. Utiliza PostgreSQL como base de datos, TypeORM para el acceso a datos y `class-validator` para validar las solicitudes.

## Funcionalidades

- Gestión de cursos, incluyendo consulta por nivel, paginación y ordenamiento.
- Gestión de estudiantes, con filtros por carrera, semestre y estado.
- Gestión de inscripciones entre estudiantes y cursos.
- Búsqueda de inscripciones por nombre de estudiante o título de curso, filtros por estudiante, curso y estado activo, y paginación.
- Validación global de los datos recibidos y respuestas HTTP de error para solicitudes inválidas o recursos inexistentes.
- Prevención de inscripciones duplicadas y de inscripciones de estudiantes inactivos.

## Requisitos

- Node.js 22 LTS y npm. Instala Node.js.
- PostgreSQL instalado , y una base de datos para el proyecto (por ejemplo, `coursehub`).

## Variables de entorno

La aplicación requiere estas variables para conectarse a PostgreSQL:

| Variable | Requerida | Valor de ejemplo |
| --- | --- | --- |
| `DB_HOST` | Sí | `localhost` |
| `DB_PORT` | No; por defecto `5432` | `5432` |
| `DB_NAME` | Sí | `coursehub` |
| `DB_USER` | Sí | `postgres` |
| `DB_PASSWORD` | Sí; puede estar vacía | `tu_clave` |
| `PORT` | No; por defecto `3000` | `3000` |
| `NODE_ENV` | No; por defecto `development` | `development` |
| `JWT_SECRET` | Sí; mínimo 32 caracteres | Secreto generado localmente |
| `JWT_EXPIRES_IN` | No; por defecto `1h` | `1h` |

Antes de iniciar el proyecto, crea un archivo `.env` en la raíz con estas variables. Usa un secreto aleatorio propio para `JWT_SECRET` y actualiza las credenciales de PostgreSQL:

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=coursehub
DB_USER=postgres
DB_PASSWORD=tu_clave
JWT_SECRET=usa_un_secreto_aleatorio_de_32_caracteres_o_mas
JWT_EXPIRES_IN=1h
```

## Inicio en desarrollo

Instala las dependencias e inicia la API:

```bash
npm install
npm run start:dev
```


La API escucha en `http://localhost:3000` por defecto. El puerto se puede cambiar mediante `PORT`.

## Ejecutar con Docker

La imagen usa dos etapas: compila la API y luego copia al contenedor final solo `dist`, el manifiesto de la aplicación y las dependencias de producción. El archivo `.dockerignore` evita enviar dependencias locales, archivos de entorno y otros archivos que no necesita la imagen.

Necesitas Docker Desktop y PostgreSQL en ejecución. Crea el archivo `.env` siguiendo la sección anterior y usa credenciales locales de práctica. Construye la imagen desde la raíz del proyecto:

```bash
docker build -t coursehub-api:local .
```

Inicia el contenedor en Windows con Docker Desktop. `host.docker.internal` permite que el contenedor alcance PostgreSQL que corre en tu computadora:

```powershell
docker run --rm --name coursehub-api -p 3000:3000 --env-file .env -e NODE_ENV=production -e DB_HOST=host.docker.internal coursehub-api:local
```

La API toma las credenciales y secretos desde las variables de entorno; `.env` no se copia dentro de la imagen. Comprueba `http://localhost:3000/v1/welcome` o abre Swagger en `http://localhost:3000/docs`. Detén el contenedor con `Ctrl+C`. Si modificas el código, vuelve a construir la imagen y recrea el contenedor para cargar los cambios.

## Prueba de carga local y extensión GraphQL

La extensión GraphQL añade una consulta pública de solo lectura en `POST /graphql`. Para mantener su alcance acotado, `courses` devuelve como máximo 10 cursos y solo expone `id`, `title` y `level`. GraphiQL está disponible fuera de producción; en el contenedor de producción se puede consultar la API con:

```powershell
$body = '{"query":"{ courses { id title level } }"}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/graphql -ContentType 'application/json' -Body $body
```

La prueba de carga usa únicamente `http://127.0.0.1`, una ruta pública local que no consulta ni modifica datos. Ejecuta 10 solicitudes como máximo, con concurrencia 2 y tiempo límite de 3 segundos por solicitud. Para probar el puerto habitual `3000`:

```powershell
npm run load:local
```

Si el contenedor publica otro puerto, puedes indicar ese puerto local, por ejemplo `$env:LOAD_TEST_PORT=3001; npm run load:local` en PowerShell.

El script imprime duración, códigos HTTP, latencias p50/p95/máxima y solicitudes por segundo. El límite global actual de la API es 20 solicitudes por minuto; por eso la práctica se limita a 10 solicitudes y no pretende certificar capacidad ni escalabilidad. Registra la salida real y tus observaciones en `docs/etapa4-semana15-evidencia.md`.

## OpenAPI, versionado y autenticación

La API publica su contrato OpenAPI mediante Swagger UI en:

```text
http://localhost:3000/docs
```

La documentación se genera con `@nestjs/swagger`.

El versionado URI está habilitado en `src/main.ts` con `VersioningType.URI`. Los controladores de la API declaran la versión `1`, por lo que las rutas se exponen bajo el prefijo `/v1`. Por ejemplo, `GET /v1/courses` y `POST /v1/auth/login`. Swagger muestra ese mismo prefijo.

La configuración OpenAPI de `src/main.ts` define el título, la descripción, la versión del contrato y el esquema Bearer JWT. En los endpoints protegidos de cursos, `src/courses/courses.controller.ts` documenta Bearer y las respuestas de autorización `401` y `403`. El DTO `CreateCourseDto`, en `src/courses/dto/create-course.dto.ts`, documenta los campos `title` y `level` con ejemplos y restricciones.

### Flujo principal de demostración

Con la aplicación y PostgreSQL en ejecución, se puede demostrar el contrato desde Thunder Client:

1. Iniciar sesión con `POST /v1/auth/login` y obtener un token JWT.
2. Leer cursos con `GET /v1/courses`.
3. Crear un curso con `POST /v1/courses`, enviando un token Bearer de un usuario `teacher` o `admin` y un cuerpo como:

   ```json
   {
     "title": "Curso de prueba",
     "level": "beginner"
   }
   ```

La creación responde `201` cuando se acepta. Un token ausente o inválido produce `401`; un usuario sin el rol requerido produce `403`. La operación de creación está protegida con JWT y roles.

En Thunder Client, organiza estas solicitudes en una colección llamada `CourseHub API`. Para compartir la colección desde el repositorio, activa **Save to Workspace**; Thunder Client la guarda en `thunder-tests/`. Usa variables como `baseUrl` y `token` y mantén las contraseñas y los tokens reales en un entorno local, nunca en archivos versionados. El flujo no necesita la solicitud de registro si ya existe una cuenta de prueba.

Para la evidencia, captura Swagger mostrando las rutas `/v1`, el detalle del `POST /v1/courses` (Bearer, DTO y respuestas), y Thunder Client mostrando las respuestas `200` de lectura y `201` de creación. Oculta credenciales y tokens.

## Endpoints y consultas de la Semana 6

Los ejemplos usan `curl` y presuponen que la API está ejecutándose localmente en el puerto `3000`.

### Cursos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/courses` | Lista cursos con filtros, paginación y ordenamiento. |
| `GET` | `/v1/courses/:id` | Obtiene un curso por ID. |
| `POST` | `/v1/courses` | Crea un curso. |
| `PATCH` | `/v1/courses/:id` | Actualiza el título o nivel de un curso. |
| `DELETE` | `/v1/courses/:id` | Elimina un curso. |

Parámetros opcionales de `GET /v1/courses`:

| Parámetro | Descripción |
| --- | --- |
| `level` | Filtra por nivel: `beginner`, `intermediate` o `advanced`. |
| `page` | Página solicitada; empieza en `1` y por defecto es `1`. |
| `limit` | Resultados por página, entre `1` y `50`; por defecto `10`. |
| `sortBy` | Campo de orden: `id`, `title` o `level`; por defecto `id`. |
| `order` | Dirección `ASC` o `DESC`; por defecto `ASC`. |

La respuesta de listado contiene `items` y `meta`, con `total`, `page`, `limit` y `totalPages`. Consulta de ejemplo con filtro, paginación y ordenamiento:

```bash
curl "http://localhost:3000/v1/courses?level=beginner&page=1&limit=10&sortBy=title&order=ASC"
```

Ejemplo de cuerpo para crear un curso:

```json
{
  "title": "Introducción a NestJS",
  "level": "beginner"
}
```

La creación y actualización de cursos requieren un token Bearer de un usuario `teacher` o `admin`; cada docente solo puede actualizar sus propios cursos. La eliminación requiere el rol `admin`.

### Estudiantes

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/estudiantes` | Lista estudiantes; admite filtros por carrera, semestre y estado activo. |
| `GET` | `/v1/estudiantes/:id` | Obtiene un estudiante por ID. |
| `POST` | `/v1/estudiantes` | Crea un estudiante. |
| `PATCH` | `/v1/estudiantes/:id` | Actualiza los datos de un estudiante. |
| `PATCH` | `/v1/estudiantes/:id/estado` | Alterna el estado activo/inactivo. |
| `DELETE` | `/v1/estudiantes/:id` | Elimina un estudiante activo. |

Parámetros opcionales de `GET /v1/estudiantes`: `career`, `semester` e `isActive` (`true` o `false`). Ejemplo de consulta combinando filtros:

```bash
curl "http://localhost:3000/v1/estudiantes?career=Ingenieria&semester=3&isActive=true"
```

No se permite eliminar estudiantes inactivos y el correo electrónico debe ser único.

### Inscripciones

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/enrollments` | Inscribe a un estudiante en un curso. |
| `GET` | `/v1/enrollments` | Busca y lista inscripciones con filtros y paginación. |
| `GET` | `/v1/students/:studentId/enrollments` | Lista las inscripciones de un estudiante. |
| `GET` | `/v1/courses/:courseId/enrollments` | Lista las inscripciones de un curso. |
| `DELETE` | `/v1/enrollments/:id` | Elimina una inscripción. |

Parámetros opcionales de `GET /v1/enrollments`:

| Parámetro | Descripción |
| --- | --- |
| `search` | Busca parcialmente, sin distinguir mayúsculas, por nombre de estudiante o título del curso. |
| `studentId` | Filtra por ID de estudiante. |
| `courseId` | Filtra por ID de curso. |
| `activeOnly` | Con `true`, limita los resultados a estudiantes activos. |
| `page` | Página solicitada; empieza en `1` y por defecto es `1`. |
| `limit` | Resultados por página, entre `1` y `50`; por defecto `10`. |

La búsqueda textual utiliza `ILIKE` de PostgreSQL. La respuesta de listado contiene `items` y `meta`, con `total`, `page` y `limit`. Ejemplo de consulta por nombre o título, limitada a estudiantes activos y paginada:

```bash
curl "http://localhost:3000/v1/enrollments?search=ana&activeOnly=true&page=1&limit=10"
```

Ejemplo de cuerpo para crear una inscripción:

```json
{
  "studentId": 1,
  "courseId": 1
}
```

Una inscripción requiere que existan tanto el estudiante como el curso; el estudiante debe estar activo y no puede estar ya inscrito en ese curso.

## Validación y errores

La aplicación aplica un `ValidationPipe` global que transforma los valores de entrada, elimina propiedades no declaradas y rechaza solicitudes que incluyan propiedades adicionales. Los errores se devuelven con los códigos HTTP correspondientes; por ejemplo, `400` para datos inválidos, `404` para recursos inexistentes y `409` para conflictos como correos o inscripciones duplicados.

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm run start:dev` | Inicia la aplicación en modo desarrollo con recarga automática. |
| `npm run build` | Compila la aplicación. |
| `npm run start:prod` | Inicia la aplicación compilada. |
| `npm test` | Ejecuta las pruebas unitarias. |
| `npm run test:e2e` | Ejecuta las pruebas end-to-end. |
| `npm run lint` | Analiza el código fuente y las pruebas. |
| `npm run format` | Formatea los archivos TypeScript de `src/` y `test/`. |

## Semana 12 · Sesiones 23 y 24: pruebas unitarias

Estas sesiones practican pruebas unitarias que protegen reglas de negocio y verifican que los controladores deleguen correctamente. El proyecto ejecuta Vitest; los ejemplos de la guía que usan Jest se adaptan con `vi.fn()` y `vi.clearAllMocks()`.

### Sesión 23 · Reglas de negocio

La prueba de `UpdateCourseUseCase` está en `src/courses/use-cases/update-course.use-case.spec.ts`. Usa un repositorio simulado inyectado mediante `COURSE_REPOSITORY`, por lo que no abre una conexión a PostgreSQL ni realiza solicitudes de red.

Los casos cubiertos son:

- El docente propietario puede actualizar su curso y el repositorio guarda el resultado.
- La actualización se rechaza con `ForbiddenException` cuando otro docente intenta modificar el curso; el repositorio no guarda cambios.
- La actualización se rechaza con `NotFoundException` cuando el curso no existe; el repositorio no guarda cambios.

Ejecuta solo estas pruebas con:

```bash
npm test -- src/courses/use-cases/update-course.use-case.spec.ts
```

### Sesión 24 · Controlador y cobertura

La prueba de `CoursesController` está en `src/courses/courses.controller.spec.ts`. Simula `UpdateCourseUseCase` y verifica que el método `update` delegue el identificador, el DTO y el usuario autenticado.

```bash
npm test -- src/courses/courses.controller.spec.ts
```

Para ejecutar toda la suite unitaria:

```bash
npm test
```

Para generar el reporte de cobertura:

```bash
npm test -- --coverage
```

La cobertura sirve para encontrar código o ramas que aún no ejecutan las pruebas; el porcentaje no es un objetivo por sí solo. Conviene priorizar pruebas que expresen comportamientos y reglas importantes.

### Demostración de la regla de autorización

Con la regla original, ejecuta primero toda la suite con `npm test`. Después, cambia temporalmente en `src/courses/use-cases/update-course.use-case.ts` la condición de propiedad `course.createdByUserId !== actor.id` por `course.createdByUserId === actor.id` y ejecuta:

```bash
npm test -- src/courses/use-cases/update-course.use-case.spec.ts
```

La prueba del docente propietario debe fallar porque la regla temporal invierte quién tiene permiso. Restaura inmediatamente la condición original (`!==`) y vuelve a ejecutar `npm test`; la suite debe pasar otra vez. No dejes la regla temporal en el código.

Si se elimina la prueba de autorización rechazada, queda desprotegido el comportamiento que impide a un docente modificar el curso de otra persona.

### Capturas para la evidencia

- El archivo de prueba del caso de uso, mostrando el repositorio simulado y los tres escenarios; si no caben legibles en una pantalla, usa más de una captura.
- La terminal con los tres casos del caso de uso aprobados.
- El archivo de prueba del controlador y la terminal con su prueba aprobada.
- El README mostrando los comandos y la nota de que las pruebas unitarias no necesitan PostgreSQL ni red.
- La ejecución completa de `npm test`, la falla esperada durante la mutación temporal y la ejecución exitosa después de restaurar la regla.

sesion 20 
 (Semana 10)

Esta API implementa una estrategia de **defensa en profundidad** que incluye:
- **CORS:** Restringido a los orígenes autorizados del cliente web en `src/main.ts`.
- **Rate Limiting:** Protección global mediante `@nestjs/throttler` (20 peticiones por minuto por defecto) y un límite estricto de **5 intentos por minuto** en el endpoint de autenticación (`POST /v1/auth/login`) para prevenir ataques de fuerza bruta[cite: 1, 4].
- **Validación y Tipos:** Uso estricto de DTOs con `ValidationPipe` para rechazar cuerpos malformados o datos no permitidos.
- **HTTPS y Producción:** En entornos de producción, la terminación TLS (HTTPS) debe configurarse en el balanceador de carga o proxy inverso para proteger los tokens Bearer y credenciales en tránsito[cite: 1]. Las credenciales y secretos (`JWT_SECRET`, credenciales de base de datos) se gestionan exclusivamente mediante variables de entorno validadas con Joi.


## Semana 12 · Sesiones 23 y 24: pruebas unitarias

Estas sesiones practican pruebas unitarias que protegen reglas de negocio y verifican que los controladores deleguen correctamente. El proyecto ejecuta Vitest; los ejemplos de la guía que usan Jest se adaptan con `vi.fn()` y `vi.clearAllMocks()`.

### Sesión 23 · Reglas de negocio

La prueba de `UpdateCourseUseCase` está en `src/courses/use-cases/update-course.use-case.spec.ts`. Usa un repositorio simulado inyectado mediante `COURSE_REPOSITORY`, por lo que no abre una conexión a PostgreSQL ni realiza solicitudes de red.

Los casos cubiertos son:

- El docente propietario puede actualizar su curso y el repositorio guarda el resultado.
- La actualización se rechaza con `ForbiddenException` cuando otro docente intenta modificar el curso; el repositorio no guarda cambios.
- La actualización se rechaza con `NotFoundException` cuando el curso no existe; el repositorio no guarda cambios.

Ejecuta solo estas pruebas con:

```bash
npm test -- src/courses/use-cases/update-course.use-case.spec.ts
```

### Sesión 24 · Controlador y cobertura

La prueba de `CoursesController` está en `src/courses/courses.controller.spec.ts`. Simula `UpdateCourseUseCase` y verifica que el método `update` delegue el identificador, el DTO y el usuario autenticado.

```bash
npm test -- src/courses/courses.controller.spec.ts
```

Para ejecutar toda la suite unitaria:

```bash
npm test
```

Para generar el reporte de cobertura:

```bash
npm test -- --coverage
```

La cobertura sirve para encontrar código o ramas que aún no ejecutan las pruebas; el porcentaje no es un objetivo por sí solo. Conviene priorizar pruebas que expresen comportamientos y reglas importantes.

### Demostración de la regla de autorización

Con la regla original, ejecuta primero toda la suite con `npm test`. Después, cambia temporalmente en `src/courses/use-cases/update-course.use-case.ts` la condición de propiedad `course.createdByUserId !== actor.id` por `course.createdByUserId === actor.id` y ejecuta:

```bash
npm test -- src/courses/use-cases/update-course.use-case.spec.ts
```

La prueba del docente propietario debe fallar porque la regla temporal invierte quién tiene permiso. Restaura inmediatamente la condición original (`!==`) y vuelve a ejecutar `npm test`; la suite debe pasar otra vez. No dejes la regla temporal en el código.

Si se elimina la prueba de autorización rechazada, queda desprotegido el comportamiento que impide a un docente modificar el curso de otra persona.

## Pruebas unitarias

Ejecuta todas las pruebas unitarias con:

```bash
npm test


#SESION 25 Y 26
## Verificaciones locales

Requisitos: Node.js 22, npm y PostgreSQL.

Para ejecutar las pruebas e2e, crea en PostgreSQL una base exclusiva llamada `coursehub_test` y configura `.env.test` en la raíz del proyecto con las credenciales locales. El archivo debe incluir `NODE_ENV=test` y `DB_NAME=coursehub_test`. No hay qye subir `.env.test` al repositorio; porque ya esta en `.gitignore`.

en la raíz del proyecto, ejecutar:

```bash
npm ci
npm run lint
npm test
npm run test:e2e
npm run build
```

SESION 27-28 SEMANA 14
## Swagger, versionado y pruebas

La API genera su documentación OpenAPI con `@nestjs/swagger`, disponible en `http://localhost:3000/docs`. Las rutas usan versionado URI y están bajo `/v1`.

Los endpoints protegidos de cursos requieren Bearer JWT. Swagger documenta las respuestas `401` y `403`, y el DTO para crear cursos incluye `title` y `level`.

En Thunder Client, la colección `CourseHub API` demuestra el flujo: iniciar sesión (`POST /v1/auth/login`), listar cursos (`GET /v1/courses`) y crear un curso (`POST /v1/courses`). Las contraseñas y los tokens se mantienen fuera del repositorio.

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
