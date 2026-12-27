# Database Relationships

- **User -> Workouts / Nutrition / Progress:** 1-to-many relationship referenced by `userId`.
- **Trainer -> Clients:** 1-to-many relationship with user reference.
- **Trainer -> Workout Plans / Diet Plans:** 1-to-many relationship with client reference.
- **Appointments:** Many-to-many linkage between `userId` and `trainerId`.
- **Messages:** Threaded bi-directional records between users and trainers.
