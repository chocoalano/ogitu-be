# Import Existing Database

## Step 1: Import SQL dump ke MySQL

```bash
# Import database dump
mysql -u root ogitu_ecommerce < prisma/migrations/20251204072831_init/migration.sql
```

## Step 2: Introspect database untuk generate schema

```bash
# Prisma akan membaca struktur database dan generate schema.prisma
bunx prisma db pull
```

## Step 3: Generate Prisma Client

```bash
bunx prisma generate
```

## Step 4: (Optional) Buat migration dari schema yang sudah di-introspect

```bash
# Ini akan membuat migration baru berdasarkan schema yang ada
bunx prisma migrate dev --name from_existing_db
```

## Catatan:
- `prisma db pull` akan **mengganti** schema.prisma Anda dengan struktur dari database yang ada
- Backup schema.prisma lama Anda jika diperlukan
- Setelah introspect, Anda bisa menyesuaikan schema sesuai kebutuhan
