# AERO ATELIER — 3D E-Commerce Backend

NestJS 11 + PostgreSQL 16 + Prisma 6 REST API powering the **AERO ATELIER** 3D footwear storefront and Admin Studio.

## Features
- **Catalog & Inventory**: Full CRUD for footwear silhouettes, US/EU/CM size matrices, and real-time stock tracking.
- **Dynamic Storefront Theming & Hero Layouts**: Database-driven 12+ color themes and switchable Hero/Navbar presets (`editorial`, `minimal`, `spatial`).
- **Orders, Promos & Wishlist**: Live promo validation (`PERCENT` / `FIXED`), transactional order creation with stock decrement, order status pipeline, and session wishlists.
- **Asset Uploads & AI Image-to-3D**: Multer uploads for product images and `.glb` models, plus 1-click Image-to-3D `.glb` generation (Hugging Face Spaces / Tripo3D).
- **JWT Admin Auth & Swagger Docs**: Protected admin endpoints + interactive OpenAPI docs at `/api/docs`.

## Quick Start
```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```
