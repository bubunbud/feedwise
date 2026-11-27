# Deploy Feedwise ke Ubuntu dengan Docker

Panduan ini memasang Feedwise di server Ubuntu production. Aplikasi dan PostgreSQL berjalan sebagai kontainer. Nginx di host menerima HTTPS, lalu meneruskan permintaan ke aplikasi yang hanya membuka port di `127.0.0.1`.

Berkas yang dipakai sudah ada di proyek:

| Berkas | Fungsi |
| --- | --- |
| `Dockerfile` | Membangun image aplikasi (Node 22, Prisma, `next build`, `next start`) |
| `docker-compose.prod.yml` | Menjalankan database dan aplikasi beserta volume data |
| `.env.production` | Dibuat di server, tidak masuk Git |

`docker-compose.yml` yang lama hanya untuk Postgres pengembangan di komputer lokal. Jangan memakai berkas itu di production.

## Yang perlu disiapkan

- Ubuntu 22.04, 24.04, atau 26.04, dengan akses sudo. Aplikasi dan database berjalan di dalam kontainer, jadi versi Ubuntu hanya perlu bisa memasang Docker, Nginx, dan Certbot.
- Nama domain yang sudah mengarah ke IP server (record A).
- RAM disarankan 4 GB. Build Next.js di server 2 GB sering kehabisan memori; langkah swap ada di bawah.
- Port 22, 80, dan 443 terbuka. Port 3000 dan 5432 tidak dibuka ke internet.
- Kata sandi database dari huruf dan angka saja, tanpa `@`, `:`, `/`, atau `#`, karena nilai itu masuk ke URL koneksi.

## 1. Pasang Docker

Masuk ke server, lalu:

```bash
sudo apt update
sudo apt install -y ca-certificates curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
```

Keluar dari SSH dan masuk lagi supaya grup `docker` berlaku. Periksa:

```bash
docker version
docker compose version
```

Jika RAM server kecil, tambahkan swap sebelum build:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. Bawa kode ke server

Letakkan proyek di `/opt/feedwise`.

Jika repositori sudah punya remote:

```bash
sudo mkdir -p /opt/feedwise
sudo chown "$USER:$USER" /opt/feedwise
git clone <url-repositori> /opt/feedwise
cd /opt/feedwise
```

Jika belum ada remote, salin dari komputer pengembangan. Jangan ikutkan `node_modules`, `.next`, `storage`, dan berkas `.env`:

```powershell
scp -r E:\projects\promafeb ubuntu@IP-SERVER:/opt/feedwise
```

Di server, hapus sisa lokal bila ikut tersalin:

```bash
cd /opt/feedwise
rm -rf node_modules .next storage
rm -f .env .env.local
```

## 3. Buat rahasia production

Masih di `/opt/feedwise`:

```bash
openssl rand -base64 32
```

Salin hasilnya sebagai `AUTH_SECRET`. Lalu buat `.env.production`:

```bash
nano .env.production
```

Isi, dengan domain dan kata sandi yang sebenarnya:

```env
POSTGRES_USER=feedwise
POSTGRES_PASSWORD=ganti-dengan-kata-sandi-panjang
POSTGRES_DB=feedwise
DATABASE_URL=postgresql://feedwise:ganti-dengan-kata-sandi-panjang@db:5432/feedwise?schema=public
AUTH_SECRET=hasil-openssl-rand
AUTH_URL=https://feedwise.perusahaan.com
AUTH_TRUST_HOST=true
```

`DATABASE_URL` memakai host `db`, yaitu nama layanan Postgres di jaringan Docker, bukan `localhost`. `AUTH_URL` adalah alamat publik yang dibuka pengguna, termasuk `https://`, tanpa garis miring di akhir.

Batasi isi berkas ini:

```bash
chmod 600 .env.production
```

Semua perintah Compose di bawah memakai berkas itu:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml <perintah>
```

## 4. Bangun image dan siapkan database

```bash
cd /opt/feedwise
docker compose --env-file .env.production -f docker-compose.prod.yml build
docker compose --env-file .env.production -f docker-compose.prod.yml up -d db
```

Tunggu sampai database sehat:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

Kolom status `db` harus `healthy`. Setelah itu selaraskan tabel. Proyek ini tidak memakai folder migrasi; skema didorong dari `prisma/schema.prisma`:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm app npx prisma db push
```

## 5. Isi akun pertama, sekali saja

Tanpa pengguna, tidak ada yang bisa masuk. Seed membuat empat akun demo, pertanyaan contoh, dan produk `ABN-PRO-50`.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm app npm run db:seed
```

Jalankan perintah ini hanya pada database kosong. Menjalankannya lagi mengembalikan kata sandi akun demo dan menyusun ulang pertanyaan `ABN-PRO-50`. Jawaban yang sudah tersimpan tidak dihapus, tetapi susunan form produk contoh kembali ke bawaan.

Akun awal memakai kata sandi `Promafeb#2026`:

| Peran | Email |
| --- | --- |
| Super admin | `superadmin@abn.test` |
| Admin | `admin@abn.test` |
| Sales | `sales@abn.test` |
| Pembaca | `pembaca@abn.test` |

Ganti keempat kata sandi itu setelah HTTPS hidup, lewat **Setting · User**, sebelum server dipakai orang lain.

## 6. Jalankan aplikasi

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

Aplikasi mendengarkan di komputer server saja, pada port 3000:

```bash
curl -I http://127.0.0.1:3000/masuk
```

Balasan `200` atau `307` berarti kontainer aplikasi sudah menjawab. Dari internet, port ini belum boleh terbuka.

Log bila ada masalah:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f app
```

## 7. Pasang Nginx dan sertifikat HTTPS

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo nano /etc/nginx/sites-available/feedwise
```

Ganti `feedwise.perusahaan.com` dengan domain di `AUTH_URL`:

```nginx
server {
    listen 80;
    server_name feedwise.perusahaan.com;

    client_max_body_size 8m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

`client_max_body_size 8m` memberi ruang untuk tanda tangan dan cap. Batas aplikasi sendiri 4 MB.

Aktifkan situs dan minta sertifikat:

```bash
sudo ln -s /etc/nginx/sites-available/feedwise /etc/nginx/sites-enabled/feedwise
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d feedwise.perusahaan.com
```

Certbot mengubah situs yang sama agar memakai HTTPS dan memperbarui sertifikat secara otomatis.

Firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

Jangan menambahkan aturan untuk port 3000 atau 5432.

## 8. Periksa hasilnya

1. Buka `https://feedwise.perusahaan.com/`. Portal produk tampil tanpa login. Gembok sertifikat harus valid, dan ikon tab adalah tanda ABN.
2. Masuk lewat `https://feedwise.perusahaan.com/masuk` sebagai `superadmin@abn.test`, lalu ganti kata sandi di **Setting · User**. Setelah masuk, Dashboard ada di `/dasbor`.
3. Buka form publik `https://feedwise.perusahaan.com/f/ABN-PRO-50`.
4. Simpan sebuah draf, kirim satu jawaban percobaan, lalu buka jawaban itu di **List Feedback**.
5. Unduh PDF jawaban dan Excel di **Laporan**.
6. Unggah gambar produk, muat ulang halaman, dan pastikan gambar masih ada. Berkas itu tersimpan di volume `feedwise_storage`, bukan di dalam image.

## 9. Memperbarui versi

Di server, setelah kode baru sudah ada di `/opt/feedwise`:

```bash
cd /opt/feedwise
git pull
docker compose --env-file .env.production -f docker-compose.prod.yml build app
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm app npx prisma db push
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

`db push` menyesuaikan tabel dengan `prisma/schema.prisma`. Jika suatu perubahan menghapus kolom, data di kolom itu ikut hilang. Baca beda skema sebelum menjalankannya pada database yang sudah berisi jawaban sungguhan.

Jangan menjalankan `npm run db:seed` pada pembaruan rutin.

## 10. Cadangan

Database dan gambar adalah dua volume terpisah. Cadangkan keduanya.

```bash
mkdir -p /opt/feedwise/cadangan
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T db \
  pg_dump -U feedwise feedwise > /opt/feedwise/cadangan/feedwise-$(date +%F).sql
docker run --rm \
  -v feedwise_storage:/data:ro \
  -v /opt/feedwise/cadangan:/cadangan \
  alpine tar czf /cadangan/storage-$(date +%F).tgz -C /data .
```

Volume database bernama `feedwise_pg`, volume gambar bernama `feedwise_storage`. Namanya dikunci di `docker-compose.prod.yml`.

Simpan berkas cadangan di luar server. Untuk mengembalikan database ke server kosong:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T db \
  psql -U feedwise feedwise < /opt/feedwise/cadangan/feedwise-TANGGAL.sql
```

## Jika build atau aplikasi gagal

| Gejala | Yang dicek |
| --- | --- |
| Build berhenti dengan `Killed` | RAM habis. Pasang swap di langkah 1, lalu build lagi. |
| `prisma db push` tidak menemukan host `db` | Perintah dijalankan di luar Compose. Pakai `docker compose ... run`, bukan `npx` langsung di host. |
| Login berputar kembali ke `/masuk` | `AUTH_URL` tidak sama dengan domain yang dibuka, atau Nginx tidak mengirim `X-Forwarded-Proto`. |
| Gambar produk hilang setelah build ulang | Volume `feedwise_storage` tidak terpasang. Jangan menghapus volume itu saat `docker compose down`. |
| Form publik 404 | Produk nonaktif, terarsip, atau kodenya salah. |

Perintah yang aman untuk menghentikan layanan tanpa menghapus data:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml stop
```

`docker compose down -v` menghapus volume database dan gambar. Jangan dipakai di production.
