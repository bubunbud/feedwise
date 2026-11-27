# Memperbarui Feedwise di server production

Dokumen ini untuk server yang sudah berjalan, bukan untuk pemasangan pertama. Pemasangan pertama ada di [Deploy](deploy.md). Server production yang dipakai sekarang berbeda dari contoh di panduan pasang: Compose-nya `docker-compose.yml`, rahasianya `.env`, dan layanan aplikasinya bernama `feedwise`.

| | |
| --- | --- |
| Server | `192.168.10.40` |
| Pengguna SSH | `superadmin` |
| Folder | `/opt/feedwise` |
| Compose | `docker-compose.yml` |
| Rahasia | `.env` |
| Layanan aplikasi | `feedwise` |
| Kontainer database | `promafeb-db` |
| Pengguna / database | `promafeb` / `promafeb` |

Menyalin berkas saja belum membuat server sama dengan komputer pengembangan. Aplikasi yang berjalan memakai hasil kompilasi di dalam image Docker. Berkas sumber harus sampai di server, image dibangun ulang, lalu kontainer aplikasi diganti.

## Yang disalin

Dari komputer pengembangan ke server:

- `src`, `prisma`, `public`
- `package.json` dan `package-lock.json` (keduanya bersama-sama)
- `Dockerfile`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`

`package-lock.json` harus selaras dengan `package.json`. Kalau tidak, `npm ci` di dalam Docker gagal. Gejala yang sudah terjadi: kunci paket `effect` 3.21.0 tidak memenuhi `effect` 4.1.5.

## Yang tidak ditimpa

- `.env` di server. Isinya kata sandi database dan rahasia login production.
- `docker-compose.yml` di server. Berkas bernama sama di komputer pengembangan hanya menjalankan Postgres lokal.
- Folder `storage` dan isi database. Di situlah gambar produk, tanda tangan, cap, dan jawaban yang sudah masuk.

Jangan menjalankan `npm run db:seed` di production. Perintah itu mengisi ulang data contoh. Jangan menjalankan `docker compose down -v`. Perintah itu menghapus volume database dan berkas unggahan.

## Cadangan sebelum memperbarui

```bash
docker exec promafeb-db pg_dump -U promafeb --no-owner --no-acl promafeb > /opt/feedwise/cadangan/feedwise-$(date +%F).sql
ls -lh /opt/feedwise/cadangan
```

Berkas hasilnya harus lebih besar dari 0 byte. `docker exec` tidak memakai flag `-T`; flag itu hanya ada pada `docker compose exec`.

## Membawa kode ke server

Di PowerShell, dari komputer pengembangan:

```powershell
ssh superadmin@192.168.10.40 "mkdir -p /tmp/feedwise-baru"
scp -r E:\projects\promafeb\src E:\projects\promafeb\prisma E:\projects\promafeb\public superadmin@192.168.10.40:/tmp/feedwise-baru/
scp E:\projects\promafeb\package.json E:\projects\promafeb\package-lock.json E:\projects\promafeb\Dockerfile E:\projects\promafeb\next.config.ts E:\projects\promafeb\tsconfig.json E:\projects\promafeb\eslint.config.mjs superadmin@192.168.10.40:/tmp/feedwise-baru/
```

Di server:

```bash
sudo cp -a /tmp/feedwise-baru/src/. /opt/feedwise/src/
sudo cp -a /tmp/feedwise-baru/prisma/. /opt/feedwise/prisma/
sudo cp -a /tmp/feedwise-baru/public/. /opt/feedwise/public/
sudo cp /tmp/feedwise-baru/package.json /tmp/feedwise-baru/package-lock.json /tmp/feedwise-baru/Dockerfile /tmp/feedwise-baru/next.config.ts /tmp/feedwise-baru/tsconfig.json /tmp/feedwise-baru/eslint.config.mjs /opt/feedwise/
```

## Membangun dan menjalankan

```bash
cd /opt/feedwise
docker compose --env-file .env -f docker-compose.yml build feedwise
docker compose --env-file .env -f docker-compose.yml up -d
curl -I http://127.0.0.1:3000/
```

`build` mengompilasi kode baru. `up -d` mengganti kontainer aplikasi dengan image itu. Kontainer `promafeb-db` tetap hidup. Balasan `200` atau `307` berarti aplikasi sudah menjawab.

Skema database tidak berubah pada pembaruan yang hanya menyentuh tampilan, label, atau PDF. `prisma db push` tidak perlu dijalankan.

Kalau `prisma/schema.prisma` berubah, setelah `build` dan sebelum `up -d`:

```bash
docker compose --env-file .env -f docker-compose.yml run --rm feedwise npx prisma db push
```

Perintah itu menyesuaikan tabel. Kalau suatu perubahan menghapus kolom, data di kolom itu ikut hilang.

## Yang tetap milik server

Production mengikuti proyek pengembangan pada kode dan tampilannya. Data jawaban, pengguna, hak akses, dan berkas unggahan tetap milik server production.
