---
name: nestjs-module-scaffold
description: >-
  Scaffold and wire new NestJS modules, TypeORM entities, DTOs, controllers, services, and Jest unit tests
  following Z-Attend Backend conventions. Use this skill when adding a new feature module,
  database table, or REST endpoint inside z-attend-saas/backend.
---

# Z-Attend NestJS Module Scaffolding Guide

Follow these exact conventions when adding features to `z-attend-saas/backend`.

## Architecture Conventions

- **API Prefix**: Controllers use `@Controller('api/v1/<resource>')` and return `{ statusCode, data }`.
- **Auth Guard**: Protect private routes with `@UseGuards(JwtAuthGuard)` and extract user info via `@CurrentUser()` (from `src/modules/auth/`).
- **Entities**: Place all TypeORM entities in `src/entities/<name>.entity.ts`, export them from `src/entities/index.ts`, and register them in `AppModule`'s `TypeOrmModule.forRootAsync` entities array.
- **Unique Columns**: Use `@Column({ unique: true })` only — do **not** combine `@Index({ unique: true })` and `@Column({ unique: true })` on the same column (causes MySQL `Duplicate key name` errors on `synchronize: true`).
- **TypeORM Relations**: Always use object syntax (`relations: { classroom: true }`) rather than string arrays (`relations: ['classroom']`).
- **Multer Uploads**: If using `Express.Multer.File`, add `import 'multer';` at the top of the file so TypeScript resolves the `Express.Multer` namespace cleanly.
- **DTO Validation**: Global `ValidationPipe` has `whitelist: true` and `forbidNonWhitelisted: true`. Every accepted body field must have `class-validator` decorators.

## Steps

1. **Entity (if new table)**:
   - Create `src/entities/<name>.entity.ts` using `@PrimaryGeneratedColumn('uuid')` and snake_case DB column names (`name: 'column_name'`).
   - Export from `src/entities/index.ts` and add to `src/app.module.ts`.

2. **Module Structure**:
   ```text
   src/modules/<feature>/
   ├── dto/
   │   └── create-<feature>.dto.ts
   ├── <feature>.controller.ts
   ├── <feature>.service.ts
   ├── <feature>.service.spec.ts
   └── <feature>.module.ts
   ```

3. **Register Module**:
   - Import `<Feature>Module` in `src/app.module.ts`.

4. **Verify**:
   ```powershell
   cd z-attend-saas/backend; npm run build; npm test
   ```
   Both `nest build` and `npm test` must exit `0` with all suites passing.
