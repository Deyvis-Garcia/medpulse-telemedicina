# 🏥 MedPulse — Gestión de Citas y Telemedicina

Plataforma web full-stack para el agendamiento clínico y teleconsultas de alta concurrencia. Resuelve el problema de las dobles reservas (*overbooking*) mediante bloqueos distribuidos en caché y calcula tarifas dinámicas según el tipo de cobertura médica[cite: 1, 2].

## 🚀 Estado del Proyecto
- ✅ **Backend:** Completo y dockerizado (Arquitectura Hexagonal + Seguridad JWT + 6 tablas en PostgreSQL + Redis)[cite: 1, 2].
- 🚧 **Frontend:** En desarrollo con Angular 19 y TailwindCSS[cite: 1, 2].

## 🛠️ Stack Tecnológico
- **Backend:** Java 21, Spring Boot 3, Gradle, Spring Security (JWT Access/Refresh/Revoke)[cite: 1, 2].
- **Frontend:** Angular 19, TypeScript, TailwindCSS[cite: 1, 2].
- **Bases de Datos:** PostgreSQL 16 (relacional) + Redis 7 (bloqueo de horarios y revocación de tokens)[cite: 1, 2].
- **Infraestructura:** Docker y Docker Compose[cite: 1, 2].