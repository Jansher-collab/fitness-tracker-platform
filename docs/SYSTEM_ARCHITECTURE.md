# System Architecture

The platform follows a layered client-server architecture:
1. **Presentation Layer:** React SPA with Vite, modular layout system (Public, Auth, User, Trainer, Admin), and client-side routing.
2. **API & Communication Layer:** Express REST API under `/api/v1` with Socket.IO real-time duplex communications.
3. **Domain Layer:** 35 independent feature modules each containing Models, Controllers, Services, Routes, Validation, and Types.
4. **Data Persistence Layer:** MongoDB with Mongoose ODM schemas, indexes, and referential integrity.
