# FloriaSmart

Sistema web de gestión y venta para una florería de Ica con recojo en tienda. El cliente arma su pedido desde el catálogo, informa su pago por Yape, Plin o transferencia y recoge su arreglo con un código. El personal administra productos, inventario, pedidos, campañas, banners, cotizaciones y usuarios desde un panel según su rol.

Proyecto final del curso **Desarrollo Web Integrado** 

| | Dirección |
|---|---|
| Aplicación (Vercel) | https://floreria-smart-eight.vercel.app |
| API REST (Railway) | https://floreriaback.up.railway.app/api |

## Contenido

1. [Tecnologías](#tecnologías)
2. [Estructura del repositorio](#estructura-del-repositorio)
3. [Requisitos](#requisitos)
4. [Configuración](#configuración)
5. [Base de datos](#base-de-datos)
6. [Ejecución local](#ejecución-local)
7. [Pruebas](#pruebas)
8. [Credenciales de prueba](#credenciales-de-prueba)
9. [Despliegue](#despliegue)
10. [Equipo](#equipo)

## Tecnologías

| Parte | Tecnología |
|---|---|
| Backend | Java 17, Spring Boot 4.1.1, Spring Data JPA, Hibernate, Spring Security con JWT, Maven |
| Base de datos | PostgreSQL (24 tablas) |
| Frontend | Angular 21 con componentes standalone, signals, formularios reactivos y SCSS |
| Fotos | Cloudinary (subida firmada por el backend) |
| Pruebas | JUnit 5, Mockito, MockMvc y H2 en el backend; Vitest en el frontend |
| Despliegue | Vercel (frontend) y Railway (backend y PostgreSQL) |

Roles: **Administrador**, **Operario** y **Cliente**. La tienda incluye a **Flowers**, el asistente floral que orienta al cliente, guarda cotizaciones en la base y lo deriva a un asesor por WhatsApp.

## Estructura del repositorio

```
FloreriaBack/                       raíz del repositorio
├── FloreriaBack/                   backend Spring Boot
│   ├── src/main/java/...           controller, service, repository, model, dto, mapper, security, config
│   ├── src/main/resources/         application.properties
│   ├── src/test/                   pruebas JUnit, Mockito, MockMvc y de integración
│   └── sql/                        scripts de datos iniciales 01 a 08
├── FloreriaFront/                  frontend Angular
│   └── src/app/                    core, features, shared y layout
└── Colección de pruebas de API/    colección Postman
```

## Requisitos

- Java 17 o superior (el wrapper `mvnw` descarga Maven).
- PostgreSQL 15 o superior y pgAdmin (o `psql`).
- Node.js 20.19+, 22.12+ o 24+ con npm.
- Una cuenta de Cloudinary, solo si se quiere subir fotos desde el panel.

## Configuración

El backend lee su configuración de variables de entorno. En local se guardan en `FloreriaBack/FloreriaBack/.env`, que está en `.gitignore` y **nunca se sube al repositorio**. Crea ese archivo con este contenido y reemplaza los valores:

```env
DB_PASSWORD=tu_contraseña_de_postgres
JWT_SECRET=una_clave_aleatoria_de_al_menos_32_caracteres
ADMIN_EMAIL=correo_del_administrador
ADMIN_PASSWORD=contraseña_del_administrador
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
```

| Variable | Obligatoria | Valor por defecto | Para qué sirve |
|---|---|---|---|
| `DB_URL` | No | `jdbc:postgresql://localhost:5432/floreria_db` | Dirección de la base |
| `DB_USERNAME` | No | `postgres` | Usuario de PostgreSQL |
| `DB_PASSWORD` | Sí | — | Contraseña de PostgreSQL |
| `JWT_SECRET` | Sí | — | Firma de los tokens (mínimo 32 caracteres) |
| `JWT_EXPIRATION_MS` | No | `86400000` (24 h) | Duración del token |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | No | vacío | Si se definen, crea el administrador al arrancar por primera vez |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Para subir fotos | vacío | Firma de subidas a Cloudinary |
| `PEDIDOS_MINUTOS_PAGO` | No | `120` | Minutos para informar el pago |
| `PEDIDOS_DIAS_RECOJO` | No | `1` | Días para recoger un pedido listo |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `MAIL_FROM` | No | — | Envío del código de recuperación de contraseña; sin ellas el código se escribe en el registro del backend |

En VS Code, `.vscode/launch.json` ya carga ese `.env` al ejecutar **Run FloreriaBackApplication**. No escribas contraseñas dentro de `launch.json`, porque ese archivo sí está en el repositorio.

El frontend no necesita variables: la dirección de la API está en `FloreriaFront/src/environments/environment.ts` (local) y `environment.production.ts` (Vercel). Los orígenes permitidos por CORS están en `app.cors.allowed-origins` de `application.properties`.

## Base de datos

1. Crea una base vacía llamada `floreria_db` en PostgreSQL.
2. Arranca el backend una vez (ver [Ejecución local](#ejecución-local)). Hibernate crea las tablas con `ddl-auto=update`.
3. Detén el backend y ejecuta en pgAdmin los scripts de `FloreriaBack/FloreriaBack/sql`, **uno por uno y en orden**:

| Script | Carga |
|---|---|
| `01_usuarios_roles.sql` | Administrador, dos operarios y dos clientes |
| `02_catalogo.sql` | Categorías, colores y ocasiones |
| `03_productos.sql` | 23 productos y packs con su ficha técnica |
| `04_festividades.sql` | Calendario de festividades |
| `05_campanas_banners.sql` | Campañas y banners de la portada |
| `06_pedidos.sql` | Pedidos en distintos estados con su historial |
| `07_inventario.sql` | Compras, ajustes y mermas |
| `08_cotizaciones_favoritos_fechas.sql` | Cotizaciones, favoritos y fechas importantes |

Con `psql` sería, desde esa carpeta:

```bash
psql -U postgres -d floreria_db -f 01_usuarios_roles.sql
```

y lo mismo con los siguientes. Ejecútalos una sola vez sobre una base recién creada.

## Ejecución local

**Backend** (puerto 8080):

```bash
cd FloreriaBack/FloreriaBack
.\mvnw.cmd spring-boot:run      # Windows
./mvnw spring-boot:run          # Linux o macOS
```

**Frontend** (puerto 4200):

```bash
cd FloreriaFront
npm install
npm start
```

Abre http://localhost:4200. El frontend llama a `http://localhost:8080/api`.

## Pruebas

```bash
# Backend: pruebas unitarias, de controladores, de repositorios y de integración sobre H2
cd FloreriaBack/FloreriaBack
.\mvnw.cmd test

# Frontend: Vitest
cd FloreriaFront
npx ng test --watch=false
```

Las pruebas del backend usan H2 en memoria, así que no necesitan PostgreSQL ni el archivo `.env`.

**Colección de API:** importa en Postman `Colección de pruebas de API/FloriaSmart_API_Collection.postman_collection.json` y ejecútala en orden. Las peticiones de login y registro guardan los tokens en variables de la colección.

## Credenciales de prueba

Estas cuentas las crea `01_usuarios_roles.sql`. Son **solo para probar el sistema**: tienen datos ficticios, los clientes usan el dominio reservado `example.com` y las contraseñas se guardan cifradas con BCrypt.

| Rol | Correo | Contraseña | Qué permite probar |
|---|---|---|---|
| Operario | carlos.huaman@floriasmart.pe | `Operario2026!` | Tablero del taller, pedidos, inventario, banners y cotizaciones |
| Operario | andrea.salazar@floriasmart.pe | `Operario2026!` | Igual que el anterior |
| Cliente | valeria.mendoza@example.com | `Cliente2026!` | Pedidos en distintos estados, favoritos, fechas importantes y Flowers |
| Cliente | diego.ramirez@example.com | `Cliente2026!` | Pedidos, un pedido pendiente de pago y cotizaciones |
| Administrador | testerues5@gmail.com | Se entrega al docente por separado | Panel completo, productos, campañas, usuarios y dashboard financiero |

La contraseña del administrador no se publica porque esa cuenta tiene control total del sistema desplegado. Para una instalación propia, define `ADMIN_EMAIL` y `ADMIN_PASSWORD` en el `.env` y el backend crea ese administrador al arrancar.

Recomendación: después de la evaluación, cambia las contraseñas de estas cuentas desde **Mi cuenta** o desactívalas en **Panel → Usuarios**.

## Despliegue

- **Backend y base de datos:** Railway, con despliegue automático desde la rama `main`. Las variables de la tabla de [Configuración](#configuración) se cargan en la pestaña *Variables* del servicio; `DB_URL`, `DB_USERNAME` y `DB_PASSWORD` apuntan al PostgreSQL del mismo proyecto.
- **Frontend:** Vercel, con despliegue automático desde `main`. Usa `environment.production.ts`, que apunta a `https://floreriaback.up.railway.app/api`.
- Un `git push` a `main` publica una versión nueva de las dos partes.

## Equipo

**Curso:** Desarrollo Web Integrado · **Docente:** Sachun Becerra, Kevin Frederick · Ica, Perú, 2026

| Integrante |
|---|
| Astohuaman Espino, Daniela Alejandra |
| Champe Baldeón, Abel |
| Cuadros Palomino, Karla |
| Vilca Flores, Marife Guadalupe |
