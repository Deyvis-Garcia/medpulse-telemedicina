# 1. MedPulse — Gestión de Citas y Telemedicina

MedPulse es una aplicación web para administrar citas clínicas y teleconsultas. Reduce las dobles reservas mediante bloqueos temporales en Redis, calcula el precio según la tarifa base y el tipo de cobertura con Strategy, y autentica usuarios con JWT en cookies `HttpOnly`.

![Java 21](https://img.shields.io/badge/Java-21-blue?logo=openjdk)
![Spring Boot 4.2](https://img.shields.io/badge/Spring%20Boot-4.2.0-6DB33F?logo=springboot&logoColor=white)
![Angular 19](https://img.shields.io/badge/Angular-19-DD0031?logo=angular&logoColor=white)
![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Redis 7](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

## 2. Arquitectura y Patrones

```mermaid
flowchart LR
    UI["Frontend Angular 19"]

    subgraph Backend["Backend Spring Boot — Arquitectura Hexagonal"]
        Entrada["Adaptadores de entrada<br/>Controladores REST"]
        Aplicacion["Aplicación<br/>Casos de uso"]
        Dominio["Dominio<br/>Reglas, modelos y Strategy de tarifas"]
        Puertos["Puertos de salida"]
        Salida["Adaptadores de salida<br/>Persistencia JPA y caché Redis"]

        Entrada --> Aplicacion --> Dominio --> Puertos --> Salida
        Entrada -. "CRUD implementado directamente en controladores" .-> Salida
    end

    PostgreSQL[("PostgreSQL 16")]
    Redis[("Redis 7")]

    UI -->|"HTTP REST y cookies HttpOnly"| Entrada
    Salida --> PostgreSQL
    Salida --> Redis
```

- **Arquitectura Hexagonal:** se ve principalmente en la reserva de citas, con un caso de uso, puertos de entrada/salida y adaptadores para persistencia y bloqueo. Algunos CRUD de administración consultan los repositorios Spring Data directamente desde sus controladores.
- **SOLID:** separa responsabilidades entre controladores, casos de uso, dominio y adaptadores; los puertos reducen el acoplamiento con la infraestructura.
- **Strategy:** `EstrategiaTarifa` selecciona el cálculo según cobertura (`PARTICULAR`, `SEGURO_PRIVADO` o `EMERGENCIA`), coordinado por `FabricaEstrategiaTarifa`.

## 3. Funcionalidades por Rol

- **ADMINISTRADOR:** administra pacientes y médicos; crea y actualiza médicos; gestiona especialidades y horarios semanales.
- **MEDICO:** consulta su agenda, inicia teleconsultas y registra la atención con diagnóstico y receta.
- **PACIENTE:** se registra, consulta médicos y disponibilidad, reserva y cancela sus citas, y consulta notas médicas de sus atenciones.

## 4. Stack Tecnológico

- **Backend:** Java 21, Spring Boot 4.2.0, Spring Security, Spring Data JPA, Gradle y JWT.
- **Frontend:** Angular 19, TypeScript 5.7, RxJS y Tailwind CSS 4.
- **Bases de datos y caché:** PostgreSQL 16 y Redis 7.
- **Infraestructura:** Docker Compose; el backend se ejecuta en Eclipse Temurin y el frontend se sirve con Nginx.

## 5. Requisitos y Ejecución Local con Docker

Requisitos: Git y Docker con Docker Compose, con el servicio de Docker iniciado.

```bash
git clone https://github.com/Deyvis-Garcia/medpulse-telemedicina.git
cd medpulse-telemedicina
docker compose up -d --build
```

Puertos publicados por `docker-compose.yml`:

| Servicio | URL o puerto local |
|---|---|
| Frontend | http://localhost:4200 |
| API backend | http://localhost:8080/api/v1 |
| PostgreSQL | `localhost:5433` |
| Redis | `localhost:6380` |

Para detener los contenedores y eliminar también los volúmenes de datos:

```bash
docker compose down -v
```

> `-v` elimina los datos persistidos de PostgreSQL.

## 6. Variables de Entorno / Configuración

No existe un archivo `.env.example`. `docker-compose.yml` configura las variables `DB_URL`, `DB_USER`, `DB_PASSWORD`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` y `COOKIE_SECURE`. La aplicación también acepta `JWT_SECRET` mediante `application.yaml`.

Los valores definidos en Compose y los valores alternativos de desarrollo no deben reutilizarse en producción. Configura credenciales propias y establece `COOKIE_SECURE=true` cuando el sitio se publique sobre HTTPS.

## 7. Credenciales de Prueba

`CargadorDatosIniciales` crea cuentas locales fuera del perfil `prod`. Se incluyen los correos del seed, pero no las contraseñas predeterminadas en documentación versionada; cámbialas antes de cualquier despliegue.

| Rol | Correo | Contraseña |
|---|---|---|
| ADMINISTRADOR | `admin@medpulse.com` | `Admin123*` |
| MEDICO | `house@medpulse.com` | `Doctor123*` |
| MEDICO | `grey@medpulse.com` | `Doctor123*` |
| PACIENTE | `paciente@medpulse.com` | `Paciente123*` |
> **Nota de seguridad:** Estas cuentas se generan únicamente cuando el perfil activo es `dev` y no deben utilizarse en entornos de producción.

## 8. Estructura del Proyecto

```text
medpulse-telemedicina/
├── backend/          # API Spring Boot, dominio y adaptadores
├── frontend/         # Aplicación Angular
└── docker-compose.yml
```
