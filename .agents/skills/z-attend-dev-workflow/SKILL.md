---
name: z-attend-dev-workflow
description: >-
  Start, verify, and test the Z-Attend SaaS stack (Docker MySQL/Redis, NestJS Backend, and Zalo Mini App).
  Use this skill when the user asks to run the project locally, debug port/connection issues,
  verify database/Redis health, or run full build and unit tests across services.
---

# Z-Attend Local Dev & Verification Workflow

Run and verify all Z-Attend services in the correct dependency order on Windows PowerShell 5.1.

## Service Ports & Paths

- **Root**: `z-attend-saas/` (single `.env` source of truth)
- **MySQL 8.0**: `localhost:3306` (`zattend_db`, container `zattend_mysql`)
- **Redis 7 Alpine**: `localhost:6379` (container `zattend_redis`)
- **NestJS Backend**: `z-attend-saas/backend` -> `http://localhost:4000/api/v1` (reads `../.env`)
- **Zalo Mini App**: `z-attend-saas/student-mini-app/z-attend` -> `http://localhost:3000` (`VITE_API_URL=http://localhost:4000/api/v1`)

## Steps

1. **Start & Verify Infrastructure (Docker)**
   - Check Docker status: `docker ps`
   - If containers are not running, start them from `z-attend-saas/`:
     ```powershell
     cd z-attend-saas; docker compose up -d
     ```
   - Verify both containers report `Up (healthy)`:
     ```powershell
     docker exec zattend_redis redis-cli -a zattend_redis_password ping
     docker exec zattend_mysql mysql -u zattend_user -pzattend_secret_password -e "USE zattend_db; SHOW TABLES;"
     ```

2. **Build & Test NestJS Backend**
   - Always run tests via `npm test` (uses `--experimental-vm-modules` for NestJS ESM compatibility, never raw `npx jest`):
     ```powershell
     cd z-attend-saas/backend; npm run build; npm test
     ```
   - Start dev server: `npm run start:dev`

3. **Build & Run Zalo Mini App**
   - Confirm `z-attend-saas/student-mini-app/z-attend/.env` points `VITE_API_URL` to `http://localhost:4000/api/v1` (avoid port `3000` collision with `zmp start`).
   - Verify build:
     ```powershell
     cd z-attend-saas/student-mini-app/z-attend; npm run build
     ```
   - Start preview server: `zmp start`

## Validation Checklist

- `zattend_mysql` and `zattend_redis` are `healthy` and MySQL contains all 8 tables.
- `backend` `npm run build` exits `0` and all Jest suites pass via `npm test`.
- `student-mini-app/z-attend` `npm run build` exits `0` without TypeScript/Vite errors.
- No port conflict between Backend (`4000`) and Mini App (`3000`).
