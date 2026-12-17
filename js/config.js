/**
 * KONFIGURASI UTAMA OMAH BACA SPENSAGO (GITHUB PAGES PWA)
 * -----------------------------------------------------------------------------
 * GAS_API_URL sudah tertanam langsung agar Siswa, Guru/TU, Petugas, dan
 * pengunjung dapat langsung memakai aplikasi tanpa pengaturan manual.
 * Saat merilis pembaruan aplikasi, naikkan APP_VERSION & CACHE_NAME di sw.js.
 */
window.OB_CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbxuLEvjzGSDJ2gKtn6uanUOjo9Zrhl0h1OGwaqVEIozI7ClmV2AmmsmziIXC0kXNT9E/exec',
  APP_VERSION: '2.5.0',
  APP_UPDATE_NOTE: 'Penambahan tombol Tambah Agenda langsung dari klik tanggal Kalender lengkap saran template cepat, Kotak Saran (khusus akun Guru/TU & Siswa), Bagikan Pengumuman ke WhatsApp, dan Cetak Rekap Agenda Bulanan.',
  APP_NAME: 'Omah Baca Spensago',
  SCHOOL_NAME: 'SMP Negeri 1 Gondang',
  DISTRICT: 'Kec. Gondang, Kab. Mojokerto, Jawa Timur',
  SLOGAN: 'Kreatif · Inovatif · Tanggap · Aktif',
  EMAIL: 'perpussmpn1gondangmojokerto@gmail.com',
  WA_NUMBER: '628132530912',
  WA_DISPLAY: '0813-2530-912',
  INSTAGRAM_URL: 'https://www.instagram.com/perpussmpn1gondang.mojokerto',
  TIKTOK_URL: 'https://www.tiktok.com/@smpn.1.gondang.be',
  TIKTOK_HANDLE: '@smpn.1.gondang.be',
  YOUTUBE_URL: 'https://www.youtube.com/channel/UChShd5-GylOjw41yAbh4jMQ',
  MAPS_URL: 'https://www.google.com/maps/search/SMP+Negeri+1+Gondang+Mojokerto',
  CACHE_TTL_MS: 180000
};
