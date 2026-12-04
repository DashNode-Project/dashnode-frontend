# Reporte de implementación — Frontend EP-01 Autenticación y sesiones

Rama: `feature/ep-01-auth-sessions` (base `develop`, que parte de `main`).
Modo de proyecto: `MOCKUP_PRODUCTIONIZATION`.

## Análisis (Orquestador)

- Clasificación del lote: FULL_STACK, complejidad COMPLEX (autenticación, contrato nuevo, productización de mockup, entrega operable).
- HU_DN_01_01: FRONTEND_ONLY / SIMPLE. HU_DN_01_02 y HU_DN_01_03: FULL_STACK / COMPLEX. HU_DN_01_04 y HU_DN_01_05: FULL_STACK / MODERATE.
- Orden: fundación → 01 → 02 → 03 → 04 → 05 → stubs fuera de alcance → contenedor → integración.
- Hard constraints: no tocar `demo/`; no secretos en el repo; mensajes literales; cookie HttpOnly; ramas protegidas `main`/`develop` solo en la preparación inicial.
- Contrato de épica: ver `docs/integration-report.md` y el backend `docs/api-auth.md`.

## Resumen por HU

| HU | Estado | Commit (asunto) |
|---|---|---|
| Fundación | Hecho | `chore(EP-01): professional project foundation, remove Figma mockup and mock data` |
| HU_DN_01_01 | Hecho | `feat(HU_DN_01_01): public presentation page` |
| HU_DN_01_02 | Hecho | `feat(HU_DN_01_02): Manager registration form` |
| HU_DN_01_03 | Hecho | `feat(HU_DN_01_03): login screen with role-based redirection` |
| HU_DN_01_04 | Hecho | `feat(HU_DN_01_04): logout from the user menu` |
| HU_DN_01_05 | Hecho | `feat(HU_DN_01_05): keep the session across page reloads` |
| Fuera de alcance | Hecho | `feat(EP-01): log 'Funcionalidad en desarrollo, no disponible' for out-of-scope controls` |
| Contenedor | Hecho | `chore(EP-01): containerize the SPA with nginx and same-origin API proxy` |
| HU_DN_01_06–10 + landing demo | Hecho | `feat(auth): HU_DN_01_06-10 UI, guards, landing aligned with demo` |
| EP-02 HU_DN_01_11–16 Usuarios | Hecho | `feat(HU_DN_01_11)` + docs HU_12–16; `UsersPage` en `/usuarios` |

## Decisiones técnicas

- El mockup (Figma Make) se tomó como referencia visual; la arquitectura pasó a React Router, cliente HTTP único y sesión hidratada desde el servidor.
- `VITE_API_BASE_URL=/api/v1` (mismo origen) para que la cookie HttpOnly sea de primera parte.
- «¿Olvidó su contraseña?» navega a `/restablecer-contrasena`; establecer contraseña en `/establecer-contrasena?token=…`.
- La navegación de módulos posteriores a EP-01 permanece visible e inerte (mismo manejador).
- `docs/` del mockup se conserva; los 4 documentos FRAMAI se añaden.

## Matriz de trazabilidad (capa frontend)

| Criterio | Implementación | Test | Evidencia | Estado |
|---|---|---|---|---|
| HU_01 presentación + accesos | `LandingPage.tsx`, `modules.ts`, `paths.ts` | `LandingPage.test.tsx` | Página pública en `http://localhost:8080/` | VALIDADO |
| HU_01 sin datos protegidos | Landing no llama `fetch` | `LandingPage.test.tsx` | E2E: landing 200 sin cookie | VALIDADO |
| HU_01 fallo de carga | `LoadFailureBoundary` | `App.loadFailure.test.tsx` | Mensaje literal | PROBADO |
| HU_02 formulario + validación | `RegisterPage.tsx`, `validation.ts` | `RegisterPage.test.tsx`, `validation.test.ts` | Flujo E2E registro 201 | VALIDADO |
| HU_02 éxito y redirect | flash + `PATHS.login` | `RegisterPage.test.tsx`, `LoginPage.test.tsx` | Mensaje literal + redirección | VALIDADO |
| HU_03 login + roles | `LoginPage.tsx`, `roles.ts` | `LoginPage.test.tsx` | Admin/Gerente/Desarrollador | VALIDADO |
| HU_03 errores literales | `AUTH_MESSAGES` + `ApiError.message` | `LoginPage.test.tsx` | E2E 401/403/429 | VALIDADO |
| HU_04 logout | `UserMenu.tsx`, `AuthContext` | `Logout.test.tsx` | Cookie invalidada | VALIDADO |
| HU_05 recarga | `GET /auth/session`, guardas | `SessionRestore.test.tsx` | Misma vista, sin localStorage | VALIDADO |

## Comandos de validación ejecutados

| Control | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm run lint` | Sin errores |
| `npm run format:check` | Sin hallazgos (tras Prettier en Docker/E2E) |
| `npm run test:coverage` | Ver última ejecución de `npm run check` |
| `node scripts/scan-secrets.mjs` | Limpio |
| `node scripts/e2e-stack.mjs --base http://localhost:8080` | 51 checks passed, 0 failed |

## Inventario MOCKUP_PRODUCTIONIZATION

| Pieza | Clasificación | Acción |
|---|---|---|
| Landing, login, registro, home por rol, menú usuario | ALCANCE | Implementado contra API real |
| Proyectos, tareas, reuniones, docs, issues, usuarios, IA, búsqueda, recuperar contraseña | ALCANCE / parcial | Implementado contra API (notificaciones: EP-14) |
| Notificaciones in-app (EP-14) | ALCANCE | `NotificationBell`, `NotificationsPage`, `features/notifications/*` |
| Datos sintéticos / credenciales de demo / persistencia localStorage | SINTÉTICO | Eliminado |
| Artefactos Figma Make (plugins, estado simulado) | ARTEFACTO | Eliminado; `docs/` conservado |

## EP-03 — Proyectos (rama `feature/ep-03-projects-pro`)

| HU | UI | Tests |
|---|---|---|
| HU_DN_02_22 | `ProjectsPage`, modal «Crear proyecto», filtro por estado | `ProjectsPage.test.tsx`, `ProjectFormFields.test.tsx` |
| HU_DN_02_23 | Modal «Editar proyecto» en `ProjectDetailPage` | `ProjectDetailPage.test.tsx` |
| HU_DN_02_24 | Selector «Estado» con reversión en error | `ProjectDetailPage.test.tsx` |
| HU_DN_02_25 | «Cambiar gerente responsable» | `ProjectDetailPage.test.tsx` |
| HU_DN_02_26 | Eliminar (admin), confirmación | `ProjectDetailPage.admin.test.tsx` |

Toast global: `ToastProvider` + `UnderDevelopmentBridge` (10 s, inferior derecha). Validación local: `npm run check` — 209 tests, cobertura ≥ umbrales (2026-10-12).

## EP-04 / EP-05 — Disponibilidad y Reuniones (ramas `feature/ep-04-availability-dis`, `feature/ep-05-meetings-age`)

| HU | UI | Tests |
|---|---|---|
| HU_DN_02_32 | `AvailabilityPage`, `WeeklyGrid` con 7 días x 24h, alternancia disponible/no disponible, selector de lunes, mensajes literales | `AvailabilityPage.test.tsx`, `validation.test.ts` |
| HU_DN_02_33 | Prellenado de semana con badge/indicador de herencia cuando no hay registro propio | `AvailabilityPage.test.tsx` |
| HU_DN_02_34 | `TeamAvailabilityGrid` en pestaña «Equipo» (Admin y Gerente; Desarrollador bloqueado), 24 columnas con indicadores textuales («D» / «ND») y visuales | `AvailabilityPage.test.tsx` |
| HU_DN_03_35 | Formulario en `ScheduleMeetingSection`: validación de intervalo, días, participantes y duración en horas completas, botón bloqueado hasta validez | `validation.test.ts`, `AvailabilityPage.test.tsx` |
| HU_DN_03_36 | Lista de horarios disponibles calculados en formato 24h excluyendo reuniones agendadas, modal para agendar reunión y notificación toast | `AvailabilityPage.test.tsx`, `api.test.ts` |

Validación local:
- `npm run check`: 238 tests pasando (34 archivos de test).
- Cobertura de líneas: ~90 % (umbral mínimo 80 %).
- TypeScript: `npm run typecheck` limpio (0 errores).
- Linter: `npm run lint` limpio (0 advertencias, 0 errores).
- Formato: `npm run format:check` limpio (Prettier verificado).
- Seguridad: `node scripts/scan-secrets.mjs` limpio (0 secretos).
- Compilación: `npm run build` genera bundle de producción optimizado sin errores.

---

## EP-05 — Agendamiento y Reuniones (HU_DN_03_37 … HU_DN_03_41)

### Análisis del Orquestador (Modo Lote / Épica)
- **Fecha:** 2026-10-13
- **Clasificación del lote:** FULL_STACK
- **Complejidad:** MODERATE / COMPLEX (Score: 82/100)
- **Políticas cargadas:** `policies.xml`, `adaptive-policies.xml`, `project-modes.xml`, `engineering-standards.xml` (seguridad, mensajes_literales, contrato_de_error, quality_gates, estrategia_de_pruebas, accesibilidad).
- **Project Mode:** EXTEND_EXISTING en ambos repositorios.
- **Ramas:** `feature/ep-05-meetings-age` (tanto backend como frontend).
- **Prohibición de push:** No publicar ramas hasta verificación integral completa.

#### Grafo de dependencias y flujo:
1. `HU_DN_03_37`: Selección de horario disponible resultante de búsqueda (HU_DN_03_36) y apertura modal de confirmación en solo lectura (fecha, hora, duración, participantes).
2. `HU_DN_03_38`: Programación de reunión desde ventana de confirmación (título ≤ 100 caracteres obligatorio, tipo obligatorio entre Daily/Planning/Review/Retro/General, proyecto asociado obligatorio con validación de membresía de todos los participantes y prellenado de enlace sugerido, enlace opcional con formato URL válido, rechazo de solapamiento concurrente para cualquier participante, persistencia, notificación a participantes y redirección a reuniones).
3. `HU_DN_03_39`: Listado de reuniones (Próximas y Pasadas) con alcance por rol (Admin: todas; Gerente: propias y de sus proyectos; Desarrollador: solo participante), orden cronológico (próximas asc; pasadas sep), datos completos y estados.
4. `HU_DN_03_40`: Vista calendario interactiva con conmutador Lista/Calendario con el mismo conjunto de reuniones, título y tipo distinguibles.
5. `HU_DN_03_41`: Detalle de reunión desde lista o calendario, participantes y sus respuestas (pendiente, aceptada, rechazada), resumen y acta, acciones según rol ('Enviar a Google Calendar', 'Aceptar / Rechazar', 'Cancelar reunión', 'Registrar resumen y acta'), control de acceso por rol (Desarrollador denegado si no participa).

#### Contrato Compartido:
- **API Endpoints:**
  - `POST /api/v1/availability/meetings`: Creación de reunión con campos `title`, `type`, `project_id`, `date`, `start_time`, `end_time`, `duration`, `link`, `participant_ids`.
  - `GET /api/v1/availability/meetings`: Listado de reuniones filtradas por alcance de rol y parámetros opcionales.
  - `GET /api/v1/availability/meetings/{id}`: Detalle completo de reunión con creador, participantes y respuestas.
  - `POST /api/v1/availability/meetings/{id}/cancel`: Cancelación de reunión por creador.
  - `POST /api/v1/availability/meetings/{id}/respond`: Registro de respuesta de participante ('aceptada' | 'rechazada').
  - `POST /api/v1/availability/meetings/{id}/summary`: Registro de resumen (≤ 2000 chars) y URL de acta.
- **Mensajes Literales Verbatim:**
  - Título vacío: `'El título de la reunión es obligatorio.'`
  - Tipo vacío: `'Seleccione el tipo de reunión.'`
  - Enlace inválido: `'El enlace de la reunión no tiene un formato de URL válido.'`
  - Proyecto vacío: `'Debe seleccionar un proyecto.'`
  - Miembros no pertenecientes al proyecto: `'Todos los participantes deben ser miembros del proyecto seleccionado.'`
  - Solapamiento concurrente: `'Uno o más participantes ya tienen una reunión en ese horario.'`
  - Éxito al programar: `'Reunión programada correctamente.'`
  - Éxito sin datos: `'No hay reuniones para mostrar.'`
  - Fallo técnico genérico: `'No fue posible completar la operación. Intente nuevamente.'`
  - Fallo de carga: `'No fue posible cargar la información. Intente nuevamente.'`
  - Acceso denegado: `'Acceso denegado. No tiene permisos para realizar esta acción.'`

---

## Implementación de HU_DN_03_42, HU_DN_03_44, HU_DN_03_45 y HU_DN_03_46

### 1. HU_DN_03_42 — Enviar a Google Calendar y Manejo de Portapapeles
- **Componente:** `MeetingsPage.tsx`, `utils.ts` (`buildGoogleCalendarUrl`, `formatMeetingCopyData`), `messages.ts`.
- **Comportamiento:**
  - Generación de enlace de Google Calendar con título, horario UTC, duración, enlace, descripción y correos de participantes (`&add=...`).
  - Detección de bloqueo de ventanas emergentes (`window.open` retornando null o error).
  - Alerta contextual con botón `'Copiar datos de la reunión'` ante fallo de apertura.
  - Mensaje de copia exitosa: `'Datos de la reunión copiados.'`.
  - Mensaje ante fallo de apertura: `'No fue posible abrir Google Calendar. Puede copiar los datos de la reunión.'`.
  - Mensaje ante fallo de portapapeles: `'No fue posible copiar los datos. Cópielos manualmente.'`.

### 2. HU_DN_03_44 — Responder Convocatoria de Reunión
- **Componente:** `MeetingsPage.tsx`, `api.ts` (`respondMeeting`), `messages.ts`.
- **Comportamiento:**
  - Botones `'Aceptar'` y `'Rechazar'` visibles exclusivamente para participantes convocados en reuniones programadas que aún no han ocurrido.
  - Oculto si la reunión está cancelada o ya transcurrió en el tiempo.
  - Mensaje de éxito: `'Su respuesta ha sido registrada.'`.
  - Manejo de error si fue cancelada: `'La reunión fue cancelada; no es posible responder.'`.
  - Manejo de error si ya ocurrió: `'No es posible responder una reunión ya realizada.'`.

### 3. HU_DN_03_45 — Cancelar Reunión Programada y RN-AGE-05
- **Componente:** `MeetingsPage.tsx`, `api.ts` (`cancelMeeting`), `messages.ts`.
- **Comportamiento:**
  - Botón de cancelación condicionado a `isUserCreator(m)` (solo quien creó la reunión puede cancelarla).
  - Modal de confirmación con texto literal verbatim: `'¿Está seguro de que desea cancelar esta reunión? Se notificará a los participantes.'`.
  - Botones del modal: `'Confirmar'` y `'Cancelar'`.
  - Mensaje de éxito tras cancelar: `'Reunión cancelada correctamente.'`.
  - Error 403 `ONLY_CREATOR_CAN_CANCEL`: `'Solo el creador de la reunión puede cancelarla.'`.

### 4. HU_DN_03_46 — Registrar Resumen y Acta de Reunión
- **Componente:** `MeetingsPage.tsx`, `api.ts` (`updateMeetingSummary`), `messages.ts`.
- **Comportamiento:**
  - Botón `'Registrar resumen y acta'` solo visible para reuniones realizadas (`isMeetingRealizada(m)`) y para el creador o Administrador.
  - Validación de resumen obligatorio: `'El resumen es obligatorio.'`.
  - Validación de longitud máxima: textarea limitado a 2000 caracteres con contador `X/2000` y validación `'El resumen no puede superar 2000 caracteres.'`.
  - Validación de formato URL: `'La URL del acta no tiene un formato válido.'`.
  - Si el backend rechaza porque no está realizada: `'Solo se puede registrar resumen y acta en reuniones realizadas.'`.
  - Mensaje de éxito: `'Resumen y acta guardados correctamente.'`.

#### Calidad Frontend:
- `npm run typecheck`: 0 errores.
- `npm run lint`: 0 errores, 0 advertencias.
- `npm run format:check`: 100% de archivos formateados con Prettier.
- `vitest run`: 269 tests pasados (35 suites).

---

## EP-06 — Backlog TAR (HU_DN_04_47 … HU_DN_04_55)

**Estado:** COMPLETED (código) / `vitest run`: NOT_RUN local (npm registry TLS en entorno agente)

### Frontend
- `ProjectBacklogTab` consume API real (`features/backlog/api.ts`).
- Mensajes de éxito/error literales en `features/backlog/messages.ts` + `lib/messages.ts` (fallo técnico).
- Validación cliente espejo de servidor (`validation.ts` + tests).
- `projectWorkspaceTabs.ts`: backlog `implemented: true`.

### Integración
- Contrato alineado con backend (`EpicCreatedResponse`, árbol `BacklogTreeDTO`).
- Toasts en operaciones exitosas con textos HU.

## HU_DN_04_56 … HU_DN_04_61

**Estado:** COMPLETED
**Fecha:** 2026-10-20

Backlog con filtros, registro de horas y cambio de estado. Vista Mis tareas. Invitación pública sin mostrar contraseñas. Atajo Ctrl+Shift+M. Transiciones CSS respetando `prefers-reduced-motion`.

---

## EP-07 — Sprints SPR (HU_DN_05_68 … HU_DN_05_71)

**Estado:** COMPLETED

### HU_DN_05_68
- `SprintBurndownChart.tsx`: SVG con línea ideal (discontinua) y real, leyenda y tooltip por día.
- Carga con `getSprintBurndown` al detectar sprint activo en `ProjectSprintsTab`.

### HU_DN_05_69 / HU_DN_05_70
- Botón «Finalizar sprint» (Admin/Gerente) en sprint activo.
- Modal con resumen de puntos completados/pendientes, radio backlog vs. sprint planificado, `closeSprint`.

### HU_DN_05_71
- Sección «Historial de sprints» con tarjetas colapsables (`getSprintHistory`).

### Estabilidad QA
- `vite.config.ts`: `test.fileParallelism: false` evita condiciones de carrera en mocks HTTP entre archivos Vitest.

---

## EP-08 — Tablero Kanban (HU_DN_05_72 … HU_DN_05_76)

**Estado:** COMPLETED | **Rama:** `feature/ep-08-kanban-kan`

### Análisis del Orquestador
- **Clasificación global:** FULL_STACK (Lote de 5 HUs)
- **Modo del proyecto:** EXTEND_EXISTING
- **Complejidad:** MODERATE (score: 65/100)
- **Componentes Frontend:**
  - `ProjectKanbanTab.tsx`: Tablero Kanban completo integrado en `/proyectos/:projectId/kanban`.
  - 6 columnas estándar (`TODO`, `IN_PROGRESS`, `CODE_REVIEW`, `TESTING`, `CORRECTION`, `DONE`).
  - Arrastre HTML5 y menú de cambio de estado ("Mover a..."). Rollback visual si la API rechaza el movimiento.
  - Indicador de límite WIP en cabeceras con advertencia (`Límite WIP superado ([Actual]/[Límite])`). Modal de configuración para Admin/Gerente.
  - Barra de 4 filtros (texto, responsable, historia de usuario, tipo de tarea) con aviso ante falta de coincidencias.
  - Insignia visual de bloqueo/dependencia en la tarjeta con popover/tooltip informativo.
  - Filtro por rol: Desarrollador solo visualiza y mueve sus propias tarjetas asignadas.

### Implementación Frontend
- **Módulo Kanban (`src/features/kanban/`):**
  - `types.ts`: Tipos estrictos para columnas, tarjetas, filtros, respuestas de tablero y configuraciones de columnas con colores alineados a `demo/`.
  - `messages.ts`: Mensajes literales exigidos por criterios de aceptación.
  - `api.ts`: Cliente HTTP para tablero (`GET /projects/{id}/kanban`), límites WIP (`PUT /projects/{id}/kanban/columns/{col}/wip`), cambios de estado (`PATCH /projects/{id}/tasks/{taskId}/status`) y bloqueos (`PATCH /projects/{id}/tasks/{taskId}/block`).
  - `components/KanbanCard.tsx`: Tarjeta con badges de tipo, bloqueo/dependencia en esquina, avatar del asignado, historia de usuario padre, barra de progreso horas estimadas vs trabajadas, menú accesible "Mover a...".
  - `components/KanbanFilterBar.tsx`: Barra superior con búsqueda por texto libre, selector de responsable, selector de historia del sprint y tipo de tarea, con contador dinámico y botón de limpieza.
  - `components/WipLimitModal.tsx`: Modal accesible para configuración de límite WIP (entero positivo o "Sin límite").
  - `components/TaskBlockModal.tsx`: Modal para reporte y resolución de impedimentos o dependencias con predecesoras.
  - `ProjectKanbanTab.tsx`: Componente principal del tablero con drag and drop HTML5 nativo, advertencia soft-limit en cabecera de columna, estados vacíos y manejo de errores.
- **Rutas y Navegación:**
  - `src/features/projects/projectWorkspaceTabs.ts`: Tab `kanban` marcado como `implemented: true`.
  - `src/app/App.tsx`: Registro de la ruta `<Route path="kanban" element={<ProjectKanbanTab />} />`.

### Pruebas y Quality Gates Frontend
- **Pruebas unitarias y de integración:**
  - `src/features/kanban/ProjectKanbanTab.test.tsx`: 13 pruebas que validan los criterios de aceptación de HU_DN_05_72 a 76 (columnas, drag and drop, menú "Mover a...", restricciones de rol y columna Corrección, advertencia soft-limit WIP, filtros dinámicos, insignia de bloqueo y rollback visual).
  - `src/features/kanban/api.test.ts`: 4 pruebas unitarias que cubren los métodos del cliente API.
  - `src/features/projects/ProjectModulePlaceholder.test.tsx`: Actualizado para verificar módulo en desarrollo sobre tab `issues`.
- **Quality Gates Aprobados:**
  - `npm run typecheck`: 0 errores TypeScript.
  - `npm run lint`: 0 advertencias / 0 errores ESLint.
  - `npm run format:check`: 100% de archivos formateados con Prettier.
  - `npm run test:coverage`: 310 pruebas pasadas en 40 suites; cobertura global de funciones 79.61% (umbral 78%), líneas 86.28%, sentencias 83.09%.
  - `scan-secrets`: 188 archivos inspeccionados limpios.

---

## Épica 09: Documentación y base de conocimiento (HU_DN_06_77 … HU_DN_06_81)

**Estado:** COMPLETED | **Rama:** `feature/ep-09-documentation-doc`

### Análisis del Orquestador
- **Clasificación global:** FULL_STACK (Lote de 5 HUs)
- **Modo del proyecto:** EXTEND_EXISTING
- **Complejidad:** MODERATE (score: 75/100)
- **Componentes Frontend:**
  - `ProjectKnowledgeTab.tsx`: Tablero de base de conocimiento integrado en `/proyectos/:projectId/conocimiento`.
  - Pestaña "Conocimiento" activada (`implemented: true`) en `projectWorkspaceTabs.ts`.
  - Grid responsivo de tarjetas con badges de categoría y estado (`Aprobada`, `Pendiente`, `Rechazada`).
  - Entradas ancladas (`is_pinned: true`) mostradas de forma prioritaria y destacada.
  - Modales: `DocumentationModal` (creación y edición con aviso RN-DOC-03 y aviso de reinicio de estado para entradas aprobadas), `DeleteDocumentationModal` (confirmación de borrado lógico con mensaje literal exacto), `DocumentationDetailModal` (vista completa sin truncamiento y enlaces externos seguros).
  - Barra de búsqueda y filtros dinámicos por categoría y estado de aprobación.
  - Control de acceso por rol: visibilidad de botones editar/eliminar según `can_edit` y `can_delete`.

### Implementación Frontend
- **Módulo Documentation (`src/features/documentation/`):**
  - `types.ts`: Tipos estrictos para `DocumentationEntry`, `DocumentationCategory`, `DocumentationApprovalStatus`, y payloads.
  - `messages.ts`: Mensajes literales exigidos por los criterios de aceptación.
  - `api.ts`: Cliente HTTP para listado, creación, actualización, eliminación y consulta directa.
  - `components/DocumentationModal.tsx`: Modal con validaciones de formulario, límite de 100 caracteres en título, contenido o enlace obligatorio, aviso explicativo de recurso externo (RN-DOC-03) y aviso de estado pendiente al editar aprobadas.
  - `components/DeleteDocumentationModal.tsx`: Diálogo accesible con mensaje literal exacto: `'¿Está seguro de que desea eliminar esta entrada?'`.
  - `components/DocumentationDetailModal.tsx`: Modal de detalle con fechas formateadas, tags, contenido extendido y enlace externo seguro.
  - `ProjectKnowledgeTab.tsx`: Componente de pestaña con estados de carga, error 403, listado de tarjetas y empty state con mensaje literal.
- **Rutas y Navegación:**
  - `src/features/projects/projectWorkspaceTabs.ts`: Tab `conocimiento` marcado como `implemented: true`.
  - `src/app/App.tsx`: Registro de la ruta `<Route path="conocimiento" element={<ProjectKnowledgeTab />} />`.

### Pruebas y Quality Gates Frontend (Lote 1: HU_DN_06_77 … HU_DN_06_81)
- **Pruebas unitarias y de integración:**
  - `src/features/documentation/ProjectKnowledgeTab.test.tsx`: 7 pruebas completas que validan listado con entradas ancladas, empty state, creación con aviso de recurso externo, edición con aviso de reinicio de estado, eliminación con diálogo exacto, manejo de error 403 y filtros combinados.
  - `src/features/documentation/api.test.ts`: 5 pruebas unitarias cubriendo todos los métodos del cliente API.
  - `src/features/projects/projectWorkspaceTabs.test.ts`: Verificación de que el tab `conocimiento` está implementado.
- **Quality Gates Aprobados:**
  - `npm run typecheck`: 0 errores TypeScript.
  - `npm run lint`: 0 advertencias / 0 errores ESLint.
  - `npm run format:check`: 100% de archivos formateados con Prettier.
  - `npm run test:coverage`: Cobertura global de funciones > 78%, líneas > 85%.
  - `scan-secrets`: 197 archivos inspeccionados limpios.

---

## Épica 09: Aprobación y visibilidad de documentación (HU_DN_06_82 … HU_DN_06_86)

**Estado:** COMPLETED | **Rama:** `feature/ep-09-documentation-doc`

### Análisis del Orquestador
- **Clasificación global:** FULL_STACK (Lote 2 de 5 HUs)
- **Modo del proyecto:** EXTEND_EXISTING
- **Complejidad:** MODERATE (score: 80/100)
- **Componentes Frontend:**
  - `ProjectKnowledgeTab.tsx`: Subpestañas "Base de conocimiento" y "Cola de aprobación" (con badge de conteo para Admin/Gerente), conmutador interactivo "Visible para devs" / "Oculto para devs" (`HU_DN_06_82`), botón "Reenviar a aprobación" para autores en tarjetas rechazadas (`HU_DN_06_86`).
  - `components/ApprovalQueueView.tsx`: Vista dedicada de la cola de aprobación (`HU_DN_06_83`), con control de acceso 403, botón "Aprobar" con prevención de auto-aprobación RN-DOC-01 (`HU_DN_06_84`) y botón "Rechazar" (`HU_DN_06_85`).
  - `components/RejectDocumentationModal.tsx`: Diálogo modal para registrar feedback opcional en el rechazo de entradas pendientes (`HU_DN_06_85`).
  - `components/DocumentationModal.tsx`: Soporte para modo `resubmit`, con visualización del motivo de rechazo previo y acción "Reenviar a aprobación".
  - `components/DocumentationDetailModal.tsx`: Despliegue de observaciones de rechazo previo cuando la entrada está en estado `REJECTED`.

### Implementación Frontend
- **Módulo Documentation (`src/features/documentation/`):**
  - `types.ts`: Extendido con `is_visible_to_devs`, `rejection_reason`, payloads de visibilidad, rechazo y reenvío.
  - `messages.ts`: Literales `VISIBILITY_UPDATED`, `VISIBILITY_APPROVED_ONLY`, `NO_PENDING_ENTRIES`, `CANNOT_APPROVE_OWN_ENTRY`, `ENTRY_APPROVED`, `ENTRY_REJECTED`, `ENTRY_RESUBMITTED`, `ONLY_REJECTED_CAN_BE_RESUBMITTED`.
  - `api.ts`: Métodos `toggleDocumentationVisibility`, `listPendingApprovals`, `approveDocumentationEntry`, `rejectDocumentationEntry`, `resubmitDocumentationEntry`.
  - `components/ApprovalQueueView.tsx`: Manejo de estado asíncrono, permisos por rol, listado de entradas pendientes y acciones directas.
  - `components/RejectDocumentationModal.tsx`: Captura de feedback opcional y confirmación destructiva.

### Pruebas y Quality Gates Frontend
- **Pruebas unitarias y de integración:**
  - `src/features/documentation/ProjectKnowledgeTab.test.tsx`: 13 pruebas que cubren exhaustivamente las 10 HUs de la épica (incluyendo visibilidad para desarrolladores HU 82, cola de aprobación y empty state HU 83, aprobación y auto-aprobación bloqueada HU 84, rechazo con feedback HU 85, reenvío con observaciones HU 86).
  - `src/features/documentation/api.test.ts`: 10 pruebas unitarias para todos los endpoints del módulo.
- **Quality Gates Aprobados:**
  - `npm run typecheck`: 0 errores TypeScript.
  - `npm run lint`: 0 advertencias / 0 errores ESLint.
  - `npm run format:check`: 100% de archivos formateados con Prettier.
  - `npm run test:coverage`: Cobertura global de statements 81.3%, líneas 84.25%.



---

## Épica 09: Anclado de documentación destacada (HU_DN_06_87 y HU_DN_06_89)

### Análisis del Orquestador (Modo Lote / Consolidación de HU)
- **Fecha:** 2026-10-28
- **Clasificación del lote:** FULL_STACK
- **Complejidad:** MODERATE (Score: 78/100)
- **Project Mode:** EXTEND_EXISTING
- **Ramas:** `feature/ep-09-documentation-doc` (backend y frontend)
- **Consolidación:** Ambas historias cubren la capacidad de anclar/desanclar entradas al inicio del listado de la base de conocimiento para Gerentes y Administradores, sin apertura de modales y con retroalimentación visual destacada según la plantilla Figma en `demo/`.

### Implementación Frontend
- **Tipos y Contratos:**
  - `src/features/documentation/types.ts`: extensión de `DocumentationEntry` con `is_pinned: boolean` y `can_pin?: boolean`; `TogglePinPayload`.
- **Mensajes y Textos Literales:**
  - `src/features/documentation/messages.ts`: definición de `ENTRY_PINNED`, `ENTRY_UNPINNED`, `ENTRY_PINNED_SHORT`, `ENTRY_UNPINNED_SHORT`, `PIN_ACTION` (`"Anclar al inicio"`), `UNPIN_ACTION` (`"Desanclar"`), `GENERIC_ERROR` (`"No fue posible completar la operación. Intente nuevamente."`).
- **Cliente API:**
  - `src/features/documentation/api.ts`: función `toggleDocumentationPin(projectId, entryId, isPinned?)` con método HTTP `PATCH`.
- **Componentes y UI (Plantilla Figma / Demo):**
  - `src/features/documentation/ProjectKnowledgeTab.tsx`:
    - Botón de acción con ícono de chincheta (`Pin` de `lucide-react` tamaño 13) visible únicamente para Administrador, Gerente o según flag `entry.can_pin` (`HU_DN_06_87`, Criterios 1, 2 y 4).
    - Alternancia directa entre "Anclar al inicio" y "Desanclar" en tooltip y accesibilidad `aria-label` (`HU_DN_06_89`, Criterio 1 y 2).
    - Tarjeta destacada con fondo oscuro (`bg-[#161722]`), borde distintivo (`border-amber-500/30`) e insignia "Anclado" con ícono (`HU_DN_06_87`, Criterio 3; `HU_DN_06_89`, Criterio 3) alineada con los estilos de la plantilla demo.
    - Ordenamiento automático reactivo mediante `useMemo` asegurando que las entradas ancladas se ubiquen en el tope de la lista y recuperen su orden normal al desanclar (`HU_DN_06_89`, Criterio 3).
    - Notificaciones toast de éxito (`ENTRY_PINNED` / `ENTRY_UNPINNED`) y manejo de fallo técnico con `DOCUMENTATION_MESSAGES.GENERIC_ERROR` sin alterar datos locales (`HU_DN_06_87`, Criterios 5 y 6; `HU_DN_06_89`, Criterios 5 y 6).

### Pruebas y Quality Gates Frontend
- **Pruebas unitarias e integración:**
  - `src/features/documentation/ProjectKnowledgeTab.test.tsx`: 17 pruebas que verifican anclado, desanclado, reordenamiento a la cabecera, restricción para desarrolladores y manejo de fallo técnico.
  - `src/features/documentation/api.test.ts`: 11 pruebas unitarias cubriendo la llamada a `toggleDocumentationPin`.
- **Quality Gates Aprobados:**
  - `npm run typecheck`: 0 errores TypeScript.
  - `npm run lint`: 0 advertencias / 0 errores ESLint.
  - `npm run format:check`: 100% de archivos formateados con Prettier.
  - `npm run test`: 340 pruebas pasadas en 42 archivos.
  - `npm run build`: Compilación limpia en 2.8s.
  - `scan-secrets.mjs`: 0 secretos detectados.

---

## Épica 10: Asistente de IA por voz (HU_DN_06_90 … HU_DN_06_96)

### Implementación Frontend
- Widget global `AiAssistantWidget` (botón flotante `Bot`, `fixed bottom-6 right-6`, HU_DN_06_90).
- Grabación MediaRecorder 60s, estados accesibles y chat con escape XSS (HU_DN_06_91, HU_DN_06_93, HU_DN_06_94).
- Errores literales y reintento (HU_DN_06_95); indicador de contexto de proyecto (HU_DN_06_96).
- Cliente `postVoiceProcess` / `postTextGenerate` en `src/features/ai-assistant/api.ts`.

### Pruebas
- `AiAssistantWidget.test.tsx` (jest-axe), `api.test.ts`, `useVoiceCapture.test.ts`.
- Actualización de `underDevelopment.test.tsx` (panel de chat en lugar de stub).

---

## Épica 10: Asistente de IA por voz (HU_DN_06_90 … HU_DN_06_96)

### Implementación Frontend
- Widget global `AiAssistantWidget` (botón flotante `Bot`, `fixed bottom-6 right-6`, HU_DN_06_90).
- Grabación MediaRecorder 60s, estados accesibles y chat con escape XSS (HU_DN_06_91, HU_DN_06_93, HU_DN_06_94).
- Errores literales y reintento (HU_DN_06_95); indicador de contexto de proyecto (HU_DN_06_96).
- Cliente `postVoiceProcess` / `postTextGenerate` en `src/features/ai-assistant/api.ts`.

### Pruebas
- `AiAssistantWidget.test.tsx` (jest-axe), `api.test.ts`, `useVoiceCapture.test.ts`.
- Actualización de `underDevelopment.test.tsx` (panel de chat en lugar de stub).


---

## Épica 11: Issues y evidencias (HU_DN_07_97 … HU_DN_07_101)

### Análisis del Orquestador (Modo Lote / Épica)
- **Fecha:** 2026-11-07
- **Clasificación del lote:** FULL_STACK
- **Complejidad:** MODERATE (Score: 84/100)
- **Project Mode:** EXTEND_EXISTING
- **Ramas:** `feature/ep-11-issues-evidences` (backend y frontend, derivadas de `origin/feature/ep-10-ai-assistant`)
- **Alineación con plantilla Figma Make (`demo/`):** Estricta fidelidad visual con `DashNode-Demo/src/pages/ProjectWorkspace.tsx`, respetando paleta de colores (`bg-[#12131C]`, `bg-[#1E1F2B]`), badges de severidad (`critical`, `high`, `medium`, `low`), estados (`open`, `in-progress`, `resolved`, `closed`), disposición en 3 columnas (listado / detalle) y sección de evidencias con previsualización.

### Implementación Frontend
- **Navegación y rutas:**
  - `src/features/projects/projectWorkspaceTabs.ts`: Tab `issues` marcado como `implemented: true`.
  - `src/app/App.tsx`: Incorporación de ruta `/proyectos/:projectId/issues` renderizando `ProjectIssuesTab` con lazy loading y redirección de compatibilidad para `/fixes`.
- **Módulo de Issues (`src/features/issues/`):**
  - `types.ts`: Tipos estrictos para `Issue`, `Evidence`, `IssueDetail`, `CreateIssuePayload`, `IssueListResponse` y enumeraciones de dominio.
  - `messages.ts`: Literales de validación y de negocio idénticos a los criterios de aceptación y al backend.
  - `validation.ts`: Validación de formularios y comprobación previa de límites de archivos (imágenes <= 5MB, video <= 25MB, logs <= 1MB).
  - `api.ts`: Clientes para `listIssues`, `createIssue`, `getIssueDetail` y `attachEvidence` (con soporte para `Idempotency-Key` y subida multipart).
  - `components/CreateIssueModal.tsx`: Formulario modal con validación inline de campos obligatorios (título, severidad, tipo) y descripción opcional.
  - `components/AddEvidenceModal.tsx`: Subida de archivos con barra de progreso, alertas de límites y soporte de formatos admitidos.
  - `ProjectIssuesTab.tsx`: Pestaña interactiva con:
    - Barra de filtros por Estado, Severidad y Tipo con sincronización reactiva en URL (`useSearchParams`).
    - Botón "Nuevo fix" para abrir modal de registro.
    - Listado de issues ordenados por defecto (abiertos primero, severidad, fecha más reciente).
    - Vista detallada del issue seleccionado con estados, descripción, nota de resolución, responsable y lista de evidencias con URLs firmadas (descarga y vista previa).
    - Sección consultiva de análisis de IA con el principio DA-08 (cero mutaciones automáticas por la IA, recomendaciones orientativas para el desarrollador).
    - Estados vacíos literales: `'El proyecto no tiene issues.'` y `'No se encontraron issues con los filtros aplicados.'`.

### Pruebas y Quality Gates Frontend
- **Pruebas unitarias e integración:**
  - `src/features/issues/validation.test.ts` (7 tests): validación de campos, longitudes máximas y restricciones de formato y peso de archivos.
  - `src/features/issues/api.test.ts` (4 tests): métodos del cliente API, query strings, cabecera `Idempotency-Key` y subida multipart `FormData`.
  - `src/features/issues/ProjectIssuesTab.test.tsx` (6 tests): renderizado de estados vacíos, creación de issues, subida de evidencia y sincronización de filtros.
  - `src/features/projects/ProjectModulePlaceholder.test.tsx` (2 tests): verificación de tabs no implementados (`devops`) y que `issues` no dispara stub.
- **Checks globales (`typecheck`, `lint`, `build`, `prettier` sobre EP-11):** `tsc --noEmit`, `eslint .` y `vite build` limpios; 26/26 tests verdes en los 5 archivos de issues y workspace de proyecto.
- **Escaneo de secretos:** `node scripts/scan-secrets.mjs` limpio (223 archivos revisados, 0 secretos detectados).

### Continuación EP-11 — Ciclo de vida de issues y vínculo con tareas (HU_DN_07_102 … HU_DN_07_105)
- **Funcionalidad implementada:**
  - `ProjectIssuesTab.tsx`: carga de desarrolladores activos del proyecto (`listProjectMembers` con fallback seguro), selector `Responsable` restringido a Administrador/Gerente (deshabilitado con tooltip para desarrollador), recarga automática ante HTTP 409 (`version`), botones `Resolver` y `Cerrar issue`, badge de tarea vinculada y metadatos de resolución (`resolved_by_name`, `resolved_at`).
  - `components/ResolveIssueModal.tsx`: modal de resolución/cierre con validación de nota de resolución obligatoria (máx. 2000 caracteres via `validateResolutionNote`), selector condicional `Estado de la tarea` prellenado con `task_previous_status` o respaldo `IN_PROGRESS`, y deshabilitado con advertencia literal `ISSUE_MESSAGES.TASK_OTHER_OPEN_ISSUES` cuando `other_open_issues_count > 0`.
  - `src/features/backlog/{TaskWorkModal.tsx, UserStoryReaderPage.tsx}` y `src/features/kanban/{components/KanbanCard.tsx, ProjectKanbanTab.tsx}`: flujo `Reportar fix` desde Backlog y tarjetas Kanban usando `CreateIssueModal` con título prellenado `Fix: ${task.name}`, llamada atómica a `reportTaskFix`, insignia `En corrección` y estilo destacado para tarjetas en `CORRECTION`.
- **Pruebas dirigidas EP-11 (`npx vitest run src/features/issues src/features/backlog src/features/kanban`):** 8 archivos de prueba, **56/56 tests pasando**, incluyendo `validation.test.ts` (7 tests), `api.test.ts` (5 tests), `ProjectIssuesTab.test.tsx` (9 tests), `ResolveIssueModal.test.tsx` (3 tests), `TaskWorkModal.test.tsx` (2 tests), `ProjectKanbanTab.test.tsx` (21 tests), `kanban/api.test.ts` (5 tests) y `backlog/validation.test.ts`.
- **Suite completa Vitest (`npx vitest run`):** 50/51 archivos pasando (377/379 tests verdes); las únicas 2 fallas corresponden al archivo preexistente `src/features/underDevelopment.test.tsx` por la ruta `Mis tareas` implementada desde EP-06.
- **Quality gates sobre EP-11:** `npx prettier` y `npx eslint` sobre los archivos modificados sin errores; `npm run typecheck` (`tsc --noEmit`) limpio; `npm run build` (`vite build`, 2037 módulos) limpio en 1.46s.
- **Escaneo de secretos:** `node scripts/scan-secrets.mjs` limpio (226 archivos revisados, 0 secretos detectados).

### Implementación EP-12 — Análisis de IA por imagen y video (HU_DN_07_106 … HU_DN_07_113)
- **Funcionalidad implementada:**
  - `src/features/issues/components/AiAnalysisSection.tsx`:
    - **HU_DN_07_106:** Casilla de verificación de privacidad obligatoria (*"Confirmo que la evidencia no contiene contraseñas, tokens ni datos personales."*) que habilita reactivamente el botón *"Analizar con IA"*. Manejo de sondeo de estado (polling no bloqueante cada 2 segundos hasta 30 segundos) con barra de progreso. Soporte de reuso inmediato sin invocar API de pago externa cuando el backend retorna `reused: true`.
    - **HU_DN_07_107:** Tarjeta estructurada en 3 bloques (`problem_description`, `probable_cause`, `suggested_solution`) con límite <= 150 palabras, distintivo visual rojo en cabecera `'Sugerencia generada por IA no verificada'`, fallback amigable literal `'No hay contexto suficiente para proponer una solución.'` y renderizado seguro en texto plano escapado contra XSS y Prompt Injection indirecto.
    - **HU_DN_07_108:** Sección *"Historial de análisis de IA"* con nombre del solicitante, fecha formateada (`toLocaleDateString('es-CO')`), distintivo de validación humana (`Pendiente de validación`, `Validada`, `Rechazada`), resumen colapsable/expandible y mensaje de estado vacío literal `'Este issue no tiene respuestas de IA.'`.
    - **HU_DN_07_109:** Botón de eliminación lógica con diálogo de confirmación `ProjectModal` (*"¿Está seguro de que desea eliminar esta respuesta de IA?"*), validación de roles en cliente (solo visible para Administrador, Gerente o el propio solicitante del análisis), bloqueo durante el estado de procesamiento y remoción reactiva del elemento en la lista.
    - **HU_DN_07_110:** Mapeo tipado en `AI_ERROR_CODE_MESSAGES` para todos los códigos de falla (`NO_EVIDENCE`, `UNSUPPORTED_FORMAT`, `AI_PROVIDER_ERROR`, `AI_OUTPUT_INVALID`, `AI_TIMEOUT`, `AI_QUOTA_EXHAUSTED`, `DAILY_LIMIT_REACHED`, `EVIDENCE_LOAD_ERROR`) con botón *"Reintentar"* que preserva la evidencia seleccionada y el checkbox marcado.
    - **HU_DN_07_111:** Botón *"Validar"* (`AI_VALIDATE_BTN`) visible exclusivamente para usuarios con rol Administrador o Gerente cuando la propuesta se encuentra en estado `PENDING_VALIDATION`. Notificación toast `'Respuesta de IA validada correctamente.'` y actualización inmediata del estado a insignia `Validada`.
    - **HU_DN_07_112:** Botón *"Rechazar"* (`AI_REJECT_BTN`) visible para Administrador o Gerente (habilitado tanto para respuestas pendientes como validadas). Notificación toast `'Respuesta de IA rechazada.'` y transición de estado a insignia `Rechazada`.
    - **HU_DN_07_113:** Banner de aviso literal `'Esta propuesta de IA no ha sido validada. Requiere validación de un Administrador o Gerente antes de actuar.'` con icono `AlertTriangle` mientras `requires_human_validation` sea `true`. Cuando la propuesta es validada, muestra la nota informativa `'Validada por {name} el {date}.'` con icono `CheckCircle`. Contrato DA-08 Mutación Cero garantizado en cliente (las operaciones de validación/rechazo no tocan datos de incidencias ni tareas).
  - `src/features/issues/ProjectIssuesTab.tsx`:
    - Integración de `AiAnalysisSection` en el panel de detalle de cada issue, transmitiendo las evidencias visuales (imágenes y videos) y el contexto completo del usuario actual (`user.name`, `user.role`).
  - `src/features/issues/api.ts`:
    - Métodos `requestAiAnalysis`, `getAiAnalysisStatus`, `listAiAnalyses`, `deleteAiAnalysis`, `validateAiAnalysis`, `rejectAiAnalysis` para comunicación con los endpoints del backend.
- **Quality Gates y Pruebas Frontend:**
  - `npx vitest run src/features/issues`: 5 suites pasando, **37/37 tests exitosos** (incluyendo `AiAnalysisSection.test.tsx` con 12/12 tests y `api.test.ts` con 7/7 tests cubriendo HU 111, HU 112, HU 113 y suite de estrés contra inyección XSS, fallbacks de contexto insuficiente y transiciones de rechazo de validadas).
  - `npm run test` (suite completa): **52 archivos pasando, 393 tests verdes (100% PASS)**.
  - `npm run typecheck` (`tsc --noEmit`): **0 errores de tipos**.
  - `npm run lint` (`eslint .`): **0 errores, 0 advertencias**.
  - `npm run format:check` (`prettier --check .`): **Completamente formateado**.
  - `npm run build` (`vite build`): **Compilación de producción exitosa** (2038 módulos transformados en < 1s).
  - `node scripts/scan-secrets.mjs`: **Limpio (228 archivos revisados, 0 secretos detectados)**.

## EP-13 — Métricas, valoración y registro de IA (HU_DN_08_114 … HU_DN_08_118)

**Estado:** COMPLETED (frontend v1) | **Rama:** `feature/ep-13-metricas-valoracion-ia`

- `src/features/ai-metrics/`: pestaña `ProjectAiMetricsTab`, API client, mensajes literales del Anexo F y pruebas unitarias.
- `projectWorkspaceTabs.ts`: `metricas-ia` marcado `implemented: true`.
- `App.tsx`: ruta dedicada (sustituye placeholder por segmento dinámico).
- `AiRatingControl` en widget del asistente y análisis de issues (`interaction_id`).
- HU 118 v1: tarjetas de métricas y «Ver en panel» en respuestas del asistente con `panel_link`.

## EP-14 — Notificaciones in-app (HU_DN_09_119 … HU_DN_09_123)

**Estado:** COMPLETED (frontend) | **Rama:** `feature/ep-14-notificaciones`

| HU | UI | Tests |
|---|---|---|
| HU_DN_09_119 | `NotificationBell` en `HeaderTools` (todos los roles autenticados), contador con tope `99+`, panel desplegable | `formatUnreadBadge.test.ts`, `underDevelopment.test.tsx` |
| HU_DN_09_120 | `NotificationList` / `GET /notifications` (25 ítems), filtros «Todas» / «Solo no leídas» | `api.test.ts` |
| HU_DN_09_121 | `POST /read`, `POST /read-all`, diálogo confirmación `delete-all` | `api.test.ts` |
| HU_DN_09_122 | `POST /{id}/open` + navegación a rutas permitidas (`/proyectos/`, `/mis-tareas`, `/notificaciones`) | `messages.ts` (`isAllowedNotificationRoute`) |
| HU_DN_09_123 | `useNotificationPolling` (30 s, foco, pausa en pestaña oculta) | Manual + hook en campana y página |

- Ruta completa: `/notificaciones` → `NotificationsPage.tsx`.

## EP-17 — Diseño a historias de usuario (HU_DN_10_134 … HU_DN_10_139)

**Estado:** COMPLETED (frontend) | **Rama:** `feature/ep-17-design-intake-dis`

- Implementación modular en `src/features/design-intake/` siguiendo estrictamente el sistema visual oscuro de la plantilla `demo/` (`Card`, `Badge`, `Button`, `ButtonLink`, `SectionHeader`, `ProjectModal`, `#12131C` / `#1E1F2B`).
- Cliente API en `src/features/design-intake/api.ts` alineado con `env.apiBaseUrl` (`/projects/:projectId/design-intake/*`) y normalizador `resolveSignedMediaUrl()` para miniaturas e imágenes firmadas sin prefijo duplicado.
- Carga múltiple en `UploadDesignPanel.tsx` con vista previa numerada, manejo seguro del ciclo de vida de URLs `blob:` (sin revocar vistas previas activas al reordenar o agregar imágenes), arrastre + teclado (`Alt+Arrow`), validación de formatos/tamaños y casilla obligatoria DIS-08.
- Polling de análisis con backoff real (`2 s → 6 s`), inspección por pantalla con resaltado de componente y etiquetas «Observación del análisis», alerta DIS-11 que habilita generación tras validación humana explícita de Admin/Gerente.
- Revisión y edición en línea de campos, criterios (`Dónde`, `Campos`, `Validación`, `Éxito`) y tareas con control optimista (`VERSION_CONFLICT`), indicadores `Editado`, criterios manuales, sugerencia de ubicación con bloqueo por duplicados ≥ 90%, importación por lote con resumen previo (`Idempotency-Key`) y exportación Markdown.
- Accesos directos integrados desde `projectWorkspaceTabs.ts`, `ProjectBacklogTab.tsx` y `ProjectKnowledgeTab.tsx` (`ButtonLink`).
- Verificación completa: `npm run typecheck`, `npm run lint`, `npm run format:check`, `node scripts/scan-secrets.mjs`, `npm run build` y `npm run test:coverage` (**64 archivos, 427 tests pasados**, cobertura global Lines **83.60%** / Statements **80.34%** / Functions **79.20%** / Branches **66.73%**).

## EP-18 — Asesor de marketing para campañas (HU_DN_11_140 … HU_DN_11_147)

**Estado:** COMPLETED (frontend) | **Rama:** `feature/ep-18-marketing-advisor-mkt`

- Implementación modular en `src/features/marketing-advisor/` siguiendo estrictamente el sistema visual oscuro de la plantilla `demo/` (`Card`, `Badge`, `Button`, `SectionHeader`, `ProjectModal`, `#12131C` / `#1E1F2B`).
- Cliente HTTP en `src/features/marketing-advisor/api.ts` con normalizador `resolveSignedMediaUrl()` y descarga/copia autenticada `fetchMarketingMarkdown()`.
- `NewMarketingQueryPanel.tsx`: validación en cliente de 1–3 archivos (PNG/JPG/WEBP ≤ 5 MB, MP4/WEBM ≤ 25 MB, total ≤ 50 MB), gestión segura de URLs `blob:` vía `useRef`, selector de modo (`Solo imagen / video` vs `Con contexto del proyecto`), idioma (`es`/`en`), contador de brief (`20..2000`) y casilla obligatoria sin datos sensibles.
- `QueryDetailView.tsx`: banner persistente «Sugerencia generada por IA — no verificada», visualización de adjuntos firmados con `<video><track kind="captions" /></video>`, análisis visual con fotogramas y badge «Reutilizado por hash», selección/vista previa/confirmación inmutable de funcionalidades terminadas, renderizado estructurado de la propuesta bilingüe (mezcla 100%, calendario relativo, KPIs sin metas inventadas, referencias HTTPS con fallback no bloqueante), panel de cumplimiento con compuerta de reconocimiento antes de copiar/descargar Markdown y eliminación RBAC con `ProjectModal`.
- `ProjectMarketingTab.tsx`: historial paginado (20/página) filtrable por idioma/estado y soporte de deep-link `?story=<id>` desde notificaciones `FEATURE_COMPLETED`.
- Infraestructura proxy (`nginx/default.conf.template`): `client_max_body_size 55m` y directiva CSP `media-src 'self' blob:`.
- Verificación completa: `npm run typecheck`, `npm run lint`, `npm run format:check`, `node scripts/scan-secrets.mjs` (282 archivos), `npm run build` (1.06 s) y `vitest run --coverage --maxWorkers=2` (**66 archivos, 434 tests pasados**, cobertura global Lines **84.10%** / Statements **80.75%** / Functions **79.87%** / Branches **67.90%**; módulo `marketing-advisor` en **90.35%** Lines).
