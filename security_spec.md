# Security Specification — Dani App Web Project Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All**: Semua path yang tidak didefinisikan secara eksplisit ditolak (`allow read, write: if false`).
2. **Master Gate Admin**: Hanya pengguna yang masuk dengan `email_verified == true` dan email cocok dengan admin utama (`hamdani.sma3@gmail.com`) atau terdaftar pada dokumen `/admins/{uid}` yang dapat menulis ke `/categories`, `/apps`, `/settings`, dan `/admins`.
3. **Referential Integrity**: Setiap dokumen `/apps/{appId}` wajib merujuk pada `categoryId` yang valid dan benar-benar ada di `/categories/{categoryId}` (`existsAfter`).
4. **Visibilitas Aplikasi**: Pengunjung publik hanya boleh membaca atau melakukan query `list` pada dokumen `/apps` dengan `status == 'active'`. Dokumen `archived` hanya dapat dibaca admin.
5. **Isolasi PII (`/admins`)**: Email admin tersimpan pada `/admins/{uid}` dan tidak boleh dibaca publik (`get` dibatasi hanya untuk admin atau pemilik `uid`, `list` hanya untuk admin).
6. **Temporal Integrity**: `createdAt` dan `updatedAt` harus sama dengan `request.time`. Field `createdAt` dan `createdBy` bersifat immutable saat update.
7. **Anti-Shadow Fields & Size Enforcement**: Semua field string wajib memiliki batas `.size()`, ID path wajib lolos `isValidId()`, dan `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` wajib diterapkan.

## 2. "Dirty Dozen" Attack Payloads (Harus Menghasilkan `PERMISSION_DENIED`)
1. **Unauthenticated App Create**: User anonim mencoba `create /apps/hack1` dengan field valid.
2. **Email Spoofing Admin**: User dengan `email: "hamdani.sma3@gmail.com"` tetapi `email_verified: false` mencoba menulis `/apps/hack2`.
3. **Shadow Field Injection**: Admin mencoba `create /apps/hack3` menyertakan field liar `isSuper: true`.
4. **Archived App Leak**: Pengunjung publik mencoba `get /apps/archived-1` atau `list /apps` tanpa filter `status == 'active'`.
5. **Orphan Category Reference**: Admin mencoba `create /apps/hack5` dengan `categoryId: "tidak-ada-999"`.
6. **JavaScript URL Injection**: Admin mencoba `create /apps/hack6` dengan `url: "javascript:alert(1)"`.
7. **ID Poisoning**: Admin mencoba `create /apps/` dengan ID lebih dari 128 karakter atau berisi karakter ilegal `../etc`.
8. **Client Timestamp Tampering**: Admin mencoba `create /apps/hack8` dengan `createdAt` masa lalu (bukan `request.time`).
9. **Immutable Field Overwrite**: Admin mencoba `update /apps/app1` mengubah `createdBy` atau `createdAt`.
10. **PII Leak pada `/admins`**: User biasa (bukan admin) mencoba `list /admins` atau `get /admins/other-uid`.
11. **Self-Privilege Escalation**: User biasa mencoba `create /admins/{selfUid}` untuk menjadikan dirinya admin.
12. **Value Poisoning pada Update**: Admin mencoba `update /apps/app1` mengisi `accentColor: "neon-purple"` atau `title` > 80 karakter.
