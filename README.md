# Ogitu E-Commerce Backend

Backend system untuk platform e-commerce multi-vendor menggunakan ElysiaJS, Prisma ORM, dan MySQL dengan arsitektur MVC yang solid.

## 🚀 Tech Stack

- **Framework**: ElysiaJS (Bun)
- **Database**: MySQL
- **ORM**: Prisma
- **Authentication**: JWT
- **Language**: TypeScript

## 📁 Struktur Project

```
src/
├── config/           # Konfigurasi aplikasi
├── controllers/      # Controller layer (MVC)
├── services/         # Business logic layer
├── middlewares/      # Custom middlewares
├── routes/           # API routes
├── utils/            # Helper functions
├── types/            # TypeScript types
└── index.ts          # Entry point

prisma/
├── schema.prisma     # Database schema
└── seed.ts           # Database seeder
```

## 🎯 Features

- ✅ Arsitektur MVC yang clean dan maintainable
- ✅ Authentication & Authorization (JWT)
- ✅ Multi-vendor support
- ✅ Role-based access control (Customer, Vendor, Admin)
- ✅ Product management
- ✅ Order management
- ✅ Shopping cart
- ✅ Review & rating system
- ✅ Wishlist
- ✅ API documentation (Swagger)
- ✅ Error handling
- ✅ Rate limiting
- ✅ Pagination helper

## 🛠️ Setup

### Prerequisites

- Bun installed
- MySQL server running

### Installation

1. Install dependencies
```bash
bun install
```

2. Setup environment variables
```bash
cp .env.example .env
# Edit .env dengan konfigurasi database Anda
```

3. Generate Prisma Client
```bash
bun run db:generate
```

4. Push database schema
```bash
bun run db:push
```

5. (Optional) Seed database dengan sample data
```bash
bun run db:seed
```

### Running

Development mode:
```bash
bun run dev
```

Production mode:
```bash
bun run start
```

## 📚 API Documentation

Setelah server running, akses Swagger UI di:
```
http://localhost:3000/swagger
```

## 🔑 Default Credentials (Setelah Seeding)

**Admin**
- Email: admin@ogitu.com
- Password: admin123

**Vendor**
- Email: vendor@example.com
- Password: vendor123

**Customer**
- Email: customer@example.com
- Password: customer123

## 📝 Available Scripts

```bash
bun run dev          # Run development server with watch mode
bun run start        # Run production server
bun run build        # Build for production
bun run db:generate  # Generate Prisma Client
bun run db:push      # Push schema to database
bun run db:migrate   # Run migrations
bun run db:studio    # Open Prisma Studio
bun run db:seed      # Seed database
```

## 🗄️ Database Schema

Schema mencakup:
- Users (Customer, Vendor, Admin)
- Vendors (Multi-vendor support)
- Categories (Hierarchical)
- Products (dengan variants & images)
- Orders & Order Items
- Payments
- Cart & Cart Items
- Reviews
- Wishlist
- Addresses
- Bank Accounts

## 🔐 Authentication

API menggunakan JWT untuk authentication. Untuk mengakses protected endpoints, sertakan token di header:

```
Authorization: Bearer <your-token>
```

## 🏗️ Arsitektur

Project ini mengikuti prinsip separation of concerns dengan layer:

1. **Routes**: Endpoint definitions
2. **Controllers**: Request handling & validation
3. **Services**: Business logic
4. **Database**: Data access (Prisma)

Setiap layer memiliki responsibility yang jelas dan mudah di-test.

## 📦 Main Dependencies

- `elysia` - Web framework
- `@prisma/client` - Database ORM
- `@elysiajs/cors` - CORS support
- `@elysiajs/jwt` - JWT authentication
- `@elysiajs/swagger` - API documentation
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT tokens

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License
