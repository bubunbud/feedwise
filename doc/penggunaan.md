# Cara menggunakan Feedwise

Feedwise dipakai dua arah. Responden atau sales mengisi form feedback. Tim internal masuk ke panel untuk mengatur produk, pertanyaan, jawaban, laporan, pengguna, dan jejak audit.

## Masuk ke panel

Buka `http://localhost:3000/masuk`. Isi email dan kata sandi, lalu tekan **Masuk**. Nama dan peran tampil di kanan atas. **Keluar** mengakhiri sesi.

Akun contoh (kata sandi semuanya `Promafeb#2026`):

| Peran di layar | Email | Peran sistem |
| --- | --- | --- |
| Super admin | `superadmin@abn.test` | `super_admin` |
| Admin | `admin@abn.test` | `admin` |
| Sales | `sales@abn.test` | `sales` |
| Pembaca | `pembaca@abn.test` | `viewer` |

Menu yang terlihat bergantung pada izin peran. Super admin melihat semuanya. Akun lain hanya melihat menu yang dicentang di **Setting · Role**.

## Logika utama

Satu produk punya satu form. Isi form itu bukan disalin ke dalam produk, melainkan disusun dari bank pertanyaan.

- Pertanyaan dibuat sekali di **Bank pertanyaan**.
- Di halaman produk, pertanyaan itu dipasang, diurutkan, dan boleh diberi teks khusus.
- Tautan publik form adalah `http://localhost:3000/f/{kode-produk}`. Contoh produk bawaan: `http://localhost:3000/f/ABN-PRO-50`.
- Produk nonaktif atau yang sudah diarsipkan tidak membuka form.
- Setiap kiriman mendapat kode `FBK-tahun-enam digit`.
- Status berjalan dari **Draf** → **Terkirim** → **Ditinjau**. Peninjau boleh mengembalikan status, termasuk ke draf.
- Sales yang tidak punya izin "melihat semua feedback" hanya melihat jawaban yang dia sendiri kumpulkan. Jawaban dari tautan publik tidak menempel ke seorang sales, jadi tidak muncul di daftar sales tersebut.
- Laporan menghitung jawaban yang sudah terkirim. Draf masuk hitungan hanya jika saringan status dipilih **Draf**. Nilai rating **N/A** tidak masuk rata-rata.

Form selalu memuat tiga kelompok, berurutan:

1. **Data Anda** — organisasi, kota, contact person, jabatan, telepon atau email, dan tanggal. Saat mengirim, organisasi, kota, dan jabatan wajib. Contact person serta telepon/email boleh kosong.
2. **Bagian pertanyaan** — dikelompokkan menurut teks bagian. Sidebar **Bagian form** melompat ke kelompok itu. Jika produk punya gambar, gambar tampil di bawah daftar bagian.
3. **Tanda tangan** — kanvas tanda tangan, tanggal tanda tangan, dan unggah cap.

Di bawah form ada **Kirim Feedback** dan **Simpan draf**. Pratinjau dari panel tidak mengirim data.

## Izin bawaan

Izin dibagi dua: menu yang boleh dibuka, dan tindakan di dalamnya. Super admin tidak bisa dikurangi. Peran lain diubah di **Setting · Role**; perubahan langsung tersimpan sebagai baris di `role_permissions`.

| Izin | Super admin | Admin | Sales | Pembaca |
| --- | --- | --- | --- | --- |
| Dashboard, Produk, Bank pertanyaan, List Feedback, Laporan | ya | ya | ya | ya |
| Setting · User | ya | ya | — | — |
| Role dan kelola user | ya | — | — | — |
| Setting · Audit Log | ya | ya | — | — |
| Mengubah produk | ya | ya | — | — |
| Mengubah pertanyaan | ya | ya | — | — |
| Mengisi feedback | ya | ya | ya | — |
| Melihat semua feedback | ya | ya | — | ya |
| Meninjau feedback | ya | ya | — | — |

Pembaca melihat seluruh jawaban dan laporan, tetapi tidak mengisi form dan tidak mengubah master data. Sales mengisi form dan hanya melihat jawabannya sendiri.

## Dashboard

Alamat: `/`

Ringkasan jumlah jawaban, produk, pertanyaan, dan pengguna. Grafik kanan menghitung jawaban 30 hari terakhir. Daftar **Jawaban terbaru** menaut ke detail, paling banyak enam baris.

Bagi pengguna yang boleh mengisi feedback, kartu **Isi feedback** menaut ke form internal tiap produk aktif. Form itu terbuka di `/isi/{kode}` tanpa bingkai menu panel, dan jawaban tercatat sebagai wawancara sales.

Angka jawaban di Dashboard mengikuti batas pandang: sales menghitung miliknya, peran lain menghitung seluruh jawaban termasuk draf.

## Produk

Alamat: `/produk`

Daftar produk aktif (yang belum diarsipkan): kode, nama, kategori, jumlah pertanyaan, jumlah jawaban, dan lencana Aktif atau Nonaktif.

Yang boleh mengubah produk melihat tombol **Produk baru**.

### Detail produk

Alamat: `/produk/{id}`

- Melihat nama, kode, gambar, dan deskripsi.
- Yang berizin mengubah kode, nama, kategori, deskripsi, status aktif, dan gambar (PNG, JPEG, atau WebP, maksimal 1,5 MB). Kode hanya huruf, angka, dan tanda hubung, karena kode itu menjadi bagian URL form.
- **Arsipkan produk** mengisi tanggal hapus dan mematikan produk. Produk hilang dari daftar dan form publiknya tidak bisa dibuka. Jawaban lama tetap ada.
- **Atur pertanyaan** membuka papan penugasan.
- **Pratinjau** membuka form jadi tanpa menyimpan.

### Atur pertanyaan

Pertanyaan dari bank ditarik ke produk, diurutkan dengan seret, dan tiap baris boleh mengubah:

- wajib atau tidak untuk produk ini,
- nama bagian khusus,
- teks pertanyaan khusus,
- catatan khusus.

Kosongkan teks khusus bila ingin memakai teks dari bank. Satu pertanyaan tidak bisa dipasang dua kali pada produk yang sama. Menyimpan mengganti seluruh susunan produk itu dalam satu transaksi.

## Bank pertanyaan

Alamat: `/pertanyaan`

Daftar pertanyaan yang belum dihapus. Saringan: kata kunci, bagian, dan tipe. Satu pertanyaan boleh terpasang di lebih dari satu produk. Mengubah teks di bank mengubah form semua produk yang tidak memakai teks pengganti.

**Pertanyaan baru** dan halaman ubah tersedia bagi yang punya izin mengubah pertanyaan. Isiannya:

| Isian | Kegunaan |
| --- | --- |
| Kode | Pengenal unik pertanyaan |
| Bagian | Nama kelompok di form |
| Teks, deskripsi, catatan | Yang dibaca pengisi |
| Tipe | Rating, pilihan tunggal, pilihan ganda, teks singkat, teks panjang, tanggal, centang |
| Wajib | Menjadi wajib saat dikirim, kecuali produk menimpanya |
| Urutan saran | Urutan default di dalam bank |
| Rating | Nilai minimum, maksimum, opsi N/A, dan kolom catatan |
| Batas pilihan | Jumlah maksimum pada pilihan ganda |
| Fallback kosong | Nilai yang diisikan otomatis pada pilihan tunggal bila pengirim mengosongkannya |
| Opsi | Teks, nilai tersimpan, urutan, dan tanda "ada isian teks" untuk jawaban lainnya |

**Hapus** pada pertanyaan adalah hapus lunak. Pertanyaan lenyap dari bank, tetapi jawaban lama yang sudah mereferensikannya tetap bisa dibaca.

### Perilaku tiap tipe di form

| Tipe | Saat diisi | Saat dikirim jika wajib |
| --- | --- | --- |
| Rating | Angka dalam rentang, atau N/A bila diizinkan | Harus ada angka yang sah, atau N/A |
| Pilihan tunggal | Satu opsi. Opsi berisian teks membuka kotak tambahan | Harus dipilih, atau terisi fallback |
| Pilihan ganda | Beberapa opsi, dipotong pada batas maksimum | Minimal satu |
| Teks singkat / panjang | Teks bebas | Tidak boleh kosong |
| Tanggal | Tanggal `YYYY-MM-DD` | Harus tanggal sah |
| Centang | Ya atau tidak | Harus dicentang |

## List Feedback

Alamat: `/jawaban`

Daftar sampai 100 jawaban terbaru yang boleh dilihat pengguna itu. Saringan:

- kata kunci pada kode, nama, atau organisasi,
- produk,
- status: Draf, Terkirim, Ditinjau.

Setiap baris menunjukkan kode, metode (Tautan publik atau Wawancara sales), produk, responden, tanggal, dan status. Jika pengguna melihat semua feedback, nama pengumpul internal juga tampil.

### Detail jawaban

Alamat: `/jawaban/{id}`

Menampilkan identitas responden, seluruh jawaban sesuai urutan form, tautan tanda tangan atau cap, dan tombol **Unduh PDF**.

Pengguna dengan izin meninjau mendapat formulir **Tinjauan internal**:

- status Draf, Terkirim, atau Ditinjau,
- catatan internal yang tidak tampil ke responden.

Menyimpan tinjauan menulis jejak audit. Jawaban yang sudah terkirim tidak bisa diubah dari form publik. Peninjau tetap bisa membuka kembali lewat status.

Sales yang membuka detail jawaban orang lain mendapat halaman tidak ditemukan.

## Laporan

Alamat: `/laporan`

Saringan: produk, tanggal awal, tanggal akhir, dan status. Tanpa status, yang dihitung adalah selain draf.

Empat angka:

- jumlah jawaban pada saringan,
- rata-rata seluruh rating (N/A diabaikan),
- persen rating bernilai 4 atau 5,
- jumlah organisasi yang berbeda.

Di bawahnya ada grafik rata-rata per teks pertanyaan rating, dan grafik jumlah jawaban per hari.

**Unduh Excel** memakai saringan yang sama dan mengunduh `feedwise-jawaban.xlsx`. Satu jawaban bisa menjadi beberapa baris: satu baris per pertanyaan. Kolomnya: Kode, Produk, Status, Metode, Tanggal, Organisasi, Kota, Contact, Jabatan, Telepon, Bagian, Pertanyaan, Jawaban, Catatan.

## Setting

Grup Setting muncul bila pengguna punya minimal satu izin di bawahnya.

### User

Alamat: `/pengguna`

Membutuhkan izin Setting · User. Tabel memuat nama, email, peran, dan status Aktif atau Nonaktif.

Hanya yang punya izin **Role dan kelola user** (bawaan: super admin) melihat formulir pengguna baru dan dapat mengubah pengguna yang sudah ada. Isian: nama, email, peran, kata sandi, dan status aktif.

- Pengguna baru wajib punya kata sandi, minimal 8 karakter.
- Saat mengubah, kosongkan kata sandi bila tidak ingin menggantinya.
- Email tidak boleh bentrok.
- Akun yang sedang dipakai tidak bisa menonaktifkan dirinya sendiri.
- Satu pengguna memakai satu peran. Hak menu tidak dicentang di sini, melainkan pada peran itu.

### Role

Alamat: `/pengaturan/peran`

Hanya tampil bagi yang punya izin kelola user. Satu kartu per peran, terbagi **Menu** dan **Tindakan**. Centang izin yang boleh, lalu simpan.

Kartu Super admin terkunci dan tidak punya tombol simpan, karena peran itu selalu memegang seluruh izin. Menyimpan peran lain mengganti seluruh izin peran tersebut.

Contoh: agar Sales bisa membuka menu User, centang **Setting · User** pada kartu Sales lalu simpan. Itu hanya membuka daftar. Membuat atau mengubah pengguna tetap membutuhkan **Role dan kelola user**.

### Audit Log

Alamat: `/audit`

Daftar jejak tindakan internal: siapa, aksi apa, entitas apa, dan kapan. Aksi yang tercatat antara lain membuat atau mengubah produk, menugaskan pertanyaan, membuat atau mengubah pertanyaan, menyimpan draf, mengirim feedback, meninjau, membuat atau mengubah pengguna, dan mengubah hak peran. Pengisian dari tautan publik tanpa login tidak menulis audit, karena tidak ada pengguna yang menempel.

## Mengisi form publik

1. Buka `http://localhost:3000/f/{kode-produk}`.
2. Isi Data Anda dan pertanyaan. Sidebar menandai bagian yang sedang terlihat.
3. Tanda tangan digambar di kanvas. Cap diunggah sebagai gambar.
4. **Simpan draf** menyimpan isian yang belum lengkap dan membuka kembali URL bertanda `?draf=`. Simpan URL itu untuk melanjutkan. Token ini berlaku seperti kunci draf.
5. **Kirim Feedback** menolak bila contact person, telepon/email, atau pertanyaan wajib masih kosong. Pesan kesalahan muncul di atas dan halaman menggulir ke sana.
6. Setelah terkirim, halaman selesai menampilkan kode jawaban, misalnya `FBK-2026-000004`.

Draf milik seorang pengguna internal tidak bisa dilanjutkan oleh pengguna lain, kecuali peninjau. Draf yang sudah terkirim tidak bisa ditimpa dari form.

## Halaman lain

| Alamat | Fungsi |
| --- | --- |
| `/tidak-diizinkan` | Tampil bila pengguna login membuka menu yang tidak diberikan ke perannya |
| `/f/{kode}/selesai` | Konfirmasi setelah kirim, menampilkan kode jawaban |
| `/isi/{kode}` | Form pengisian internal, tanpa menu panel |
| `/produk/{id}/pratinjau` | Form jadi untuk dicek, tidak menyimpan |

Favicon dan ikon tab memakai tanda ABN (kotak biru, gelembung putih, centang hijau). Logo wordmark Feedwise tampil di header panel, halaman masuk, dan header form, dengan baris **PT. Sugih Instrumendo Abadi** di bawahnya.
