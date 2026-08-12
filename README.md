# TicketWise AI

Sistema de gestión de tickets de soporte con análisis asistido por IA (Gemini), autenticación JWT con roles, internacionalización inglés/español y monitoreo con Prometheus + Grafana + AlertManager.

## Descripción

TicketWise AI permite a un equipo de soporte recibir, clasificar y responder tickets de clientes. El backend procesa automáticamente cada ticket con Gemini, asignando urgencia, sentimiento y generando un borrador de respuesta estructurado. El frontend ofrece un dashboard bilingüe con buena UX/UI, animaciones y un stack de observabilidad listo para producción.

## Arquitectura

- **Frontend**: Next.js 14 con App Router, TypeScript y Tailwind CSS.
- **Backend**: Flask con SQLAlchemy, Alembic/Flask-Migrate, Flask-JWT-Extended y PostgreSQL.
- **IA**: Integración con la API de Gemini (google-genai) usando Function Calling.
- **Base de datos**: PostgreSQL 15.
- **Observabilidad**: Prometheus recolecta métricas del backend; Grafana las visualiza; AlertManager envía alertas por correo.
- **Autenticación**: JWT con dos roles: `customer` y `agent`.
- **Email**: Reutiliza la misma configuración SMTP de AlertManager para el envío de recuperación de contraseña.
- **I18n**: Sistema bilingüe inglés/español con persistencia en `localStorage`.

## Requisitos previos

- Docker
- Docker Compose
- Una clave de API de Gemini (`GEMINI_API_KEY`)

## Variables de entorno

### `.env` (raíz del proyecto)

Desde la raíz del proyecto:

```bash
cp .env.example .env
```

Edita `.env` con tus valores reales. Ejemplo completo:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketwise
GEMINI_API_KEY=your_gemini_api_key_here
FLASK_APP=app

# JWT
JWT_SECRET_KEY=un_secreto_largo_y_seguro
AGENT_REGISTRATION_SECRET=agent_secret_123

# AlertManager y recuperación de contraseña (SMTP)
# Para Gmail usa una Contraseña de Aplicación (no tu contraseña normal).
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_FROM=tu_correo@gmail.com
SMTP_USERNAME=tu_correo@gmail.com
SMTP_PASSWORD=tu_contraseña_app
SMTP_TLS=true
ALERT_EMAIL_TO=destinatario@ejemplo.com
```

### `frontend/.env.local` (solo si corres el frontend fuera de Docker)

```bash
cd frontend
cp .env.local.example .env.local
```

Contenido por defecto:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Levantar toda la aplicación con Docker

Asegúrate de estar en la raíz del proyecto (`ticketwise-ai/`) y de que `.env` esté creado.

### 1. Construir y ejecutar

```bash
docker-compose up --build -d
```

### 2. Verificar que todo está corriendo

```bash
docker-compose ps
```

Debes ver todos los contenedores en estado `Up`.

### 3. Ver logs en tiempo real

```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 4. URLs disponibles

| Servicio     | URL                          |
|--------------|------------------------------|
| App web      | http://localhost:3000        |
| Login        | http://localhost:3000/login  |
| Register     | http://localhost:3000/register |
| Forgot password | http://localhost:3000/forgot-password |
| Reset password  | http://localhost:3000/reset-password?token=... |
| API          | http://localhost:5000/api    |
| Swagger      | http://localhost:5000/apidocs |
| Prometheus   | http://localhost:9090        |
| Grafana      | http://localhost:3001        |
| Alertmanager | http://localhost:9093        |
| Blackbox     | http://localhost:9115        |

Credenciales de Grafana: **admin** / **admin**.

### 5. Detener todo

```bash
docker-compose down
```

Borrar también datos persistentes:

```bash
docker-compose down -v
```

## Primer despliegue: crear las tablas con migraciones

La imagen del backend intenta correr `flask db upgrade` al iniciar. Si nunca has generado migraciones, debes crearlas una vez.

```bash
# 1. Levantar solo PostgreSQL
docker-compose up -d postgres_db

# 2. Entrar al contenedor del backend
#    El backend tiene un ENTRYPOINT definido, por eso se usa --entrypoint sh.
docker-compose run --rm --entrypoint sh backend
```

Dentro del contenedor (`/app #`):

```bash
flask db init
flask db migrate -m "Initial migration"
flask db upgrade
exit
```

Una vez fuera:

```bash
docker-compose up --build -d
```

### Si cambias los modelos (tablas nuevas o columnas)

```bash
docker-compose run --rm --entrypoint sh backend
flask db migrate -m "Descripcion del cambio"
flask db upgrade
exit
```

Si la migración falla por datos existentes, puedes resetear la base de datos:

```bash
docker-compose down -v
docker-compose up -d
```

## Insertar datos de ejemplo

```bash
docker-compose exec backend python seed.py
```

Esto crea un usuario `demo_customer` con contraseña `password123` y 3 tickets.

## Registro y login

### Roles

| Rol       | Descripción                                                                  |
|-----------|------------------------------------------------------------------------------|
| customer  | Crea tickets y solo ve sus propios tickets. No puede editar ni responder.    |
| agent     | Ve todos los tickets, actualiza estado/respuesta y regenera borradores de IA.|

### Registrar un customer

Desde el formulario de `http://localhost:3000/register` deja el campo **Agent Secret** vacío.

### Registrar un agente

En **Agent Secret** pon el valor de `AGENT_REGISTRATION_SECRET` (por defecto `agent_secret_123`).

### Login

Ve a `http://localhost:3000/login` e ingresa tus credenciales.

### Asignación de tickets entre varios agentes

- No hay asignación automática ni balanceo de carga.
- Todos los agentes ven todos los tickets abiertos.
- El primer agente que abre un ticket y envía una respuesta se asigna automáticamente a ese ticket (`assigned_to` = agente actual).
- El dashboard muestra el ID truncado del agente asignado.

### Probar con curl

Registrar customer:

```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"cliente1","email":"cliente1@test.com","password":"123456"}'
```

Registrar agente:

```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username":"agente1",
    "email":"agente1@test.com",
    "password":"123456",
    "agent_secret":"agent_secret_123"
  }'
```

Login:

```bash
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"cliente1","password":"123456"}'
```

## Categorías de ticket

- El formulario de creación de ticket (`/tickets/new`) sugiere `Technical`, `Billing` y `General`.
- También permite escribir una categoría personalizada si ninguna de las sugeridas aplica.
- Las categorías se guardan tal como las escribe el usuario.
- Las categorías conocidas se traducen en la vista de detalle si el idioma es español:
  - `Technical` → `Técnico`
  - `Billing` → `Facturación`
  - `General` → `General`

## Recuperación de contraseña

El flujo de recuperación de contraseña usa el mismo servidor SMTP configurado para AlertManager.

### Usuario (frontend)

1. Anda a `http://localhost:3000/login` y haz clic en **Forgot password?** (o **¿Olvidaste tu contraseña?** en español).
2. Ingresa tu email y solicita el reset.
3. Si el SMTP está configurado, llegará un enlace a tu correo.
4. Si el SMTP **NO** está configurado, el backend devuelve el `reset_token` en la respuesta para que lo uses directamente en `http://localhost:3000/reset-password?token=<token>`.

### Endpoints

| Método | Ruta                        | Auth | Descripción                              |
|--------|-----------------------------|------|------------------------------------------|
| POST   | /auth/forgot-password       | No   | Genera un token de reset y envía email   |
| POST   | /auth/reset-password        | No   | Valida el token y cambia la contraseña   |

### Ejemplo con curl (sin SMTP configurado)

Solicitar reset:

```bash
curl -X POST http://localhost:5000/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com"}'
```

Respuesta (token expuesto porque no hay SMTP):

```json
{
  "message": "If the email exists, a reset link was generated.",
  "note": "SMTP not configured. Use this token to reset.",
  "reset_token": "..."
}
```

Cambiar contraseña:

```bash
curl -X POST http://localhost:5000/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "token":"...",
    "new_password":"nueva_contraseña"
  }'
```

## Endpoints principales

| Método | Ruta                             | Auth requerida        | Descripción                          |
|--------|----------------------------------|-----------------------|--------------------------------------|
| POST   | /auth/register                   | No                    | Crear usuario                        |
| POST   | /auth/login                      | No                    | Iniciar sesión                       |
| POST   | /auth/forgot-password            | No                    | Solicitar recuperación de contraseña |
| POST   | /auth/reset-password             | No                    | Restablecer contraseña               |
| GET    | /api/tickets                     | Customer o Agent      | Listar tickets (customer: solo los suyos; agent: todos) |
| POST   | /api/tickets                     | Customer              | Crear un ticket                      |
| GET    | /api/tickets/<uuid>              | Customer o Agent      | Ver un ticket                        |
| POST   | /api/tickets/<uuid>/regenerate   | Agent                 | Regenerar borrador de IA             |
| PUT    | /api/tickets/<uuid>              | Agent                 | Actualizar estado y respuesta final  |
| GET    | /api/health/ai                   | No                    | Verificar conexión con la API de IA  |
| GET    | /api/fail                        | No                    | Endpoint de prueba que siempre falla (500) |
| GET    | /metrics                         | No                    | Métricas de Prometheus               |

## Validación de la conexión con la IA

### Estado de la IA

```bash
curl http://localhost:5000/api/health/ai
```

Respuesta cuando todo funciona:

```json
{
  "connected": true,
  "gemini_api_key_set": true,
  "sample": "Resumen del problema: ...",
  "error": null
}
```

Respuesta si la clave es inválida o no hay conectividad:

```json
{
  "connected": false,
  "gemini_api_key_set": true,
  "sample": null,
  "error": "Gemini returned the fallback response. Check API key and connectivity."
}
```

### Regenerar borrador de IA

Un agente puede regenerar el borrador de respuesta de un ticket haciendo:

```bash
TOKEN=<tu_jwt_agente>
TICKET=<uuid_del_ticket>
curl -X POST http://localhost:5000/api/tickets/$TICKET/regenerate \
  -H "Authorization: Bearer $TOKEN"
```

El borrador se guarda en `ai_draft_response` y se puede editar antes de enviar la respuesta final.

## Internacionalización (i18n)

- La aplicación soporta **inglés** y **español**.
- El selector de idioma está en la esquina superior derecha del login y del dashboard.
- La preferencia se guarda en `localStorage` y persiste entre recargas.
- Al abrir por primera vez, intenta detectar el idioma del navegador.
- Diccionario ubicado en `frontend/lib/translations.ts`.

## UI/UX y animaciones

- Fondo oscuro con degradados y efecto mesh.
- Tarjetas de cristal, botones con sombras y transiciones suaves.
- Animaciones CSS personalizadas: `fadeIn`, `slideUp`, `slideInRight`, `popIn`, `float`, `shimmer`.
- Formularios con iconos, focus rings, loading spinners y estados de error animados.
- Dashboard con stats cards, tabla animada y skeleton loader.
- Vista de ticket con sección destacada para el borrador de IA.

## Monitoreo y alertas

- **Prometheus** escrapea métricas del backend cada 15 segundos desde `http://backend:5000/metrics`.
- **Blackbox** prueba `http://backend:5000/api/fail`.
- **Grafana** se provisiona automáticamente con fuente de datos y dashboard.
- **AlertManager** envía correos cuando el endpoint `/api/fail` falla durante más de 30 segundos.

### Probar alertas

1. Abre `http://localhost:5000/api/fail` (devuelve 500).
2. Espera 30-60 segundos.
3. Revisa `http://localhost:9093` (AlertManager) y tu correo.

## Variables de entorno relevantes

| Variable                 | Archivo              | Descripción                                    |
|--------------------------|----------------------|------------------------------------------------|
| GEMINI_API_KEY           | `.env`               | Clave de la API de Gemini                      |
| JWT_SECRET_KEY           | `.env`               | Secreto para firmar tokens JWT                 |
| AGENT_REGISTRATION_SECRET| `.env`               | Secreto para registrar agentes                 |
| DATABASE_URL             | `docker-compose.yml` | URI de conexión a PostgreSQL                   |
| NEXT_PUBLIC_API_URL      | `docker-compose.yml` | URL base del backend para el frontend          |
| SMTP_*                   | `.env`               | Configuración de AlertManager y reset de email |

## Estructura del repositorio

```
ticketwise-ai/
├── backend/              # API Flask + IA
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   │   ├── ai_service.py
│   │   │   └── email_service.py
│   │   └── utils/
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── entrypoint.sh
│   └── seed.py
├── frontend/             # Aplicación Next.js
│   ├── app/
│   │   ├── login/
│   │   ├── register/
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   └── tickets/
│   ├── components/
│   │   ├── AuthShell.tsx
│   │   ├── LanguageToggle.tsx
│   │   └── TicketBadge.tsx
│   ├── lib/
│   │   ├── i18n.tsx
│   │   ├── translations.ts
│   │   └── types.ts
│   ├── package.json
│   └── Dockerfile
├── prometheus/           # Configuración de Prometheus
├── grafana/              # Provisioning de Grafana
├── alertmanager/         # Configuración de AlertManager
├── blackbox/             # Configuración de Blackbox Exporter
├── docker-compose.yml
├── .env.example
├── frontend/.env.local.example
├── seed.py
└── README.md
```

## Desarrollo local (sin Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edita .env con DATABASE_URL apuntando a localhost:5432

flask db init
flask db migrate -m "Initial migration"
flask db upgrade
flask run --host=0.0.0.0
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

## Notas importantes

- El frontend usa `http://localhost:5000` como `NEXT_PUBLIC_API_URL` y las rutas son `/api/...` y `/auth/...`.
- El backend usa `postgres_db` como hostname de PostgreSQL porque corre dentro de la red interna de Docker.
- `GEMINI_API_KEY`, `JWT_SECRET_KEY` y `AGENT_REGISTRATION_SECRET` son obligatorias para el backend.
- La recuperación de contraseña requiere las mismas variables SMTP que AlertManager. Sin ellas el token se expone para testing.
- Si `GEMINI_API_KEY` no es válida, el backend sigue funcionando pero el borrador de IA será un fallback por defecto. Revisa `/api/health/ai`.
- La respuesta de IA incluye resumen, posibles causas, troubleshooting y preguntas adicionales.
- Los agentes no se asignan tickets automáticamente; el primer agente que responde un ticket queda asignado a él.
