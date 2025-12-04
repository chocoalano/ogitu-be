# Setup Database

## 1. Install MySQL (jika belum terinstall)

### macOS (Homebrew):
```bash
brew install mysql
brew services start mysql
```

### Atau gunakan Docker:
```bash
docker run --name mysql-ogitu -e MYSQL_ROOT_PASSWORD=password -p 3306:3306 -d mysql:8
```

## 2. Create Database

```bash
# Login ke MySQL
mysql -u root -p

# Buat database
CREATE DATABASE ogitu_ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# (Optional) Buat user khusus
CREATE USER 'ogitu'@'localhost' IDENTIFIED BY 'ogitu_password';
GRANT ALL PRIVILEGES ON ogitu_ecommerce.* TO 'ogitu'@'localhost';
FLUSH PRIVILEGES;

# Exit
exit;
```

## 3. Update .env file

Pilih salah satu konfigurasi:

### Menggunakan root:
```env
DATABASE_URL="mysql://root:your_mysql_password@localhost:3306/ogitu_ecommerce"
```

### Menggunakan user khusus:
```env
DATABASE_URL="mysql://ogitu:ogitu_password@localhost:3306/ogitu_ecommerce"
```

### Menggunakan Docker:
```env
DATABASE_URL="mysql://root:password@localhost:3306/ogitu_ecommerce"
```

## 4. Push schema ke database

```bash
bun run db:push
```

## 5. (Optional) Seed data

```bash
bun run db:seed
```

## Troubleshooting

### Error: Access denied
- Periksa username dan password di DATABASE_URL
- Pastikan MySQL service sedang running: `mysql.server status` atau `brew services list`

### Error: Can't connect to MySQL server
- Pastikan MySQL running di port 3306
- Check dengan: `lsof -i :3306`

### Error: Unknown database
- Pastikan database sudah dibuat: `SHOW DATABASES;`
