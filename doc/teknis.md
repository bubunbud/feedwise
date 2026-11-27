# Dokumentasi teknis Feedwise

Feedwise adalah aplikasi web untuk mengumpulkan feedback produk. Nama yang tampil di layar, judul tab, dan berkas Excel adalah **Feedwise**. Folder proyek tetap `promafeb`, dan identitas PostgreSQL (pengguna, nama basis data, kontainer, volume) juga tetap `promafeb` supaya data yang sudah berjalan tidak terputus.

## Bahasa dan runtime

| Lapisan | Pilihan |
| --- | --- |
| Bahasa | TypeScript |
| Antarmuka | React 19 |
| Kerangka aplikasi | Next.js 16 (App Router) |
| Gaya | Tailwind CSS 4 |
| Validasi masukan | Zod |
| Uji unit | Vitest |

Halaman panel dan form dirender di server. Perubahan data (simpan produk, simpan jawaban, ubah peran) dikirim lewat **server action**, yaitu fungsi yang hanya berjalan di server. Beberapa unduhan dan berkas dilayani lewat route API.

## Alat yang dipakai

| Alat | Peran |
| --- | --- |
| Node.js dan npm | Menjalankan aplikasi dan skrip |
| Docker Compose | Menjalankan PostgreSQL lokal |
| Prisma 6 | Model data, klien basis data, dan penyelarasan skema |
| Auth.js (next-auth 5) | Login dengan email dan kata sandi, sesi JWT |
| bcryptjs | Hash kata sandi |
| ExcelJS | Ekspor laporan ke `.xlsx` |
| pdf-lib | Unduh satu jawaban sebagai PDF |
| Recharts | Grafik di Dashboard dan Laporan |
| dnd-kit | Mengurutkan pertanyaan pada satu produk |
| Inter | Huruf antarmuka |

Batas ukuran body server action diatur 4 MB di `next.config.ts`, supaya tanda tangan dan cap yang dikirim dari kanvas bisa masuk.

## Cara menjalankan

Dari folder proyek:

```powershell
docker compose up -d
npm run dev
```

Aplikasi terbuka di `http://localhost:3000`. Biarkan terminal `npm run dev` tetap hidup. Jangan menjalankan server kedua jika port 3000 sudah terpakai.

Variabel lingkungan (lihat `.env.example`):

| Variabel | Arti |
| --- | --- |
| `DATABASE_URL` | `postgresql://promafeb:promafeb@localhost:5433/promafeb?schema=public` |
| `AUTH_SECRET` | Rahasia penanda sesi |
| `AUTH_URL` | `http://localhost:3000` |
| `AUTH_TRUST_HOST` | `true` pada lingkungan lokal |

Data contoh dimuat dengan `npm run db:seed`. Perintah itu mengisi ulang pengguna demo, bank pertanyaan contoh, dan produk `ABN-PRO-50`.

## Database

Basis data adalah **PostgreSQL 16** (image `postgres:16-alpine`).

| Pengaturan | Nilai |
| --- | --- |
| Kontainer | `promafeb-db` |
| Port di komputer | `5433` (di dalam kontainer tetap `5432`) |
| Pengguna / kata sandi / database | `promafeb` / `promafeb` / `promafeb` |
| Volume | `promafeb_pg` |

Berkas gambar tidak disimpan di dalam PostgreSQL. Yang disimpan hanya jalur relatif. Isi berkas ada di folder `storage/` di akar proyek (diabaikan Git). Gambar produk dilayani di `/api/berkas/produk/{id}` tanpa login. Lampiran jawaban (tanda tangan dan cap) dilayani di `/api/berkas/lampiran/{id}` dan membutuhkan sesi yang berhak melihat jawaban itu.

## Teknik pemodelan

Model mengikuti alur kerja feedback, bukan satu tabel formulir yang kaku.

1. **Bank pertanyaan** menyimpan pertanyaan sekali. Satu pertanyaan bisa dipasang ke banyak produk.
2. **Penugasan produk** (`product_questions`) menentukan pertanyaan mana yang muncul pada satu produk, urutannya, dan teks khusus untuk produk itu.
3. **Jawaban** menyimpan satu baris per pertanyaan per pengiriman. Kolom yang terisi bergantung pada tipe pertanyaan.
4. **Identitas responden** menempel pada pengiriman, bukan pada setiap jawaban.
5. **Hak akses** disimpan per peran, bukan per pengguna. Setiap pengguna memegang tepat satu peran.

Penghapusan produk, pertanyaan, dan pengguna memakai **hapus lunak**: kolom `deleted_at` diisi, baris tidak dibuang. Produk yang diarsipkan juga dijadikan tidak aktif, sehingga tautan publiknya tidak lagi menerima isian. Jawaban yang sudah tersimpan tetap mengacu ke pertanyaan dan produk asalnya.

Bagian formulir (`section`) saat ini berupa teks bebas pada pertanyaan, plus teks pengganti pada penugasan produk. Urutan bagian di form mengikuti urutan pertanyaan. Bagian bawaan `Data Anda` dan `Tanda tangan` selalu ditambahkan oleh aplikasi, terpisah dari pertanyaan bank.

## Relasi

```mermaid
erDiagram
  users ||--o{ products : "membuat"
  users ||--o{ question_bank : "membuat"
  users ||--o{ feedback_submissions : "mengumpulkan"
  users ||--o{ feedback_attachments : "mengunggah"
  users ||--o{ audit_logs : "mencatat"
  products ||--o{ product_questions : "memakai"
  question_bank ||--o{ product_questions : "dipasang"
  question_bank ||--o{ question_options : "punya"
  question_bank ||--o{ feedback_answers : "dijawab"
  products ||--o{ feedback_submissions : "menerima"
  feedback_submissions ||--o{ feedback_answers : "berisi"
  feedback_submissions ||--o{ feedback_attachments : "berisi"
  role_permissions }o--|| users : "mengikuti role"
```

`role_permissions` tidak punya foreign key ke `users`. Kunci gabungannya adalah pasangan `role` + `permission`. Peran pengguna adalah enum yang sama.

### Tabel

| Tabel | Fungsi |
| --- | --- |
| `users` | Akun internal. Email unik. Kata sandi hanya tersimpan sebagai hash. |
| `products` | Produk yang punya kode unik, kategori, deskripsi, gambar, dan status aktif. |
| `question_bank` | Pertanyaan induk: kode, bagian, teks, tipe, aturan rating atau pilihan. |
| `question_options` | Opsi pilihan tunggal atau ganda. Bisa menandai opsi yang membuka isian teks. |
| `product_questions` | Pasangan produk–pertanyaan. Unik per pasangan. Menyimpan urutan dan teks pengganti. |
| `feedback_submissions` | Satu pengiriman: kode `FBK-tahun-nomor`, token draf, identitas responden, metode, status. |
| `feedback_answers` | Satu jawaban. Unik per pengiriman dan pertanyaan. |
| `feedback_attachments` | Tanda tangan, cap, atau berkas lain. |
| `role_permissions` | Izin yang diberikan ke satu peran. |
| `audit_logs` | Jejak tindakan: aksi, jenis entitas, id, perubahan JSON, IP, user agent. |

### Enum

| Enum | Nilai |
| --- | --- |
| `Role` | `super_admin`, `admin`, `sales`, `viewer` |
| `QuestionType` | `rating`, `single_choice`, `multiple_choice`, `text_field`, `text_area`, `date`, `checkbox` |
| `SubmissionMethod` | `direct_customer` (tautan publik), `sales_interview` (pengguna yang berhak mengisi) |
| `SubmissionStatus` | `draft`, `submitted`, `reviewed` |
| `AttachmentType` | `signature`, `stamp`, `other` |

### Cara jawaban disimpan

| Tipe | Kolom yang dipakai |
| --- | --- |
| Rating | `answer_number`. Nilai N/A memakai `is_na`. Catatan memakai `comment` bila pertanyaan mengizinkannya. |
| Pilihan tunggal | `answer_text` = nilai opsi. Teks tambahan opsi "lainnya" masuk `comment`. |
| Pilihan ganda | `answer_json` berbentuk `{ values, other }`. |
| Centang | `answer_boolean`. |
| Tanggal | `answer_date`. |
| Teks singkat dan teks panjang | `answer_text`. |

Saat draf atau kirim disimpan, seluruh jawaban pengiriman itu dihapus lalu ditulis ulang dalam satu transaksi. Identitas responden diperbarui pada baris pengiriman yang sama.

Kode pengiriman dibentuk `FBK-{tahun}-{6 digit}`, misalnya `FBK-2026-000001`, dengan melihat kode terakhir pada tahun yang sama. Token lanjut draf adalah UUID dan hanya diketahui pemegang tautan.

## Autentikasi dan izin

Login memakai email dan kata sandi. Auth.js menyimpan sesi sebagai JWT yang memuat id pengguna dan peran. Pengguna nonaktif atau yang sudah dihapus lunak tidak bisa masuk.

Izin dicek di server pada setiap halaman dan aksi. Katalog izin ada di `src/lib/rbac.ts`. Nilai yang benar-benar berlaku ada di tabel `role_permissions`.

- Super admin selalu mendapat seluruh izin, meskipun baris tabelnya diubah.
- Jika satu peran belum punya baris sama sekali, aplikasi memakai matriks bawaan.
- Saat aplikasi pertama kali melihat tabel izin kosong, matriks bawaan disisipkan sekali.

Menu yang tampil di panel disaring dari izin ini. Mengetik URL secara langsung juga ditolak: pengguna diarahkan ke `/masuk` bila belum login, atau ke `/tidak-diizinkan` bila izinnya tidak cukup.

## Alur penyimpanan feedback

1. Halaman memuat produk berdasarkan kode, beserta pertanyaan yang ditugaskan, lalu menyusun teks akhir (teks bank, atau teks pengganti bila diisi).
2. Pengisi menekan **Simpan draf** atau **Kirim Feedback**.
3. Server memvalidasi. Draf boleh kosong. Kirim mewajibkan contact person, telepon/email, dan setiap pertanyaan yang ditandai wajib.
4. Pengiriman baru atau draf yang sama ditulis dalam transaksi, lalu tanda tangan dan cap (jika ada) disimpan sebagai berkas PNG/JPEG/WebP maksimal 1,5 MB.
5. Draf mengembalikan tautan `/f/{kode}?draf={token}`. Kirim mengarahkan ke halaman selesai yang menampilkan kode jawaban.
6. Jawaban berstatus terkirim tidak bisa diubah lagi, kecuali oleh pengguna yang punya izin meninjau.

Jika pengisi sedang login dan perannya boleh mengisi feedback, metode tercatat sebagai wawancara sales dan id pengguna menempel pada jawaban. Pengunjung tanpa login tercatat sebagai tautan publik.

## Memperbarui database

Proyek ini **tidak memakai folder migrasi Prisma**. Skema sumbernya adalah `prisma/schema.prisma`. Penyelarasan dilakukan dengan mendorong skema ke database yang sudah ada:

```powershell
npx prisma db push
npx prisma generate
```

`db push` mengubah tabel agar sesuai model (menambah kolom atau tabel, menyesuaikan indeks). `generate` memperbarui klien TypeScript yang dipakai aplikasi.

Karena server pengembangan memegang berkas mesin Prisma, `prisma generate` bisa gagal dengan kesalahan akses berkas jika `npm run dev` sedang berjalan. Hentikan server itu, jalankan generate, lalu nyalakan `npm run dev` lagi. Proses Node milik editor tidak perlu dihentikan.

Urutan aman saat model berubah:

1. Ubah `prisma/schema.prisma`.
2. Hentikan `npm run dev` bila generate terkunci.
3. Jalankan `npx prisma db push`.
4. Jalankan `npx prisma generate`.
5. Nyalakan kembali `npm run dev`.
6. Bila tabel izin kosong atau data contoh perlu diisi ulang, jalankan `npm run db:seed`. Seed mengisi izin hanya jika tabelnya masih kosong, tetapi seed juga menimpa kata sandi demo, pertanyaan contoh, dan susunan pertanyaan `ABN-PRO-50`.

Jangan mengganti nama database, pengguna Postgres, atau port di `docker-compose.yml` kecuali data lama memang akan dipindahkan. Volume `promafeb_pg` menyimpan seluruh isi database.
