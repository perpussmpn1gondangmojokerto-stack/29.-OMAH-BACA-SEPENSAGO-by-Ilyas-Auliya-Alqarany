# Omah Baca Spensago — Portal PWA GitHub Pages

Folder `github/` ini berisi seluruh antarmuka web modern (PWA) **Omah Baca Spensago** yang siap diunggah ke repositori GitHub dan dijalankan via **GitHub Pages** agar dapat diinstal di semua perangkat (**HP Android, iPhone/iPad iOS, Tablet, Laptop, dan PC**).

## Langkah 1 — URL Backend Google Apps Script (Sudah Tertanam)
Tautan Web App Google Apps Script (`GAS_API_URL`) sudah tertanam di dalam [`js/config.js`](js/config.js), sehingga Siswa, Guru/TU, Petugas, maupun pengunjung langsung terhubung tanpa pengaturan tambahan.
*(Catatan admin: jika suatu saat membuat deployment GAS Web App baru, cukup perbarui `GAS_API_URL` serta naikkan `APP_VERSION` di `js/config.js` dan `CACHE_NAME` di `sw.js` agar perangkat pengguna otomatis menampilkan notifikasi pembaruan aplikasi.)*

## Langkah 2 — Upload ke GitHub & Aktifkan GitHub Pages
1. Buat repositori baru di [GitHub](https://github.com/new) (misal: `omah-baca-spensago`, set **Public**).
2. Unggah seluruh isi folder `github/` ini (**bukan** folder induknya, melainkan file `index.html`, `manifest.webmanifest`, `sw.js`, folder `css/`, `js/`, `assets/` tepat di root repo).
3. Di repositori GitHub, buka **Settings &rarr; Pages**.
4. Pada bagian **Build and deployment &rarr; Source**, pilih **Deploy from a branch**, pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu 1–2 menit hingga muncul alamat situs resmi Anda, misalnya:
   `https://<username-github>.github.io/omah-baca-spensago/`
6. Salin alamat tersebut dan masukkan ke sheet `Config` baris `APP_URL` di Google Sheets (atau lewat menu **Area Petugas &rarr; Pengaturan &amp; Log**).

## Cara Instal Multi-Device
- **HP Android & Tablet Android (Chrome):** Buka URL GitHub Pages &rarr; klik tombol **Pasang Aplikasi** yang muncul otomatis (atau menu titik tiga Chrome &rarr; *Install app*).
- **iPhone & iPad (Safari iOS/iPadOS):** Buka URL GitHub Pages di **Safari** &rarr; ketuk tombol **Share (Bagikan)** &rarr; pilih **Add to Home Screen (Tambahkan ke Layar Utama)**.
- **Laptop & PC (Windows / macOS — Chrome / Edge):** Buka URL GitHub Pages &rarr; klik ikon **Install** di sebelah kanan kotak alamat browser (atau klik tombol **Pasang** di header aplikasi).
