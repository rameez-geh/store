-- Roles and the permission matrix move from a fixed enum into tables (ADR 0007).
-- Users are converted in place. Rolling back means restoring the pre-migration backup.

-- New audit actions.
ALTER TYPE "AuditAction" ADD VALUE 'ROLE_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'ROLE_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'ROLE_DEACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE 'ROLE_REACTIVATED';
ALTER TYPE "AuditAction" ADD VALUE 'PERMISSIONS_CHANGED';

-- Remember each user's role, then drop the enum (a table cannot share the name "Role" with it).
ALTER TABLE "User" ADD COLUMN "roleKey" TEXT;
UPDATE "User" SET "roleKey" = "role"::text;

DROP TRIGGER "User_protect_superadmin" ON "User";
DROP FUNCTION protect_superadmin();
DROP INDEX "User_single_superadmin_key";
ALTER TABLE "User" DROP COLUMN "role";
DROP TYPE "Role";

-- CreateTable
CREATE TABLE "Role" (
    "id" UUID NOT NULL,
    "key" TEXT,
    "name" TEXT NOT NULL,
    "nameAr" TEXT,
    "rank" INTEGER NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" UUID NOT NULL,
    "permission" TEXT NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permission")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_key_key" ON "Role"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Role_rank_key" ON "Role"("rank");

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Constraints Prisma cannot model. Prisma does not diff these.

-- Role names are unique ignoring case.
CREATE UNIQUE INDEX "Role_name_lower_key" ON "Role"(lower("name"));

-- SUPERADMIN is the only system role: fixed id, rank 0. Custom ranks start at 1.
ALTER TABLE "Role" ADD CONSTRAINT "Role_system_check" CHECK (
  "isSystem" = ("id" = '00000000-0000-4000-8000-000000000001'::uuid)
  AND "isSystem" = ("rank" = 0)
  AND "rank" >= 0
);

-- The system role cannot be changed or deleted.
CREATE FUNCTION protect_system_role() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."isSystem" THEN
    RAISE EXCEPTION 'The system role cannot be changed or deleted';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "Role_protect_system" BEFORE UPDATE OR DELETE ON "Role"
  FOR EACH ROW EXECUTE FUNCTION protect_system_role();

-- Built-in roles. Ranks leave gaps so roles can be inserted between them later.
INSERT INTO "Role" ("id", "key", "name", "nameAr", "rank", "isSystem", "updatedAt") VALUES
  ('00000000-0000-4000-8000-000000000001', 'SUPERADMIN', 'Super admin', 'المسؤول الأعلى', 0, true, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ADMIN', 'Admin', 'مسؤول', 10, false, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'MANAGER', 'Manager', 'مدير', 20, false, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'STOREKEEPER', 'Storekeeper', 'أمين المستودع', 30, false, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'TECHNICIAN', 'Technician', 'فني', 40, false, CURRENT_TIMESTAMP);

-- Default matrix (same as DEFAULT_ROLE_PERMISSIONS in src/modules/auth/permissions.ts).
-- SUPERADMIN has no rows: it always holds every permission.
INSERT INTO "RolePermission" ("roleId", "permission")
SELECT r."id", p."permission"
FROM "Role" r
JOIN (VALUES
  ('ADMIN', 'users.read'),
  ('ADMIN', 'users.create'),
  ('ADMIN', 'users.update'),
  ('ADMIN', 'users.deactivate'),
  ('ADMIN', 'users.reset_password'),
  ('ADMIN', 'users.revoke_sessions'),
  ('ADMIN', 'roles.read'),
  ('ADMIN', 'activity.read.security'),
  ('ADMIN', 'activity.read.users'),
  ('ADMIN', 'activity.read.system'),
  ('MANAGER', 'users.read'),
  ('MANAGER', 'roles.read'),
  ('MANAGER', 'activity.read.security'),
  ('MANAGER', 'activity.read.users'),
  ('STOREKEEPER', 'activity.read.security'),
  ('STOREKEEPER', 'activity.read.users'),
  ('TECHNICIAN', 'activity.read.security'),
  ('TECHNICIAN', 'activity.read.users')
) AS p("key", "permission") ON p."key" = r."key";

-- Point every user at the new role row, then drop the temporary column.
ALTER TABLE "User" ADD COLUMN "roleId" UUID;
UPDATE "User" u SET "roleId" = r."id" FROM "Role" r WHERE r."key" = u."roleKey";
ALTER TABLE "User" DROP COLUMN "roleKey";
ALTER TABLE "User" ALTER COLUMN "roleId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- At most one SUPERADMIN user.
CREATE UNIQUE INDEX "User_single_superadmin_key" ON "User"("roleId")
  WHERE "roleId" = '00000000-0000-4000-8000-000000000001';

-- The SUPERADMIN cannot be deleted, demoted, or deactivated, and nobody can be promoted to it.
CREATE FUNCTION protect_superadmin() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  system_role CONSTANT uuid := '00000000-0000-4000-8000-000000000001';
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."roleId" = system_role THEN
      RAISE EXCEPTION 'SUPERADMIN cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;
  IF OLD."roleId" = system_role AND (NEW."roleId" <> system_role OR NOT NEW."isActive") THEN
    RAISE EXCEPTION 'SUPERADMIN cannot be demoted or deactivated';
  END IF;
  IF OLD."roleId" <> system_role AND NEW."roleId" = system_role THEN
    RAISE EXCEPTION 'Users cannot be promoted to SUPERADMIN';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "User_protect_superadmin" BEFORE UPDATE OR DELETE ON "User"
  FOR EACH ROW EXECUTE FUNCTION protect_superadmin();
