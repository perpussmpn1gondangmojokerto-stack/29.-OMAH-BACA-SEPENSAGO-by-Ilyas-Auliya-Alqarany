/**
 * Aplikasi Utama Omah Baca Spensago (PWA Multi-Device)
 * Standar: ZettBOT Engine — Tanpa nested template literals, tanpa data dummy tiruan,
 * backend search/pagination, dan client-side in-memory caching.
 */
window.OB_APP = (function () {
  var _publicConfig = { authSiswaMode: 'NIS_TINGKAT', autoAktifPendaftar: 'TIDAK', hariPinjam: 5 };
  var _studentDashData = null;
  var _adminDashData = null;
  var _previewCardMember = null;
  var _previewCatalogBook = null;
  var _opacViewMode = 'card';
  var _lastOpacBooks = [];
  var _adminNotifTimer = null;
  var _prevPendingLoanCount = null;
  var _prevPendingMemberCount = null;
  var _cachedBerita = [];
  var _cachedAgenda = [];
  var _adminAgendaList = [];
  var _pendingQuickAgendaDate = '';
  var _pendingOpenSaran = false;
  var _pendingSaranDate = '';
  var _lastSaranSentAt = 0;
  var _restorePreviewState = null;
  var _toastQueue = [];
  var _toastTimer = null;
  var _toastActionCb = null;
  var _todayInit = new Date();
  var _calYear = _todayInit.getFullYear();
  var _calMonth = _todayInit.getMonth();
  var _calSelectedDate = formatIsoDateLocal(_todayInit);
  var _admLists = { siswa: [], guru: [] };
  var _excelParsedRows = [];
  var _guruParsedRows = [];
  var _digTimer = null;
  var _opacTimer = null;
  var _digPage = 1;
  var _opacPage = 1;
  var _adminPinjamPage = 1;
  var _adminAnggotaPage = 1;
  var _adminGuruPage = 1;
  var _adminKatalogPage = 1;

  var FAQ_ITEMS = [
    ['Apa perbedaan Portal Baca Online dan Katalog OPAC?', 'Portal Baca Online dapat diakses langsung oleh siapa saja tanpa login untuk membaca e-book dan sumber belajar resmi. Katalog OPAC koleksi cetak, Kartu Anggota Digital, Favorit, Booking, dan Usulan khusus untuk Siswa serta Guru/TU terdaftar SMPN 1 Gondang.'],
    ['Bagaimana cara masuk Siswa dan Guru/TU?', 'Siswa masuk lewat tab Siswa menggunakan NIS + Tingkat Kelas (Kelas 7 / 8 / 9). Guru & TU masuk lewat tab Guru / TU memakai NIP + 4 angka terakhir NIP (atau Nama Lengkap + password 1234 bagi yang tidak punya NIP). Guru/TU bisa mengubah password kapan saja di dashboard akunnya.'],
    ['Bagaimana jika NIS atau data Guru belum terdaftar di Excel?', 'Pilih tab Daftar Baru pada jendela login, pilih jenis keanggotaan (Siswa atau Guru/TU), isi data diri lalu tunggu persetujuan petugas perpustakaan.'],
    ['Bagaimana cara memasang aplikasi di HP Android, iOS, Tablet, atau Laptop?', 'Di Android/Laptop (Chrome atau Edge), klik tombol Pasang Aplikasi yang muncul di bagian atas. Di iPhone atau iPad (Safari), ketuk ikon Bagikan (Share) lalu pilih Tambahkan ke Layar Utama (Add to Home Screen).'],
    ['Berapa batas jumlah buku dan lama peminjaman untuk Siswa dan Guru?', 'Ketentuan keanggotaan Siswa dan Guru sama: maksimal meminjam 2 buku cetak dengan durasi pinjam sesuai pengaturan perpustakaan (2-6 hari) dan dapat diperpanjang 1 kali melalui petugas.']
  ];

  var BOT_ANSWERS = {
    'Cara masuk siswa & guru': 'Siswa masuk pakai NIS + Tingkat (Kelas 7/8/9). Guru/TU masuk pakai NIP + 4 angka terakhir NIP (atau Nama + 1234 jika tanpa NIP).',
    'Baca online gratis': 'Buka menu Baca Online di beranda untuk langsung mengakses koleksi e-book tanpa wajib login.',
    'Cara pasang di HP/Laptop': 'Gunakan tombol Pasang Aplikasi di header (Android/Laptop) atau menu Bagikan -> Add to Home Screen di Safari iPhone/iPad.',
    'Jam layanan': 'Sirkulasi buku cetak buka Senin-Kamis 07.00-14.00 WIB dan Jumat 07.00-11.00 WIB. Portal Baca Online aktif 24 jam.'
  };

  var CAL_MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var CAL_DAYS_FULL_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  var AGENDA_TEMPLATES = [
    {
      label: 'Rapat Guru / TU',
      kategori: 'Pengumuman',
      sasaran: 'Guru',
      prioritas: 'Penting',
      waktu: '08.00–09.30 WIB · Ruang Guru / Perpus',
      judul: 'Rapat Koordinasi Literasi Dewan Guru & TU',
      ringkas: 'Mohon kehadiran Bapak/Ibu Guru dan Tenaga Kependidikan terkait koordinasi program literasi sekolah dan pemanfaatan koleksi baca.'
    },
    {
      label: 'Gerakan Literasi',
      kategori: 'Agenda',
      sasaran: 'Siswa',
      prioritas: 'Normal',
      waktu: '07.00–07.15 WIB · Kelas Masing-masing',
      judul: 'Gerakan 15 Menit Membaca & Resume Harian',
      ringkas: 'Seluruh siswa Kelas 7, 8, dan 9 diharapkan menyiapkan buku bacaan nonpelajaran atau mengakses Portal Baca Online sebelum jam pertama.'
    },
    {
      label: 'Batas Kembali Buku',
      kategori: 'Pengumuman',
      sasaran: 'Siswa',
      prioritas: 'Penting',
      waktu: 'Jam Sirkulasi · Meja Perpustakaan',
      judul: 'Pengingat Pengembalian & Perpanjangan Buku',
      ringkas: 'Bagi siswa dan guru yang masa pinjam bukunya mendekati jatuh tempo, silakan kembalikan atau perpanjang di meja sirkulasi perpustakaan.'
    },
    {
      label: 'Lomba / Karya',
      kategori: 'Lomba',
      sasaran: 'Siswa',
      prioritas: 'Normal',
      waktu: 'Batas Pengumpulan 14.00 WIB',
      judul: 'Pengumpulan Karya & Resensi Buku Siswa',
      ringkas: 'Kirimkan resensi, puisi, atau cerpen terbaikmu melalui menu Kirim Karya di Akun Anggota Omah Baca Spensago.'
    },
    {
      label: 'Layanan Khusus / Tutup',
      kategori: 'Layanan',
      sasaran: 'Semua',
      prioritas: 'Penting',
      waktu: 'Seharian · Portal Baca Online 24 Jam',
      judul: 'Pemberitahuan Jadwal Layanan Perpustakaan Fisik',
      ringkas: 'Layanan sirkulasi tatap muka dialihkan sementara karena kegiatan sekolah/inventarisasi. Portal Baca Online tetap aktif diakses 24 jam.'
    }
  ];

  function formatIsoDateLocal(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return y + '-' + m + '-' + day;
  }

  function addDaysIsoLocal(isoDate, deltaDays) {
    var parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return '';
    var dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10) + deltaDays);
    if (isNaN(dt.getTime())) return '';
    return formatIsoDateLocal(dt);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderNextToast() {
    var el = $('toast');
    if (!el) return;
    if (!_toastQueue.length) {
      el.classList.remove('show', 'is-agenda');
      _toastActionCb = null;
      return;
    }
    var item = _toastQueue.shift();
    var bodyEl = $('toastBody');
    var actEl = $('toastActions');
    if (bodyEl) {
      bodyEl.textContent = String(item.msg || '');
    } else {
      el.textContent = String(item.msg || '');
    }
    el.classList.toggle('is-agenda', !!item.isAgenda);
    _toastActionCb = typeof item.onAction === 'function' ? item.onAction : null;
    if (actEl) {
      if (item.actionLabel || item.isAgenda) {
        var btns = '';
        if (item.actionLabel && _toastActionCb) {
          btns += '<button class="toast-btn" type="button" onclick="OB_APP.runToastAction()">' + esc(item.actionLabel) + '</button>';
        }
        btns += '<button class="toast-close" type="button" onclick="OB_APP.dismissToast()" aria-label="Tutup">&times;</button>';
        actEl.innerHTML = btns;
        actEl.classList.remove('hide');
      } else {
        actEl.innerHTML = '';
        actEl.classList.add('hide');
      }
    }
    el.classList.add('show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () {
      renderNextToast();
    }, item.duration || (item.isAgenda ? 6500 : 3800));
  }

  function dismissToast() {
    clearTimeout(_toastTimer);
    renderNextToast();
  }

  function runToastAction() {
    var cb = _toastActionCb;
    dismissToast();
    if (typeof cb === 'function') cb();
  }

  function toast(msg, opts) {
    var el = $('toast');
    if (!el) return;
    opts = opts || {};
    var txt = String(msg || '');
    if (!txt) return;
    var isShown = el.classList.contains('show');
    var curText = $('toastBody') ? $('toastBody').textContent : el.textContent;
    if (isShown && curText === txt && !opts.force) return;
    var entry = {
      msg: txt,
      isAgenda: !!opts.isAgenda,
      duration: opts.duration || 0,
      actionLabel: opts.actionLabel || '',
      onAction: opts.onAction || null
    };
    if (opts.queue && isShown) {
      if (_toastQueue.length >= 4) _toastQueue.shift();
      _toastQueue.push(entry);
      return;
    }
    clearTimeout(_toastTimer);
    _toastQueue = [entry];
    renderNextToast();
  }

  function iconSvg(name, size) {
    var s = size || 16;
    var p = 'width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    if (name === 'book') return '<svg ' + p + '><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>';
    if (name === 'globe') return '<svg ' + p + '><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
    if (name === 'heart') return '<svg ' + p + '><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    if (name === 'heart-fill') return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    if (name === 'external') return '<svg ' + p + '><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
    if (name === 'bookmark') return '<svg ' + p + '><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
    if (name === 'upload') return '<svg ' + p + '><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
    if (name === 'chevron') return '<svg ' + p + '><polyline points="6 9 12 15 18 9"/></svg>';
    if (name === 'calendar') return '<svg ' + p + '><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
    if (name === 'bell') return '<svg ' + p + '><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
    return '';
  }

  // === TEMA & NAVIGASI ===

  function initTheme() {
    var saved = '';
    try { saved = localStorage.getItem('ob_theme') || ''; } catch (e) {}
    if (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      saved = 'dark';
    }
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  var ICON_SUN_SVG = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
  var ICON_MOON_SVG = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';

  function syncThemeStudioUI(mode) {
    var isDark = mode === 'dark';
    var hBtn = $('btnThemeToggle');
    if (hBtn) hBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    var cBtn = $('btnThemeCardToggle');
    if (cBtn) cBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    var cIcon = $('themeCardIcon');
    if (cIcon) cIcon.innerHTML = isDark ? ICON_MOON_SVG : ICON_SUN_SVG;
    var cLabel = $('themeCardModeLabel');
    if (cLabel) cLabel.textContent = isDark ? 'Mode Gelap Malam' : 'Mode Terang Siang';
    if ($('themeTokenBg')) $('themeTokenBg').textContent = isDark ? '#0B1324 · Malam' : '#F8FAFC · Siang';
    if ($('themeTokenTx')) $('themeTokenTx').textContent = isDark ? '#F1F5F9 · Cerah' : '#0F172A · Tegas';
    if ($('themeTokenBd')) $('themeTokenBd').textContent = isDark ? '#1E293B · Halus' : '#E2E8F0 · Lembut';
    if ($('themeTokenContrast')) $('themeTokenContrast').textContent = isDark ? 'Nyaman (Mode Malam)' : 'Tinggi (Mode Siang)';
  }

  function applyTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem('ob_theme', mode); } catch (e) {}
    var ic = $('iconTheme');
    if (ic) {
      ic.innerHTML = mode === 'dark' ? ICON_SUN_SVG : ICON_MOON_SVG;
    }
    syncThemeStudioUI(mode);
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  function extractAvatarInitials(fullName) {
    var base = String(fullName || '').split(',')[0].replace(/\s+/g, ' ').trim();
    if (!base) return 'OB';
    var parts = base.split(' ');
    var chars = '';
    for (var i = 0; i < parts.length && chars.length < 2; i++) {
      var clean = parts[i].replace(/^[^A-Za-z0-9\u00C0-\u024F]+/, '');
      if (clean) chars += clean.charAt(0).toUpperCase();
    }
    return chars || 'OB';
  }

  function updateAvatarGeneratorStudio() {
    var input = $('avatarGenInput');
    var badge = $('avatarGenBadge');
    if (!input || !badge) return;
    var rawName = (input.value || '').replace(/\s+/g, ' ').trim();
    var initials = extractAvatarInitials(rawName);
    var hasText = rawName.length > 0;
    var finalCode = hasText ? initials : 'OB';
    badge.textContent = finalCode;
    if ($('avatarGenNamePreview')) {
      $('avatarGenNamePreview').textContent = hasText ? rawName : 'Belum ada nama diketik';
    }
    if ($('avatarGenCountTag')) {
      $('avatarGenCountTag').textContent = hasText
        ? (finalCode.length + ' Huruf Inisial')
        : 'Siap Input';
    }
    if ($('avatarGenMeta')) {
      $('avatarGenMeta').textContent = hasText
        ? ('Inisial otomatis: ' + finalCode + ' · Siap dipakai di kartu anggota')
        : 'Ketik nama lengkap untuk melihat ekstraksi inisial otomatis';
    }
  }

  function syncRegAvatarPreviews() {
    if ($('regSiswaAvatarBadge') && $('regNama')) {
      $('regSiswaAvatarBadge').textContent = extractAvatarInitials($('regNama').value);
    }
    if ($('regGuruAvatarBadge') && $('regGuruNama')) {
      $('regGuruAvatarBadge').textContent = extractAvatarInitials($('regGuruNama').value);
    }
  }

  function initAvatarGenerator() {
    var studioInput = $('avatarGenInput');
    if (studioInput && !studioInput.getAttribute('data-avatar-bound')) {
      studioInput.setAttribute('data-avatar-bound', '1');
      studioInput.addEventListener('input', updateAvatarGeneratorStudio);
    }
    var regNama = $('regNama');
    if (regNama && !regNama.getAttribute('data-avatar-bound')) {
      regNama.setAttribute('data-avatar-bound', '1');
      regNama.addEventListener('input', syncRegAvatarPreviews);
    }
    var regGuruNama = $('regGuruNama');
    if (regGuruNama && !regGuruNama.getAttribute('data-avatar-bound')) {
      regGuruNama.setAttribute('data-avatar-bound', '1');
      regGuruNama.addEventListener('input', syncRegAvatarPreviews);
    }
    updateAvatarGeneratorStudio();
    syncRegAvatarPreviews();
  }

  function toggleDrawer(open) {
    var el = $('overflowDrawer');
    if (el) el.classList.toggle('open', !!open);
  }

  function setActiveDeckMenu(keyOrEl) {
    var btns = document.querySelectorAll('.deck-menu-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
    if (!keyOrEl) return;
    if (typeof keyOrEl === 'string') {
      var match = document.querySelector('.deck-menu-btn[data-deck="' + keyOrEl + '"]');
      if (match) match.classList.add('active');
    } else if (keyOrEl.classList) {
      keyOrEl.classList.add('active');
    }
  }

  function jumpToAgendaSection(btnEl) {
    setActiveDeckMenu(btnEl || 'agenda');
    var homeDash = $('homeAgendaDash');
    if (homeDash && !homeDash.classList.contains('hide')) {
      homeDash.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var calEl = $('calendarSection');
    if (calEl) {
      calEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navTo('karya', null, 'agenda');
  }

  function navTo(sectionId, btnEl, deckKey) {
    if (btnEl && btnEl.classList && btnEl.classList.contains('bottom-nav-item')) {
      document.querySelectorAll('.bottom-nav-item').forEach(function (b) { b.classList.remove('active'); });
      btnEl.classList.add('active');
    }
    setActiveDeckMenu(deckKey || sectionId);
    var target = $(sectionId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function goToMemberOrAuth(btnEl) {
    if (window.OB_AUTH.isMember()) {
      navTo('akun', btnEl);
      return;
    }
    if (window.OB_AUTH.isAdmin()) {
      navTo('petugas', btnEl);
      return;
    }
    openAuthModal('siswa');
  }

  // === PWA MULTI-DEVICE INSTALL ===

  function updateInstallUi(st) {
    var show = !st.installed && (st.promptReady || st.ios);
    var dismissed = false;
    try { dismissed = sessionStorage.getItem('ob_install_dismissed') === '1'; } catch (e) {}

    $('btnInstallTop').classList.toggle('hide', !show);
    $('heroBtnInstall').classList.toggle('hide', !show);
    $('drawerInstallBtn').classList.toggle('hide', !show);
    $('installBanner').classList.toggle('hide', !show || dismissed);

    if (st.ios && $('installBannerText')) {
      $('installBannerText').textContent = 'Pengguna iPhone/iPad: Ketuk Pasang Aplikasi untuk panduan 3 langkah memasang ke Layar Utama Safari.';
    }
  }

  function handleInstallClick() {
    var st = window.OB_PWA.getStatus();
    if (st.promptReady) {
      window.OB_PWA.triggerInstall().then(function (ok) {
        if (ok) toast('Aplikasi berhasil dipasang di perangkat Anda.');
      });
      return;
    }
    if (st.ios) {
      $('iosInstallModal').classList.add('open');
      return;
    }
    toast('Gunakan menu browser -> Install App / Tambahkan ke Layar Utama.');
  }

  function dismissInstallBanner() {
    try { sessionStorage.setItem('ob_install_dismissed', '1'); } catch (e) {}
    $('installBanner').classList.add('hide');
  }

  // === NOTIFIKASI PEMBARUAN APLIKASI ===

  function showUpdateAvailableBanner(info) {
    var banner = $('appUpdateBanner');
    if (!banner) return;
    if (info && info.version) {
      if ($('appUpdateTitle')) $('appUpdateTitle').textContent = 'Pembaruan Tersedia (v' + info.version + ')!';
      if ($('appUpdateDesc')) $('appUpdateDesc').textContent = info.note || 'Versi terbaru Omah Baca Spensago siap digunakan. Muat ulang sekarang agar fitur terbaru aktif.';
    }
    banner.classList.remove('hide');
    toast('Pembaruan aplikasi tersedia! Klik "Perbarui Sekarang".');
  }

  function dismissUpdateBanner() {
    if ($('appUpdateBanner')) $('appUpdateBanner').classList.add('hide');
  }

  function applyAppUpdate() {
    var btn = $('btnApplyUpdate');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Memuat ulang...';
    }
    if (window.OB_PWA && typeof window.OB_PWA.applyUpdate === 'function') {
      window.OB_PWA.applyUpdate();
    } else {
      window.location.reload();
    }
  }

  function checkAppUpdates(manual) {
    if (!window.OB_PWA || typeof window.OB_PWA.checkForUpdates !== 'function') {
      if (manual) toast('Pemeriksaan pembaruan tidak didukung di peramban ini.');
      return;
    }
    if (manual) toast('Memeriksa pembaruan aplikasi...');
    window.OB_PWA.checkForUpdates(!!manual).then(function (found) {
      if (manual && !found) {
        var ver = (window.OB_CONFIG && window.OB_CONFIG.APP_VERSION) || '';
        toast('Omah Baca Spensago sudah versi terbaru' + (ver ? ' (v' + ver + ')' : '') + '.');
      }
    });
  }

  function checkPostUpdateNotice() {
    var curVer = String((window.OB_CONFIG && window.OB_CONFIG.APP_VERSION) || '').trim();
    if (!curVer) return;
    if ($('appVersionFooter')) $('appVersionFooter').textContent = 'v' + curVer;
    if ($('drawerVersionBadge')) $('drawerVersionBadge').textContent = 'v' + curVer;
    try {
      var prevVer = localStorage.getItem('ob_seen_app_version') || '';
      var hadPrior = !!(prevVer || localStorage.getItem('ob_theme') || localStorage.getItem('ob_session') || localStorage.getItem('ob_admin_token'));
      if (hadPrior && prevVer !== curVer) {
        if ($('appUpdatedTitle')) $('appUpdatedTitle').textContent = 'Aplikasi Baru Diperbarui ke v' + curVer;
        if ($('appUpdatedNote')) $('appUpdatedNote').textContent = (window.OB_CONFIG && window.OB_CONFIG.APP_UPDATE_NOTE) || 'Fitur dan perbaikan terbaru telah aktif di perangkat Anda.';
        if ($('appUpdatedBanner')) $('appUpdatedBanner').classList.remove('hide');
        toast('Aplikasi diperbarui ke versi v' + curVer + '.');
      }
      localStorage.setItem('ob_seen_app_version', curVer);
    } catch (e) {}
  }

  function dismissUpdatedNotice() {
    if ($('appUpdatedBanner')) $('appUpdatedBanner').classList.add('hide');
  }

  // === CONFIG BANNER ===

  function checkApiBanner() {
    var configured = window.OB_API.isConfigured();
    $('apiSetupBanner').classList.toggle('hide', configured);
    if (!configured && $('quickApiInput')) {
      $('quickApiInput').value = window.OB_API.getApiUrl();
    }
  }

  function saveQuickApiUrl() {
    var val = ($('quickApiInput').value || '').trim();
    if (val.indexOf('https://script.google.com/') !== 0 || val.indexOf('/exec') === -1) {
      toast('Masukkan URL Web App GAS yang valid (berawalan https://script.google.com/ dan berakhiran /exec).');
      return;
    }
    window.OB_API.setOverrideApiUrl(val);
    checkApiBanner();
    toast('URL API tersimpan di browser ini. Menghubungkan...');
    bootData();
  }

  // === SINKRONISASI STATUS UI LOGIN ===

  function syncAuthUi() {
    var user = window.OB_AUTH.getUser();
    var logged = window.OB_AUTH.isLoggedIn();
    var isSiswa = window.OB_AUTH.isSiswa();
    var isGuru = window.OB_AUTH.isGuru();
    var isMember = window.OB_AUTH.isMember();
    var isAdmin = window.OB_AUTH.isAdmin();

    if (isGuru) {
      $('headerAuthLabel').textContent = 'Guru: ' + user.nama.split(' ')[0];
      $('bottomAuthLabel').textContent = 'Kartu';
      $('heroBtnAkunLabel').textContent = 'Buka Kartu & Dashboard Guru';
      if ($('deckAuthLabel')) $('deckAuthLabel').textContent = 'Kartu Guru (' + user.nama.split(' ')[0] + ')';
      if ($('akunEyebrow')) $('akunEyebrow').textContent = 'Portal Pribadi Guru & TU';
    } else if (isSiswa) {
      $('headerAuthLabel').textContent = user.nama.split(' ')[0] + ' (' + (user.tingkat || '') + ')';
      $('bottomAuthLabel').textContent = 'Kartu';
      $('heroBtnAkunLabel').textContent = 'Buka Kartu & Dashboard Siswa';
      if ($('deckAuthLabel')) $('deckAuthLabel').textContent = 'Kartu ' + user.nama.split(' ')[0];
      if ($('akunEyebrow')) $('akunEyebrow').textContent = 'Portal Pribadi Siswa';
    } else if (isAdmin) {
      $('headerAuthLabel').textContent = 'Petugas';
      $('bottomAuthLabel').textContent = 'Admin';
      $('heroBtnAkunLabel').textContent = 'Panel Petugas';
      if ($('deckAuthLabel')) $('deckAuthLabel').textContent = 'Panel Petugas';
    } else {
      $('headerAuthLabel').textContent = 'Masuk / Daftar';
      $('bottomAuthLabel').textContent = 'Masuk';
      $('heroBtnAkunLabel').textContent = 'Masuk / Daftar Anggota';
      if ($('deckAuthLabel')) $('deckAuthLabel').textContent = 'Akun & Kartu Anggota';
    }

    // OPAC Buku Cetak: Terkunci penuh sebelum login
    $('opacLocked').classList.toggle('hide', logged);
    $('opacUnlocked').classList.toggle('hide', !logged);
    $('btnRefreshOpac').classList.toggle('hide', !logged);
    if ($('btnOpacViewToggle')) $('btnOpacViewToggle').classList.toggle('hide', !logged);

    // Portal Anggota (Siswa & Guru) & Admin
    $('akun').classList.toggle('hide', !isMember);
    if ($('guruPasswordBox')) $('guruPasswordBox').classList.toggle('hide', !isGuru);
    $('adminLocked').classList.toggle('hide', isAdmin);
    $('adminPanel').classList.toggle('hide', !isAdmin);
    $('btnAdminLogout').classList.toggle('hide', !isAdmin);

    // Toggle input password siswa bila mode server NIS_PASSWORD
    var needPass = _publicConfig.authSiswaMode === 'NIS_PASSWORD';
    $('loginPassWrap').classList.toggle('hide', !needPass);
    $('regPassWrap').classList.toggle('hide', !needPass);
    if ($('rulesLoanDays')) $('rulesLoanDays').textContent = String(_publicConfig.hariPinjam || 5);

    if (logged) {
      loadOpac(1);
    }
    if (isMember) {
      loadStudentDashboard();
    }
    if (isAdmin) {
      loadAdminDashboard();
      startAdminNotifPoll(true);
    } else {
      startAdminNotifPoll(false);
    }
  }

  function openAuthModal(tab) {
    switchAuthTab(tab || 'siswa');
    syncRegAvatarPreviews();
    $('authModal').classList.add('open');
  }

  function closeAuthModal() {
    $('authModal').classList.remove('open');
  }

  function switchAuthTab(tab) {
    document.querySelectorAll('[data-authtab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-authtab') === tab);
    });
    ['siswa', 'guru', 'daftar', 'admin'].forEach(function (t) {
      if ($('authTab-' + t)) $('authTab-' + t).classList.toggle('hide', t !== tab);
    });
  }

  function toggleRegRoleFields() {
    var role = $('regRole') ? $('regRole').value : 'Siswa';
    if ($('regSiswaFields')) $('regSiswaFields').classList.toggle('hide', role === 'Guru');
    if ($('regGuruFields')) $('regGuruFields').classList.toggle('hide', role !== 'Guru');
  }

  function handlePostLoginRedirect(defaultSection) {
    if (_pendingQuickAgendaDate && window.OB_AUTH.isAdmin()) {
      var pendDt = _pendingQuickAgendaDate;
      _pendingQuickAgendaDate = '';
      openQuickAgendaModal(pendDt);
      return;
    }
    if (_pendingOpenSaran && window.OB_AUTH.isLoggedIn()) {
      var srnDt = _pendingSaranDate;
      _pendingOpenSaran = false;
      _pendingSaranDate = '';
      openSaranModal(srnDt);
      return;
    }
    navTo(defaultSection);
  }

  function submitLoginGuru() {
    var identitas = ($('loginGuruId').value || '').trim();
    var password = ($('loginGuruPass').value || '').trim();
    if (!identitas || !password) {
      toast('Masukkan NIP (atau Nama jika tanpa NIP) beserta password.');
      return;
    }
    var btn = $('btnSubmitLoginGuru');
    btn.disabled = true;
    window.OB_API.call('loginGuru', { identitas: identitas, password: password }, { skipAutoLogout: true })
      .then(function (res) {
        window.OB_AUTH.saveLocal(res.token, res.user);
        $('loginGuruPass').value = '';
        closeAuthModal();
        window.OB_API.clearCache('public:');
        syncAuthUi();
        bootData();
        toast(res.activatedNow ? 'Akun Guru/TU aktif! Selamat datang, ' + res.user.nama : 'Selamat datang kembali, ' + res.user.nama);
        handlePostLoginRedirect('akun');
      })
      .catch(function (err) {
        toast(err.message || 'Gagal masuk akun Guru/TU.');
      })
      .finally(function () {
        btn.disabled = false;
      });
  }

  function submitDaftarGuru() {
    var nip = ($('regGuruNip').value || '').trim();
    var nama = ($('regGuruNama').value || '').trim();
    var jabatan = ($('regGuruJabatan').value || '').trim();
    var wa = ($('regGuruWa').value || '').trim();
    var password = ($('regGuruPass').value || '').trim();
    if (!nama) {
      toast('Nama lengkap Guru/TU wajib diisi.');
      return;
    }
    var btn = $('btnSubmitDaftarGuru');
    btn.disabled = true;
    window.OB_API.call('daftarGuru', { nip: nip, nama: nama, jabatan: jabatan, wa: wa, password: password }, { skipAutoLogout: true })
      .then(function (res) {
        if (res.pendingApproval) {
          toast(res.message);
          closeAuthModal();
          return;
        }
        window.OB_AUTH.saveLocal(res.token, res.user);
        closeAuthModal();
        window.OB_API.clearCache('public:');
        syncAuthUi();
        bootData();
        trackVisitIfNeeded(true);
        toast('Pendaftaran Guru/TU berhasil! Selamat datang, ' + res.user.nama);
        handlePostLoginRedirect('akun');
      })
      .catch(function (err) {
        toast(err.message || 'Pendaftaran Guru/TU gagal.');
      })
      .finally(function () {
        btn.disabled = false;
      });
  }

  function submitGantiPasswordGuru() {
    var passwordLama = ($('guruPassLama').value || '').trim();
    var passwordBaru = ($('guruPassBaru').value || '').trim();
    if (!passwordLama || passwordBaru.length < 4) {
      toast('Isi password saat ini dan password baru minimal 4 karakter.');
      return;
    }
    window.OB_API.call('gantiPasswordGuru', { passwordLama: passwordLama, passwordBaru: passwordBaru })
      .then(function (res) {
        toast(res.message);
        $('guruPassLama').value = '';
        $('guruPassBaru').value = '';
      })
      .catch(function (err) { toast(err.message); });
  }

  function submitLoginSiswa() {
    var nis = ($('loginNis').value || '').trim();
    var tingkat = ($('loginTingkat').value || '').trim();
    var password = ($('loginPass').value || '').trim();
    if (!nis || !tingkat) {
      toast('Masukkan NIS dan pilih Tingkat Kelas (Kelas 7 / 8 / 9).');
      return;
    }
    var btn = $('btnSubmitLoginSiswa');
    btn.disabled = true;
    window.OB_API.call('loginSiswa', { nis: nis, tingkat: tingkat, password: password }, { skipAutoLogout: true })
      .then(function (res) {
        window.OB_AUTH.saveLocal(res.token, res.user);
        closeAuthModal();
        window.OB_API.clearCache('public:');
        syncAuthUi();
        bootData();
        trackVisitIfNeeded(true);
        toast(res.activatedNow ? 'Akun berhasil diaktivasi! Selamat datang, ' + res.user.nama : 'Selamat datang kembali, ' + res.user.nama);
        handlePostLoginRedirect('akun');
      })
      .catch(function (err) {
        toast(err.message || 'Gagal masuk akun siswa.');
      })
      .finally(function () {
        btn.disabled = false;
      });
  }

  function submitDaftarSiswa() {
    var nis = ($('regNis').value || '').trim();
    var nama = ($('regNama').value || '').trim();
    var tingkat = ($('regTingkat').value || '').trim();
    var kelas = ($('regKelas').value || '').trim();
    var wa = ($('regWa').value || '').trim();
    var password = ($('regPass').value || '').trim();
    if (!nis || !nama || !tingkat) {
      toast('NIS, Nama Lengkap, dan Tingkat Kelas wajib diisi.');
      return;
    }
    var btn = $('btnSubmitDaftarSiswa');
    btn.disabled = true;
    window.OB_API.call('daftarSiswa', { nis: nis, nama: nama, tingkat: tingkat, kelas: kelas, wa: wa, password: password }, { skipAutoLogout: true })
      .then(function (res) {
        if (res.pendingApproval) {
          toast(res.message);
          closeAuthModal();
          return;
        }
        window.OB_AUTH.saveLocal(res.token, res.user);
        closeAuthModal();
        window.OB_API.clearCache('public:');
        syncAuthUi();
        bootData();
        trackVisitIfNeeded(true);
        toast('Pendaftaran berhasil! Selamat datang, ' + res.user.nama);
        handlePostLoginRedirect('akun');
      })
      .catch(function (err) {
        toast(err.message || 'Pendaftaran gagal.');
      })
      .finally(function () {
        btn.disabled = false;
      });
  }

  function doAdminLogin(pin) {
    if (!pin) {
      toast('Masukkan PIN petugas.');
      return;
    }
    window.OB_API.call('loginAdmin', { pin: pin }, { skipAutoLogout: true })
      .then(function (res) {
        window.OB_AUTH.saveLocal(res.token, res.user);
        $('adminDefaultPinWarn').classList.toggle('hide', !res.pinDefaultWarning);
        $('adminPinInput').value = '';
        $('modalAdminPin').value = '';
        closeAuthModal();
        window.OB_API.clearCache('public:');
        syncAuthUi();
        bootData();
        toast('Berhasil masuk ke Portal Petugas.');
        handlePostLoginRedirect('petugas');
      })
      .catch(function (err) {
        toast(err.message || 'PIN petugas salah.');
      });
  }

  function loginAdmin() {
    doAdminLogin(($('adminPinInput').value || '').trim());
  }

  function loginAdminFromModal() {
    doAdminLogin(($('modalAdminPin').value || '').trim());
  }

  function logout() {
    var tok = window.OB_AUTH.getToken();
    if (tok && window.OB_API.isConfigured()) {
      window.OB_API.call('logout', { token: tok }, { skipAutoLogout: true }).catch(function () {});
    }
    window.OB_AUTH.clearSessionLocal();
    _studentDashData = null;
    _adminDashData = null;
    window.OB_API.clearCache();
    if ($('memberAgendaDash')) {
      $('memberAgendaDash').classList.add('hide');
      $('memberAgendaDash').innerHTML = '';
    }
    syncAuthUi();
    bootData();
    toast('Anda telah keluar dari akun.');
  }

  // === DATA PUBLIK: STATS, BACA ONLINE, BERITA, KARYA ===

  function bootData() {
    if (!window.OB_API.isConfigured()) {
      renderNotConfiguredState();
      return;
    }

    window.OB_API.call('getInitPublic', {}, { cacheKey: 'public:init' })
      .then(function (d) {
        _publicConfig = d.config || _publicConfig;
        $('statBuku').textContent = String(d.stats.totalBuku || 0);
        $('statDigital').textContent = String(d.stats.totalDigital || 0);
        $('statAnggota').textContent = String(d.stats.totalAnggota || 0);
        $('statKarya').textContent = String(d.stats.karyaSiswa || 0);
        if ($('statPengunjung')) $('statPengunjung').textContent = String(d.stats.totalPengunjung || 0);
        renderHomeCharts(d.charts);
        syncAuthUi();
        loadDigital(1);
        _cachedAgenda = d.agendaKalender !== undefined ? (d.agendaKalender || []) : (d.berita || []);
        renderBerita(d.berita || []);
        renderHomeAgendaDash();
        renderKarya(d.karya || []);
        notifyTodayAgendas('home', _cachedAgenda);
        trackVisitIfNeeded(false);
      })
      .catch(function (err) {
        toast(err.message || 'Gagal memuat data perpustakaan.');
      });

    if (window.OB_AUTH.isLoggedIn()) {
      window.OB_API.call('cekSesi', {}, { skipAutoLogout: true })
        .then(function (res) {
          if (!res.valid) {
            window.OB_AUTH.clearSessionLocal();
          } else {
            window.OB_AUTH.saveLocal(window.OB_AUTH.getToken(), res.user);
          }
          syncAuthUi();
        })
        .catch(function () {});
    }
  }

  function trackVisitIfNeeded(fromLogin) {
    if (!window.OB_API.isConfigured()) return;
    var u = window.OB_AUTH.getUser();
    var roleKey = u ? ((u.role || 'Tamu') + '_' + (u.subjek || u.nis || '')) : 'Tamu';
    var d = new Date();
    var dayKey = d.getFullYear() + '-' + String(d.getMonth() + 1) + '-' + String(d.getDate());
    var storeKey = 'ob_visit_' + dayKey + '_' + roleKey;
    try {
      if (!fromLogin && sessionStorage.getItem(storeKey) === '1') return;
      if (sessionStorage.getItem(storeKey) === '1') return;
      sessionStorage.setItem(storeKey, '1');
    } catch (e) {}

    window.OB_API.call('catatKunjungan', { role: u ? u.role : 'Tamu' }, { skipAutoLogout: true })
      .then(function (res) {
        if (res && res.totalPengunjung !== undefined) {
          if ($('statPengunjung')) $('statPengunjung').textContent = String(res.totalPengunjung);
          if (res.charts) renderHomeCharts(res.charts);
          window.OB_API.clearCache('public:init');
        }
      })
      .catch(function () {});
  }

  function renderHomeCharts(charts) {
    var wrap = $('homeChartsWrap');
    if (!wrap) return;
    charts = charts || {};
    var pjm = charts.peminjam || { total: 0, guru: 0, siswa: 0, aktifGuru: 0, aktifSiswa: 0, unikGuru: 0, unikSiswa: 0, kelas7: 0, kelas8: 0, kelas9: 0 };
    var pg = charts.pengunjung || { totalSemua: 0, guru: 0, siswa: 0, tamu: 0, harian: [] };

    // 1. Diagram Donut Peminjam Buku (Guru/TU vs Siswa)
    var pTotal = Math.max(0, pjm.total || 0);
    var pSiswa = Math.max(0, pjm.siswa || 0);
    var pGuru = Math.max(0, pjm.guru || 0);
    var circ = 2 * Math.PI * 42;
    var lenSiswa = pTotal > 0 ? (pSiswa / pTotal) * circ : 0;
    var lenGuru = pTotal > 0 ? (pGuru / pTotal) * circ : 0;
    var maxSub = Math.max(1, pjm.kelas7 || 0, pjm.kelas8 || 0, pjm.kelas9 || 0, pGuru);

    function miniBarRow(label, val, color) {
      var pct = Math.round(((val || 0) / maxSub) * 100);
      return '<div class="mini-bar-row">' +
        '<span>' + esc(label) + '</span>' +
        '<div class="mini-bar-track"><div class="mini-bar-fill" style="width:' + pct + '%;background:' + color + '"></div></div>' +
        '<strong style="text-align:right">' + esc(val || 0) + '</strong>' +
      '</div>';
    }

    var donutSvg = '<svg width="118" height="118" viewBox="0 0 118 118" role="img" aria-label="Diagram Peminjam Buku Guru dan Siswa">' +
      '<circle cx="59" cy="59" r="42" fill="none" stroke="var(--surface-soft)" stroke-width="16"/>' +
      (pSiswa > 0 ? '<circle cx="59" cy="59" r="42" fill="none" stroke="#1565d8" stroke-width="16" stroke-dasharray="' + lenSiswa.toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 59 59)"/>' : '') +
      (pGuru > 0 ? '<circle cx="59" cy="59" r="42" fill="none" stroke="#f5b800" stroke-width="16" stroke-dasharray="' + lenGuru.toFixed(1) + ' ' + circ.toFixed(1) + '" stroke-dashoffset="-' + lenSiswa.toFixed(1) + '" transform="rotate(-90 59 59)"/>' : '') +
      '<text x="59" y="56" text-anchor="middle" font-size="18" font-weight="800" fill="var(--tx)">' + pTotal + '</text>' +
      '<text x="59" y="72" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--tx-mut)">Transaksi</text>' +
    '</svg>';

    var chart1 = '<div class="chart-panel">' +
      '<div class="chart-head"><div><h3>Diagram Peminjam Buku (Guru/TU vs Siswa)</h3><small>Proporsi seluruh peminjaman buku perpustakaan</small></div><span class="tag tag-ok">Aktif: ' + ((pjm.aktifSiswa || 0) + (pjm.aktifGuru || 0)) + '</span></div>' +
      '<div class="chart-donut-wrap">' +
        donutSvg +
        '<div class="chart-legend">' +
          '<div class="legend-row"><span><span class="legend-dot" style="background:#1565d8"></span>Siswa</span><strong>' + pSiswa + ' pinjam (' + (pjm.unikSiswa || 0) + ' siswa)</strong></div>' +
          '<div class="legend-row"><span><span class="legend-dot" style="background:#f5b800"></span>Guru &amp; TU</span><strong>' + pGuru + ' pinjam (' + (pjm.unikGuru || 0) + ' guru)</strong></div>' +
          '<div class="legend-row" style="font-size:0.78rem;color:var(--tx-mut)"><span>Sedang dipinjam saat ini</span><span>Siswa: ' + (pjm.aktifSiswa || 0) + ' · Guru: ' + (pjm.aktifGuru || 0) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="chart-mini-bars">' +
        miniBarRow('Kelas 7', pjm.kelas7 || 0, '#1565d8') +
        miniBarRow('Kelas 8', pjm.kelas8 || 0, '#2563eb') +
        miniBarRow('Kelas 9', pjm.kelas9 || 0, '#0f766e') +
        miniBarRow('Guru / TU', pGuru, '#f5b800') +
      '</div>' +
    '</div>';

    // 2. Diagram Batang Pengunjung Web (Guru/TU & Siswa 7 Hari Terakhir)
    var harian = pg.harian || [];
    var maxDay = 1;
    harian.forEach(function (h) {
      if ((h.siswa || 0) > maxDay) maxDay = h.siswa;
      if ((h.guru || 0) > maxDay) maxDay = h.guru;
    });
    var svgW = 360;
    var svgH = 148;
    var baseLineY = 120;
    var maxBarH = 92;
    var slotW = harian.length ? (svgW - 26) / harian.length : 46;
    var barsSvg = '<line x1="12" y1="' + baseLineY + '" x2="' + (svgW - 10) + '" y2="' + baseLineY + '" stroke="var(--bd-strong)" stroke-width="1"/>' +
      '<line x1="12" y1="' + (baseLineY - maxBarH / 2) + '" x2="' + (svgW - 10) + '" y2="' + (baseLineY - maxBarH / 2) + '" stroke="var(--bd)" stroke-dasharray="3 3" stroke-width="1"/>';

    harian.forEach(function (h, idx) {
      var cx = 18 + idx * slotW;
      var bw = Math.min(13, Math.max(8, (slotW - 14) / 2));
      var hS = Math.round(((h.siswa || 0) / maxDay) * maxBarH);
      var hG = Math.round(((h.guru || 0) / maxDay) * maxBarH);
      barsSvg += '<rect x="' + cx.toFixed(1) + '" y="' + (baseLineY - hS) + '" width="' + bw.toFixed(1) + '" height="' + hS + '" rx="3" fill="#1565d8"><title>Siswa ' + esc(h.label) + ': ' + (h.siswa || 0) + '</title></rect>';
      if (h.siswa > 0) barsSvg += '<text x="' + (cx + bw / 2).toFixed(1) + '" y="' + (baseLineY - hS - 3) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--tx)">' + h.siswa + '</text>';
      barsSvg += '<rect x="' + (cx + bw + 3).toFixed(1) + '" y="' + (baseLineY - hG) + '" width="' + bw.toFixed(1) + '" height="' + hG + '" rx="3" fill="#f5b800"><title>Guru/TU ' + esc(h.label) + ': ' + (h.guru || 0) + '</title></rect>';
      if (h.guru > 0) barsSvg += '<text x="' + (cx + bw + 3 + bw / 2).toFixed(1) + '" y="' + (baseLineY - hG - 3) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--tx)">' + h.guru + '</text>';
      barsSvg += '<text x="' + (cx + bw + 1.5).toFixed(1) + '" y="' + (baseLineY + 14) + '" text-anchor="middle" font-size="8.5" fill="var(--tx-mut)">' + esc(h.label) + '</text>';
    });

    var chart2 = '<div class="chart-panel">' +
      '<div class="chart-head"><div><h3>Diagram Pengunjung Web (Guru/TU &amp; Siswa)</h3><small>Kunjungan 7 hari terakhir &amp; total kumulatif</small></div><span class="tag">Total: ' + (pg.totalSemua || 0) + '</span></div>' +
      '<div class="chart-bar-box"><svg width="100%" viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Diagram Pengunjung Web Guru dan Siswa">' + barsSvg + '</svg></div>' +
      '<div class="chart-legend" style="margin-top:8px">' +
        '<div class="legend-row"><span><span class="legend-dot" style="background:#1565d8"></span>Pengunjung Siswa</span><strong>' + (pg.siswa || 0) + ' kunjungan</strong></div>' +
        '<div class="legend-row"><span><span class="legend-dot" style="background:#f5b800"></span>Pengunjung Guru &amp; TU</span><strong>' + (pg.guru || 0) + ' kunjungan</strong></div>' +
        '<div class="legend-row" style="font-size:0.78rem;color:var(--tx-mut)"><span>Tamu / Pengunjung Umum (Belum Login)</span><span>' + (pg.tamu || 0) + ' kunjungan</span></div>' +
      '</div>' +
    '</div>';

    wrap.innerHTML = chart1 + chart2;
  }

  function renderNotConfiguredState() {
    $('digitalGrid').innerHTML = '<div class="panel" style="grid-column:1/-1"><strong>Menunggu Koneksi Server</strong><p style="margin:6px 0 0;color:var(--tx-mut);font-size:0.9rem">Koleksi Baca Online dari database Google Sheets akan tampil otomatis setelah URL API Web App GAS dipasang di <code>github/js/config.js</code> (atau di kotak kuning di atas).</p></div>';
    $('beritaGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Berita &amp; agenda akan dimuat langsung dari sheet <code>Berita</code> setelah server terhubung.</div>';
    $('karyaGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Karya siswa akan dimuat langsung dari sheet <code>KaryaSiswa</code> setelah server terhubung.</div>';
  }

  function refreshPublicContent() {
    window.OB_API.clearCache('public:');
    bootData();
    toast('Memperbarui data publik...');
  }

  function debouncedSearchDigital() {
    clearTimeout(_digTimer);
    _digTimer = setTimeout(function () { loadDigital(1); }, 320);
  }

  function loadDigital(page, force) {
    if (!window.OB_API.isConfigured()) return;
    _digPage = page || 1;
    var q = ($('digQuery').value || '').trim();
    var kat = ($('digKategori').value || '').trim();
    var tkt = ($('digTingkat').value || '').trim();
    var cacheKey = 'public:dig:' + _digPage + '|' + q + '|' + kat + '|' + tkt;

    $('digitalGrid').innerHTML = '<div style="grid-column:1/-1;color:var(--tx-mut)">Memuat koleksi baca online...</div>';
    window.OB_API.call('getKoleksiDigital', { q: q, kategori: kat, tingkat: tkt, page: _digPage, limit: 8 }, { cacheKey: cacheKey, forceRefresh: !!force })
      .then(function (res) {
        renderDigitalGrid(res);
      })
      .catch(function (err) {
        $('digitalGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--err)">' + esc(err.message) + '</div>';
      });
  }

  function renderDigitalGrid(res) {
    var items = (res && res.items) || [];
    if (!items.length) {
      $('digitalGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Belum ada koleksi baca online yang cocok dengan pencarian Anda.</div>';
      $('digitalPager').innerHTML = '';
      return;
    }

    var html = '';
    for (var i = 0; i < items.length; i++) {
      var b = items[i];
      html += '<article class="card card-interactive">' +
        '<div class="card-head-row">' +
          '<span class="tag">' + esc(b.kategori) + '</span>' +
          '<span class="tag tag-ok">' + esc(b.tingkat || 'Semua') + '</span>' +
        '</div>' +
        '<h3>' + esc(b.judul) + '</h3>' +
        '<p>' + esc(b.deskripsi || 'Sumber bacaan digital resmi.') + '</p>' +
        '<div class="card-footer">' +
          '<small style="color:var(--tx-mut);font-weight:600">' + esc(b.sumber) + '</small>' +
          '<a class="btn btn-sm" href="' + esc(b.link) + '" target="_blank" rel="noopener">' + iconSvg('book', 14) + '<span>Baca Online</span></a>' +
        '</div>' +
      '</article>';
    }
    $('digitalGrid').innerHTML = html;
    $('digitalPager').innerHTML = buildPagerHtml(res, 'OB_APP.loadDigital');
  }

  function getSasaranBadgeHtml(sasaran) {
    var s = String(sasaran || 'Semua').trim();
    if (s === 'Guru') return '<span class="tag tag-warn">Khusus Guru / TU</span>';
    if (s === 'Siswa') return '<span class="tag">Khusus Siswa</span>';
    return '<span class="tag tag-ok">Guru, Siswa &amp; User</span>';
  }

  function formatAgendaDateLabel(item) {
    var start = normalizeCalendarKey(item.tanggal);
    var end = normalizeCalendarKey(item.tanggalSelesai);
    if (!start) return String(item.tanggal || '-');
    if (end && end > start) {
      return formatFullDateId(start) + ' s/d ' + formatFullDateId(end);
    }
    return formatFullDateId(start);
  }

  function mergeAgendaLists(baseList, extraList) {
    var idxMap = {};
    var out = [];
    (baseList || []).concat(extraList || []).forEach(function (item) {
      if (!item || !item.id) return;
      if (idxMap[item.id] === undefined) {
        idxMap[item.id] = out.length;
        out.push(item);
      } else {
        out[idxMap[item.id]] = item;
      }
    });
    return out;
  }

  function buildAgendaCardHtml(item, todayIso, tomorrowIso) {
    var start = normalizeCalendarKey(item.tanggal) || todayIso;
    var end = normalizeCalendarKey(item.tanggalSelesai) || start;
    var isToday = start <= todayIso && end >= todayIso;
    var isTomorrow = !isToday && start === tomorrowIso;
    var isUrgent = item.prioritas === 'Penting';
    var cls = 'agenda-card';
    if (isUrgent) cls += ' is-urgent';
    else if (isToday) cls += ' is-today';

    return '<article class="' + cls + '">' +
      '<div class="agenda-card-meta">' +
        (isToday ? '<span class="tag tag-ok">Hari Ini</span>' : (isTomorrow ? '<span class="tag tag-warn">Besok</span>' : '')) +
        (isUrgent ? '<span class="tag tag-err">Penting</span>' : '') +
        '<span class="tag">' + esc(item.kategori || 'Pengumuman') + '</span>' +
        getSasaranBadgeHtml(item.sasaran) +
      '</div>' +
      '<div class="agenda-card-date">' +
        iconSvg('calendar', 14) +
        '<span>' + esc(formatAgendaDateLabel(item)) + (item.waktu ? ' · ' + esc(item.waktu) : '') + '</span>' +
      '</div>' +
      '<h4 class="agenda-card-title">' + esc(item.judul) + '</h4>' +
      '<p class="agenda-card-desc">' + esc(item.ringkasan) + '</p>' +
      '<div class="agenda-card-foot">' +
        '<div class="agenda-foot-actions">' +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.copyAgendaText(\'' + esc(item.id) + '\')">Salin</button>' +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.shareAgendaWa(\'' + esc(item.id) + '\')">Bagikan WA</button>' +
        '</div>' +
        '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.jumpToCalendarDate(\'' + esc(start) + '\')">Lihat di Kalender</button>' +
      '</div>' +
    '</article>';
  }

  function findAgendaById(id) {
    var all = (_cachedAgenda || [])
      .concat(_cachedBerita || [])
      .concat(_adminAgendaList || [])
      .concat((_studentDashData && _studentDashData.agendaKhusus) || []);
    for (var i = 0; i < all.length; i++) {
      if (all[i] && all[i].id === id) return all[i];
    }
    return null;
  }

  function formatAgendaShareText(item) {
    var sas = item.sasaran === 'Guru'
      ? 'Khusus Guru & TU'
      : (item.sasaran === 'Siswa' ? 'Khusus Siswa' : 'Guru, Siswa & Pengunjung');
    var lines = [
      '*PENGUMUMAN OMAH BACA SPENSAGO*',
      '(' + (item.kategori || 'Pengumuman') + (item.prioritas === 'Penting' ? ' - PENTING' : '') + ')',
      '',
      '*Judul:* ' + item.judul,
      '*Tanggal:* ' + formatAgendaDateLabel(item)
    ];
    if (item.waktu) lines.push('*Waktu/Lokasi:* ' + item.waktu);
    lines.push('*Sasaran:* ' + sas);
    lines.push('*Catatan:* ' + item.ringkasan);
    lines.push('');
    lines.push('_Perpustakaan Digital SMP Negeri 1 Gondang_');
    return lines.join('\n');
  }

  function copyAgendaText(id) {
    var item = findAgendaById(id);
    if (!item) return;
    var text = formatAgendaShareText(item);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text)
        .then(function () { toast('Teks pengumuman disalin! Siap ditempel ke grup WhatsApp.'); })
        .catch(function () { fallbackCopyText(text); });
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('Teks pengumuman disalin! Siap ditempel ke grup WhatsApp.');
    } catch (e) {
      toast('Salin manual gagal; gunakan tombol Bagikan WA.');
    }
  }

  function shareAgendaWa(id) {
    var item = findAgendaById(id);
    if (!item) return;
    shareAgendaObjectWa(item);
  }

  function shareAgendaObjectWa(item) {
    if (!item) return;
    var text = formatAgendaShareText(item);
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  function filterActiveUpcomingAgendas(list, todayIso) {
    return (list || []).filter(function (b) {
      var start = normalizeCalendarKey(b.tanggal);
      var end = normalizeCalendarKey(b.tanggalSelesai) || start;
      if (!start) return false;
      return end >= todayIso;
    }).sort(function (a, b) {
      var da = normalizeCalendarKey(a.tanggal) || '9999-99-99';
      var db = normalizeCalendarKey(b.tanggal) || '9999-99-99';
      if (da !== db) return da < db ? -1 : 1;
      if (a.prioritas !== b.prioritas) return a.prioritas === 'Penting' ? -1 : 1;
      return String(a.id || '') < String(b.id || '') ? 1 : -1;
    });
  }

  function renderHomeAgendaDash() {
    var wrap = $('homeAgendaDash');
    if (!wrap) return;
    if (!window.OB_API.isConfigured()) {
      wrap.classList.add('hide');
      return;
    }
    var todayIso = formatIsoDateLocal(new Date());
    var tomorrowIso = addDaysIsoLocal(todayIso, 1);
    var active = filterActiveUpcomingAgendas(_cachedAgenda, todayIso);
    var todayCount = active.filter(function (b) {
      var s = normalizeCalendarKey(b.tanggal);
      var e = normalizeCalendarKey(b.tanggalSelesai) || s;
      return s <= todayIso && e >= todayIso;
    }).length;

    wrap.classList.remove('hide');
    var headerHtml = '<div class="agenda-dash-head">' +
      '<div>' +
        '<h3 class="agenda-dash-title">' + iconSvg('bell', 17) + '<span>Papan Agenda &amp; Pengumuman Perpustakaan</span></h3>' +
        '<div style="font-size:0.82rem;color:var(--tx-mut);margin-top:2px">Catatan kegiatan dan pengumuman resmi untuk Guru/TU, Siswa, dan Pengunjung.</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        (todayCount ? '<span class="tag tag-ok">Hari Ini: ' + todayCount + '</span>' : '') +
        '<span class="tag">Terjadwal: ' + active.length + '</span>' +
        '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.openSaranModal()">Beri Saran</button>' +
        '<a class="btn btn-soft btn-sm" href="#karya">Buka Kalender</a>' +
      '</div>' +
    '</div>';

    if (!active.length) {
      wrap.innerHTML = headerHtml + '<p style="margin:0;font-size:0.86rem;color:var(--tx-mut)">Belum ada agenda atau pengumuman terjadwal untuk hari ini dan tanggal mendatang. Periksa arsip di kalender bawah.</p>';
      return;
    }

    var cardsHtml = active.slice(0, 6).map(function (item) {
      return buildAgendaCardHtml(item, todayIso, tomorrowIso);
    }).join('');
    wrap.innerHTML = headerHtml + '<div class="agenda-grid">' + cardsHtml + '</div>';
  }

  function renderMemberAgendaDash(d) {
    var wrap = $('memberAgendaDash');
    if (!wrap) return;
    if (!d || !window.OB_AUTH.isMember()) {
      wrap.classList.add('hide');
      wrap.innerHTML = '';
      return;
    }
    var todayIso = formatIsoDateLocal(new Date());
    var tomorrowIso = addDaysIsoLocal(todayIso, 1);
    var isGr = isMemberGuru(d.profil);
    var list = filterActiveUpcomingAgendas((d.agendaKhusus && d.agendaKhusus.length) ? d.agendaKhusus : _cachedAgenda, todayIso);
    var dueAlerts = (d.pinjamanAktif || []).filter(function (p) {
      return p.terlambat || p.jatuhTempo === todayIso || p.jatuhTempo === tomorrowIso;
    });

    wrap.classList.remove('hide');
    var roleTitle = isGr ? 'Agenda &amp; Pengumuman untuk Guru / TU' : 'Agenda &amp; Pengumuman untuk Siswa';
    var head = '<div class="agenda-dash-head">' +
      '<div>' +
        '<h3 class="agenda-dash-title">' + iconSvg('bell', 17) + '<span>' + roleTitle + '</span></h3>' +
        '<div style="font-size:0.82rem;color:var(--tx-mut);margin-top:2px">Informasi jadwal perpustakaan yang relevan dengan akun Anda.</div>' +
      '</div>' +
      '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.jumpToCalendarDate(\'' + todayIso + '\')">Lihat Kalender</button>' +
    '</div>';

    var dueHtml = '';
    if (dueAlerts.length) {
      dueHtml = '<div class="banner banner-warn" style="margin-bottom:12px;padding:12px 14px">' +
        '<div><strong>Pengingat Sirkulasi:</strong> ' +
        dueAlerts.map(function (x) {
          return esc(x.judul) + ' (tempo ' + esc(x.jatuhTempo) + (x.terlambat ? ' - Terlambat' : '') + ')';
        }).join(' · ') +
        '</div></div>';
    }

    if (!list.length) {
      wrap.innerHTML = head + dueHtml + '<p style="margin:0;font-size:0.86rem;color:var(--tx-mut)">Tidak ada agenda atau catatan pengumuman khusus untuk akun Anda saat ini.</p>';
      return;
    }

    var cardsHtml = list.slice(0, 6).map(function (item) {
      return buildAgendaCardHtml(item, todayIso, tomorrowIso);
    }).join('');
    wrap.innerHTML = head + dueHtml + '<div class="agenda-grid">' + cardsHtml + '</div>';
  }

  function notifyTodayAgendas(scope, sourceList) {
    var todayIso = formatIsoDateLocal(new Date());
    var tomorrowIso = addDaysIsoLocal(todayIso, 1);
    var items = sourceList || _cachedAgenda || [];
    var todayHits = [];
    var urgentTomorrowHits = [];

    items.forEach(function (item) {
      var start = normalizeCalendarKey(item.tanggal);
      var end = normalizeCalendarKey(item.tanggalSelesai) || start;
      if (!start) return;
      if (start <= todayIso && end >= todayIso) {
        todayHits.push(item);
      } else if (start === tomorrowIso && item.prioritas === 'Penting') {
        urgentTomorrowHits.push(item);
      }
    });

    var picked = todayHits.length ? todayHits : urgentTomorrowHits;
    if (!picked.length) return;

    var user = window.OB_AUTH.getUser();
    var roleTag = user ? (user.role || 'User') : 'Tamu';
    var fp = picked.map(function (x) { return x.id + ':' + x.judul; }).join('|');
    var storeKey = 'ob_agenda_toast_' + todayIso + '_' + roleTag + '_' + scope;
    try {
      if (sessionStorage.getItem(storeKey) === fp) return;
      sessionStorage.setItem(storeKey, fp);
    } catch (e) {}

    var first = picked[0];
    var isTodayNotice = todayHits.length > 0;
    var prefix = isTodayNotice ? 'Agenda Hari Ini (' + formatFullDateId(todayIso) + ')' : 'Pengumuman Penting Besok';
    var msg = prefix + ': [' + (first.kategori || 'Pengumuman') + '] ' + first.judul;
    if (picked.length > 1) msg += ' (+' + (picked.length - 1) + ' catatan lainnya)';

    toast(msg, {
      queue: true,
      isAgenda: true,
      duration: 7200,
      actionLabel: 'Lihat',
      onAction: function () {
        if (scope === 'member' && $('memberAgendaDash') && !$('memberAgendaDash').classList.contains('hide')) {
          $('memberAgendaDash').scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          jumpToCalendarDate(normalizeCalendarKey(first.tanggal) || todayIso);
        }
      }
    });
  }

  function jumpToCalendarDate(isoDate) {
    var k = normalizeCalendarKey(isoDate) || formatIsoDateLocal(new Date());
    var parts = k.split('-');
    if (parts.length === 3) {
      _calYear = parseInt(parts[0], 10);
      _calMonth = parseInt(parts[1], 10) - 1;
    }
    _calSelectedDate = k;
    renderCalendar();
    var el = $('calendarSection');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderBerita(items) {
    _cachedBerita = items || [];
    if (!items.length) {
      $('beritaGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Belum ada berita atau agenda diterbitkan.</div>';
      renderHomeAgendaDash();
      renderCalendar();
      return;
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var n = items[i];
      var tglTxt = n.tanggalSelesai ? (n.tanggal + ' s/d ' + n.tanggalSelesai) : n.tanggal;
      html += '<article class="card">' +
        '<div class="card-head-row">' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap">' +
            (n.prioritas === 'Penting' ? '<span class="tag tag-err">Penting</span>' : '') +
            '<span class="tag">' + esc(n.kategori) + '</span>' +
            getSasaranBadgeHtml(n.sasaran) +
          '</div>' +
          '<small style="color:var(--tx-mut)">' + esc(tglTxt) + '</small>' +
        '</div>' +
        '<h3>' + esc(n.judul) + '</h3>' +
        (n.waktu ? '<div style="font-size:0.78rem;color:var(--pri);font-weight:700;margin-bottom:4px">' + esc(n.waktu) + '</div>' : '') +
        '<p>' + esc(n.ringkasan) + '</p>' +
        '<div class="card-footer">' +
          '<div class="agenda-foot-actions">' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.copyAgendaText(\'' + esc(n.id) + '\')">Salin</button>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.shareAgendaWa(\'' + esc(n.id) + '\')">Bagikan WA</button>' +
          '</div>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.jumpToCalendarDate(\'' + esc(normalizeCalendarKey(n.tanggal)) + '\')">Kalender</button>' +
        '</div>' +
      '</article>';
    }
    $('beritaGrid').innerHTML = html;
    renderHomeAgendaDash();
    renderCalendar();
  }

  function renderKarya(items) {
    if (!items.length) {
      $('karyaGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Belum ada karya siswa yang diterbitkan. Siswa yang sudah masuk akun dapat mengirim karya dari Portal Siswa.</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var k = items[i];
      html += '<article class="card">' +
        '<div class="card-head-row">' +
          '<span class="tag">' + esc(k.jenis) + '</span>' +
          '<small style="color:var(--tx-mut)">' + esc(k.tgl) + '</small>' +
        '</div>' +
        '<h3>' + esc(k.judul) + '</h3>' +
        '<p>' + esc(k.isiRingkas) + '</p>' +
        '<div class="card-footer">' +
          '<small style="color:var(--pri);font-weight:700">' + esc(k.penulis) + '</small>' +
          (k.link ? '<a class="btn btn-soft btn-sm" href="' + esc(k.link) + '" target="_blank" rel="noopener">Lihat Lampiran</a>' : '') +
        '</div>' +
      '</article>';
    }
    $('karyaGrid').innerHTML = html;
  }

  function buildPagerHtml(res, fnName) {
    if (!res || res.totalPages <= 1) {
      return '<span class="pager-info">Menampilkan ' + ((res && res.items.length) || 0) + ' dari ' + ((res && res.total) || 0) + ' data</span>';
    }
    var prevDis = res.page <= 1 ? ' disabled' : '';
    var nextDis = res.page >= res.totalPages ? ' disabled' : '';
    return '<span class="pager-info">Halaman ' + res.page + ' dari ' + res.totalPages + ' (' + res.total + ' data)</span>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn btn-outline btn-sm" type="button"' + prevDis + ' onclick="' + fnName + '(' + (res.page - 1) + ')">Sebelumnya</button>' +
        '<button class="btn btn-outline btn-sm" type="button"' + nextDis + ' onclick="' + fnName + '(' + (res.page + 1) + ')">Berikutnya</button>' +
      '</div>';
  }

  // === KATALOG OPAC (KHUSUS LOGIN) ===

  function debouncedSearchOpac() {
    clearTimeout(_opacTimer);
    _opacTimer = setTimeout(function () { loadOpac(1); }, 320);
  }

  function loadOpac(page, force) {
    if (!window.OB_AUTH.isLoggedIn() || !window.OB_API.isConfigured()) return;
    _opacPage = page || 1;
    var q = ($('opacQuery').value || '').trim();
    var kat = ($('opacKategori').value || '').trim();
    var sedia = ($('opacTersedia').value || 'false');
    var cacheKey = 'member:opac:' + _opacPage + '|' + q + '|' + kat + '|' + sedia;

    $('opacGrid').innerHTML = '<div style="grid-column:1/-1;color:var(--tx-mut)">Memuat katalog OPAC...</div>';
    window.OB_API.call('getKatalogBuku', { q: q, kategori: kat, tersediaSaja: sedia, page: _opacPage, limit: 12 }, { cacheKey: cacheKey, forceRefresh: !!force })
      .then(function (res) {
        renderOpacGrid(res);
      })
      .catch(function (err) {
        $('opacGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--err)">' + esc(err.message) + '</div>';
      });
  }

  function toggleOpacViewMode() {
    _opacViewMode = _opacViewMode === 'catalog' ? 'card' : 'catalog';
    var btn = $('btnOpacViewToggle');
    if (btn) {
      btn.textContent = _opacViewMode === 'catalog' ? 'Tampilan Kartu Ringkas' : 'Tampilan Kartu Katalog (7,5×12,5 cm)';
    }
    if (window._lastOpacRes) renderOpacGrid(window._lastOpacRes);
  }

  function deriveAuthorLetters(pengarang) {
    var clean = String(pengarang || '').replace(/[^a-zA-Z\s-]/g, ' ').trim();
    if (!clean) return 'NN';
    return clean.replace(/[\s-]+/g, '').substring(0, 3).toUpperCase();
  }

  function deriveTitleChar(judul) {
    var m = String(judul || '').trim().match(/[a-zA-Z0-9]/);
    return m ? m[0].toLowerCase() : 'a';
  }

  function buildLibraryCatalogCardInnerHtml(b, forPrint) {
    var ddc = b.ddcAuto || b.noKlas || '020';
    var auth3 = deriveAuthorLetters(b.pengarang);
    var tChar = deriveTitleChar(b.judul);
    var authorUpper = (b.pengarang || 'TIM PENYUSUN').toUpperCase();
    var edisiPart = b.edisi ? (esc(b.edisi) + '. — ') : '';
    var pubParts = [];
    if (b.kotaTerbit) pubParts.push(esc(b.kotaTerbit));
    var kotaPenerbit = b.kotaTerbit ? (esc(b.kotaTerbit) + ' : ') : '';
    var penerbit = esc(b.penerbit || 'Perpustakaan');
    var tahun = b.tahun ? (', ' + esc(b.tahun)) : '';
    var pubLine = edisiPart + kotaPenerbit + penerbit + tahun + '.';
    var kolasiTxt = b.kolasi ? (esc(b.kolasi) + ' · ') : '';
    var stokTxt = forPrint
      ? ('Kode: ' + esc(b.id) + ' · Rak: ' + esc(b.lokasi || '-'))
      : ('Kode: ' + esc(b.id) + ' · Rak: ' + esc(b.lokasi || '-') + ' · Stok: ' + esc(b.sisaTersedia) + '/' + esc(b.stok));

    return '<div class="lib-cat-top">' +
        '<div class="lib-cat-call">' + esc(ddc) + '<br>' + esc(auth3) + '<br>' + esc(tChar) + '</div>' +
        '<div>' +
          '<div class="lib-cat-author">' + esc(authorUpper) + '</div>' +
          '<div class="lib-cat-indent">' + esc(b.judul) + (b.pengarang ? ' / oleh ' + esc(b.pengarang) : '') + '.—</div>' +
          '<div class="lib-cat-indent">' + pubLine + '</div>' +
          '<div class="lib-cat-indent" style="margin-top:3px">' + kolasiTxt + stokTxt + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="lib-cat-isbn">ISBN ' + esc(b.isbn || '-') + '</div>' +
      '<div class="lib-cat-tracings">' +
        '<span>1. ' + esc(b.kategori || 'Umum') + '</span>' +
        '<span>I. Judul</span>' +
      '</div>';
  }

  function renderOpacGrid(res) {
    window._lastOpacRes = res;
    var items = (res && res.items) || [];
    _lastOpacBooks = items;
    if (!items.length) {
      $('opacGrid').className = 'grid-cards';
      $('opacGrid').innerHTML = '<div class="panel" style="grid-column:1/-1;color:var(--tx-mut)">Tidak ditemukan koleksi buku cetak yang cocok.</div>';
      $('opacPager').innerHTML = '';
      return;
    }

    var isMember = window.OB_AUTH.isMember();
    $('opacGrid').className = _opacViewMode === 'catalog' ? 'lib-cat-grid' : 'grid-cards';
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var b = items[i];
      var statusCls = b.tersedia ? 'tag-ok' : 'tag-err';
      var statusTxt = b.tersedia ? ('Tersedia (' + b.sisaTersedia + ')') : 'Sedang Dipinjam';
      var actions = '';
      if (isMember) {
        actions += '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.toggleFavorit(\'' + esc(b.id) + '\')" title="Simpan Favorit">' +
          iconSvg(b.isFavorit ? 'heart-fill' : 'heart', 14) +
          '<span>' + (b.isFavorit ? 'Favorit' : 'Simpan') + '</span></button>';
        if (b.tersedia) {
          actions += '<button class="btn btn-sm" type="button" onclick="OB_APP.bookingBuku(\'' + esc(b.id) + '\')">' + iconSvg('bookmark', 14) + '<span>Ajukan Pinjam</span></button>';
        }
      }
      actions += '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.openBookCatalog(\'opac\',' + i + ')">Kartu Katalog</button>';
      if (b.linkBaca) {
        actions += '<a class="btn btn-acc btn-sm" href="' + esc(b.linkBaca) + '" target="_blank" rel="noopener">Baca Online</a>';
      }

      if (_opacViewMode === 'catalog') {
        html += '<div class="lib-cat-wrap">' +
          '<div class="lib-cat-card">' + buildLibraryCatalogCardInnerHtml(b, false) + '</div>' +
          '<div class="lib-cat-meta-bar">' +
            '<span class="tag ' + statusCls + '">' + esc(statusTxt) + '</span>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' + actions + '</div>' +
          '</div>' +
        '</div>';
      } else {
        html += '<article class="card card-interactive">' +
          '<div class="card-head-row">' +
            '<span class="tag">' + esc(b.kategori) + ' · DDC ' + esc(b.ddcAuto || '020') + '</span>' +
            '<span class="tag ' + statusCls + '">' + esc(statusTxt) + '</span>' +
          '</div>' +
          '<h3>' + esc(b.judul) + '</h3>' +
          '<p>' + esc(b.pengarang || '-') + ' · ' + esc(b.penerbit || '-') + (b.tahun ? ' (' + esc(b.tahun) + ')' : '') + '</p>' +
          '<div style="font-size:0.8rem;color:var(--tx-mut)">Kode: <strong>' + esc(b.id) + '</strong> · Rak: <strong>' + esc(b.lokasi || '-') + '</strong></div>' +
          (b.ringkasan ? '<p style="font-size:0.82rem">' + esc(b.ringkasan) + '</p>' : '') +
          '<div class="card-footer">' + actions + '</div>' +
        '</article>';
      }
    }
    $('opacGrid').innerHTML = html;
    $('opacPager').innerHTML = buildPagerHtml(res, 'OB_APP.loadOpac');
  }

  function toggleFavorit(idBuku) {
    window.OB_API.call('toggleFavorit', { idBuku: idBuku })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('member:');
        loadOpac(_opacPage, true);
        loadStudentDashboard(true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function bookingBuku(idBuku) {
    if (!confirm('Ajukan peminjaman / booking buku kode ' + idBuku + '? Permintaan akan dikirim ke notifikasi petugas untuk di-Approve.')) return;
    window.OB_API.call('buatBooking', { idBuku: idBuku })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('member:');
        window.OB_API.clearCache('admin:');
        loadOpac(_opacPage, true);
        loadStudentDashboard(true);
      })
      .catch(function (err) { toast(err.message); });
  }

  // === PORTAL SISWA & KARTU ANGGOTA DIGITAL ===

  function loadStudentDashboard(force) {
    if (!window.OB_AUTH.isMember() || !window.OB_API.isConfigured()) return;
    window.OB_API.call('getDashboardSiswa', {}, { cacheKey: 'member:dash', forceRefresh: !!force })
      .then(function (d) {
        _studentDashData = d;
        renderStudentDashboard(d);
      })
      .catch(function (err) {
        toast(err.message);
      });
  }

  function isMemberGuru(p) {
    return p && (p.role === 'Guru' || p.tingkat === 'Guru');
  }

  function buildDigitalCardHtml(p) {
    var guru = isMemberGuru(p);
    var qrSvg = window.OB_AUTH.renderQrSvg(p.nis, 78);
    var barcodeSvg = window.OB_AUTH.renderBarcodeSvg(p.nis);
    var initials = extractAvatarInitials(p.nama);
    return '<div class="id-card-top">' +
        '<div><small style="opacity:0.8;display:block;font-size:0.72rem">' + (guru ? 'KARTU ANGGOTA GURU &amp; TU' : 'KARTU ANGGOTA SISWA') + '</small><strong style="font-size:1rem">Omah Baca Spensago</strong></div>' +
        '<span class="tag" style="background:rgba(255,255,255,0.2);color:#fff">' + esc(guru ? 'Guru / TU' : p.tingkat) + '</span>' +
      '</div>' +
      '<div class="id-card-person">' +
        '<span class="avatar-badge id-card-avatar" aria-hidden="true">' + esc(initials) + '</span>' +
        '<div>' +
          '<div style="font-size:1.2rem;font-weight:800;line-height:1.2">' + esc(p.nama) + '</div>' +
          '<div style="font-size:0.74rem;opacity:0.84">' + esc(guru ? (p.kelas || 'Guru & Tenaga Kependidikan') : (p.kelas || p.tingkat || 'Siswa Aktif')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="id-card-meta">' +
        '<div><small>' + (guru ? 'NIP / ID Anggota' : 'NIS') + '</small><strong>' + esc(p.nis) + '</strong></div>' +
        '<div><small>' + (guru ? 'Mapel / Jabatan' : 'Kelas') + '</small><strong>' + esc(p.kelas || p.tingkat) + '</strong></div>' +
        '<div><small>Status Akun</small><strong>' + esc(p.statusAkun || 'Aktif') + '</strong></div>' +
        '<div><small>Terdaftar Sejak</small><strong>' + esc(p.tglDaftar || '-') + '</strong></div>' +
      '</div>' +
      '<div class="id-card-barcode">' +
        (qrSvg ? '<div class="id-card-qr">' + qrSvg + '</div>' : '') +
        '<div class="id-card-bar-wrap">' + barcodeSvg + '<span>' + esc(p.nis) + '</span></div>' +
      '</div>';
  }

  function buildPrintCardHtml(p) {
    var guru = isMemberGuru(p);
    var qrSvg = window.OB_AUTH.renderQrSvg(p.nis, 48);
    var barcodeSvg = window.OB_AUTH.renderBarcodeSvg(p.nis, true);
    return '<div class="print-card">' +
      '<div class="print-card-head">' +
        '<div class="print-card-brand">' +
          '<img src="assets/logo-omah-baca.jpg" alt="Logo">' +
          '<div><div style="font-size:8pt;font-weight:800;line-height:1.1">OMAH BACA SPENSAGO</div><div style="font-size:6.2pt;opacity:0.86">SMP NEGERI 1 GONDANG</div></div>' +
        '</div>' +
        '<span style="font-size:6.6pt;font-weight:800;background:rgba(255,255,255,0.22);padding:1.2px 6px;border-radius:99px">' + esc(guru ? 'GURU/TU' : p.tingkat) + '</span>' +
      '</div>' +
      '<div class="print-card-body">' +
        '<div class="print-card-name">' + esc(p.nama) + '</div>' +
        '<div class="print-card-info">' +
          '<span>' + (guru ? 'NIP/ID' : 'NIS') + ': <strong>' + esc(p.nis) + '</strong></span>' +
          '<span>' + (guru ? 'Jabatan' : 'Kelas') + ': <strong>' + esc(p.kelas || p.tingkat) + '</strong></span>' +
        '</div>' +
      '</div>' +
      '<div class="print-card-codes">' +
        (qrSvg ? '<div style="flex-shrink:0">' + qrSvg + '</div>' : '') +
        '<div style="flex:1;min-width:0;text-align:center">' + barcodeSvg +
          '<div style="font-size:6.5pt;font-weight:800;letter-spacing:0.12em">' + esc(p.nis) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function downloadCardPng(p) {
    if (!p || !p.nis) { toast('Data anggota tidak tersedia.'); return; }
    var W = 1016;
    var H = 674;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    function finishDraw(logoImg) {
      ctx.clearRect(0, 0, W, H);
      var grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0B2D6B');
      grad.addColorStop(1, '#1565D8');
      drawRoundedRect(ctx, 0, 0, W, H, 36);
      ctx.fillStyle = grad;
      ctx.fill();

      // Header area
      if (logoImg) {
        ctx.save();
        drawRoundedRect(ctx, 42, 34, 88, 88, 16);
        ctx.clip();
        ctx.drawImage(logoImg, 42, 34, 88, 88);
        ctx.restore();
      }

      var guru = isMemberGuru(p);
      ctx.fillStyle = '#FFE27A';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(guru ? 'KARTU ANGGOTA GURU & TU' : 'KARTU ANGGOTA PERPUSTAKAAN', logoImg ? 150 : 42, 62);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.fillText('Omah Baca Spensago', logoImg ? 150 : 42, 102);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '600 20px "Segoe UI", sans-serif';
      ctx.fillText('SMP Negeri 1 Gondang · Kab. Mojokerto', logoImg ? 150 : 42, 132);

      // Badge Tingkat
      drawRoundedRect(ctx, W - 210, 42, 168, 48, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(guru ? 'Guru / TU' : (p.tingkat || 'Siswa')), W - 126, 74);
      ctx.textAlign = 'left';

      // Garis pemisah
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(42, 156, W - 84, 2);

      // Identitas Anggota
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 40px "Segoe UI", sans-serif';
      var namaTxt = String(p.nama || '');
      if (namaTxt.length > 32) namaTxt = namaTxt.substring(0, 32) + '...';
      ctx.fillText(namaTxt, 42, 214);

      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '600 18px "Segoe UI", sans-serif';
      ctx.fillText(guru ? 'NIP / ID ANGGOTA' : 'NOMOR INDUK SISWA (NIS)', 42, 258);
      ctx.fillText(guru ? 'MAPEL / JABATAN' : 'KELAS / ROMBEL', 380, 258);
      ctx.fillText('STATUS AKUN', 670, 258);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px "Segoe UI", sans-serif';
      ctx.fillText(String(p.nis || ''), 42, 294);
      ctx.fillText(String(p.kelas || p.tingkat || '-'), 380, 294);
      ctx.fillText(String(p.statusAkun || 'Aktif'), 670, 294);

      // White bottom tray for QR + Barcode
      drawRoundedRect(ctx, 42, 336, W - 84, 266, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // QR Code di kiri
      if (window.OB_QR) {
        try {
          var qm = window.OB_QR.getMatrix(String(p.nis));
          var qSize = qm.length;
          var qPad = 2;
          var qBox = 216;
          var cell = qBox / (qSize + qPad * 2);
          var qx0 = 66;
          var qy0 = 360;
          ctx.fillStyle = '#0B2D6B';
          for (var r = 0; r < qSize; r++) {
            for (var c = 0; c < qSize; c++) {
              if (qm[r][c]) {
                ctx.fillRect(qx0 + (c + qPad) * cell, qy0 + (r + qPad) * cell, Math.ceil(cell), Math.ceil(cell));
              }
            }
          }
        } catch (e) {}
      }

      // Barcode Code-39 di kanan
      var bc = window.OB_AUTH.getBarcodeRuns(String(p.nis));
      if (bc && bc.bars.length) {
        var bx0 = 326;
        var by0 = 374;
        var maxBw = W - 84 - 320;
        var scale = Math.min(2.7, maxBw / bc.totalW);
        var drawW = bc.totalW * scale;
        var startX = bx0 + (maxBw - drawW) / 2;
        ctx.fillStyle = '#0B2D6B';
        for (var i = 0; i < bc.bars.length; i++) {
          ctx.fillRect(startX + bc.bars[i].x * scale, by0, bc.bars[i].w * scale, 130);
        }
        ctx.font = 'bold 24px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(bc.clean, bx0 + maxBw / 2, 542);
        ctx.fillStyle = '#475569';
        ctx.font = '600 17px "Segoe UI", sans-serif';
        ctx.fillText('Pindai QR atau Barcode di Meja Sirkulasi', bx0 + maxBw / 2, 574);
        ctx.textAlign = 'left';
      }

      // Footer resmi kartu unduh PNG
      var tahun = new Date().getFullYear();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.fillText('Omah Baca Spensago by Ilyas Auliya Alqarany @' + tahun, 42, 642);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('Diunduh: ' + new Date().toLocaleDateString('id-ID'), W - 42, 642);
      ctx.textAlign = 'left';

      var link = document.createElement('a');
      link.download = 'kartu-anggota-' + String(p.nis).replace(/[^a-zA-Z0-9_-]/g, '') + '.png';
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast('Kartu PNG berhasil diunduh.');
    }

    var img = new Image();
    img.onload = function () { finishDraw(img); };
    img.onerror = function () { finishDraw(null); };
    img.src = 'assets/logo-omah-baca.jpg';
  }

  var PAPER_SPECS = {
    'a4-p': { label: 'A4 Portrait', cssSize: 'A4 portrait', cols: 2, perPage: 8 },
    'a4-l': { label: 'A4 Landscape', cssSize: 'A4 landscape', cols: 3, perPage: 9 },
    'f4-p': { label: 'F4 Portrait', cssSize: '215mm 330mm', cols: 2, perPage: 10 },
    'f4-l': { label: 'F4 Landscape', cssSize: '330mm 215mm', cols: 3, perPage: 9 }
  };

  var CAT_PAPER_SPECS = {
    'a4-p': { label: 'A4 Portrait (7,5×12,5 cm)', cssSize: 'A4 portrait', cols: 1, perPage: 3 },
    'a4-l': { label: 'A4 Landscape (7,5×12,5 cm)', cssSize: 'A4 landscape', cols: 2, perPage: 4 },
    'f4-p': { label: 'F4 Portrait (7,5×12,5 cm)', cssSize: '215mm 330mm', cols: 1, perPage: 3 },
    'f4-l': { label: 'F4 Landscape (7,5×12,5 cm)', cssSize: '330mm 215mm', cols: 2, perPage: 4 }
  };

  function renderPagedPrintSheet(items, specMap, paperMode, titlePrefix, subtitle, unitNoun, buildCardFn, gridClsFn) {
    if (!items || !items.length) {
      toast('Tidak ada data untuk dicetak.');
      return;
    }
    var mode = specMap[paperMode] ? paperMode : 'a4-p';
    var spec = specMap[mode];
    var dynStyle = $('dynamicPrintPageStyle');
    if (dynStyle) {
      dynStyle.textContent = '@media print { @page { size: ' + spec.cssSize + '; margin: 7mm 9mm; } }';
    }
    var sheet = $('printSheet');
    if (!sheet) return;
    var tahun = new Date().getFullYear();
    var tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    var totalPages = Math.ceil(items.length / spec.perPage);
    var gridCls = gridClsFn(spec);
    var subText = subtitle ? ' · ' + esc(subtitle) : '';

    var html = '';
    for (var pIdx = 0; pIdx < totalPages; pIdx++) {
      var chunk = items.slice(pIdx * spec.perPage, (pIdx + 1) * spec.perPage);
      var cardsHtml = '';
      for (var i = 0; i < chunk.length; i++) {
        cardsHtml += buildCardFn(chunk[i]);
      }
      html += '<div class="print-page ' + mode + '">' +
        '<div class="print-page-head">' +
          '<div><strong>' + esc(titlePrefix) + '</strong> — SMP Negeri 1 Gondang' + subText + '</div>' +
          '<div>Total: ' + items.length + ' ' + esc(unitNoun) + '</div>' +
        '</div>' +
        '<div class="' + gridCls + '">' + cardsHtml + '</div>' +
        '<div class="print-page-footer">' +
          '<div><strong>Omah Baca Spensago</strong> by Ilyas Auliya Alqarany @' + tahun + '</div>' +
          '<div>Dicetak: ' + esc(tglCetak) + ' · Kertas ' + esc(spec.label) + ' · Hal. ' + (pIdx + 1) + ' / ' + totalPages + '</div>' +
        '</div>' +
      '</div>';
    }
    sheet.innerHTML = html;
    setTimeout(function () {
      window.print();
    }, 180);
  }

  function printMemberCards(members, paperMode, subtitle) {
    renderPagedPrintSheet(
      members, PAPER_SPECS, paperMode,
      'KARTU ANGGOTA OMAH BACA SPENSAGO', subtitle, 'kartu',
      buildPrintCardHtml,
      function (spec) { return spec.cols === 3 ? 'print-grid-3' : 'print-grid-2'; }
    );
  }

  function printBookCatalogCards(books, paperMode, subtitle) {
    renderPagedPrintSheet(
      books, CAT_PAPER_SPECS, paperMode,
      'KATALOG KARTU BUKU OMAH BACA SPENSAGO (7,5×12,5 cm)', subtitle, 'katalog',
      function (b) { return '<div class="print-libcat-card">' + buildLibraryCatalogCardInnerHtml(b, true) + '</div>'; },
      function (spec) { return spec.cols === 2 ? 'print-libcat-grid-2' : 'print-libcat-grid-1'; }
    );
  }

  function openBookCatalog(source, idx) {
    var list = source === 'admin' ? (window._admLastBooks || []) : (_lastOpacBooks || []);
    var b = list[idx];
    if (!b) return;
    _previewCatalogBook = b;
    $('bookCatalogSlot').innerHTML = '<div class="lib-cat-card">' + buildLibraryCatalogCardInnerHtml(b, false) + '</div>';
    $('bookCatalogModal').classList.add('open');
  }

  function closeBookCatalog() {
    $('bookCatalogModal').classList.remove('open');
  }

  function downloadBookCatalogPng() {
    var b = _previewCatalogBook;
    if (!b) return;
    var W = 1250;
    var H = 750;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, W - 48, H - 94);

    // Garis header tipis katalog
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.fillText(String(b.ddcAuto || b.noKlas || '020'), 54, 110);
    ctx.fillText(deriveAuthorLetters(b.pengarang), 54, 152);
    ctx.fillText(deriveTitleChar(b.judul), 54, 194);

    ctx.font = 'bold 30px "Courier New", monospace';
    var authUp = String(b.pengarang || 'TIM PENYUSUN').toUpperCase();
    if (authUp.length > 42) authUp = authUp.substring(0, 42) + '...';
    ctx.fillText(authUp, 240, 110);

    ctx.font = '25px "Courier New", monospace';
    function wrapText(text, x, y, maxW, lineH) {
      var words = String(text || '').split(/\s+/);
      var line = '';
      var curY = y;
      for (var i = 0; i < words.length; i++) {
        var test = line + (line ? ' ' : '') + words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, curY);
          line = words[i];
          curY += lineH;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, x, curY);
        curY += lineH;
      }
      return curY;
    }

    var yPos = 162;
    var titleFull = String(b.judul || '') + (b.pengarang ? ' / oleh ' + b.pengarang : '') + '.—';
    yPos = wrapText(titleFull, 272, yPos, W - 320, 34);
    var pubTxt = (b.edisi ? b.edisi + '. — ' : '') + (b.kotaTerbit ? b.kotaTerbit + ' : ' : '') + (b.penerbit || 'Perpustakaan') + (b.tahun ? ', ' + b.tahun : '') + '.';
    yPos = wrapText(pubTxt, 272, yPos + 6, W - 320, 34);
    var metaTxt = (b.kolasi ? b.kolasi + ' · ' : '') + 'Kode: ' + b.id + ' · Rak: ' + (b.lokasi || '-');
    yPos = wrapText(metaTxt, 272, yPos + 10, W - 320, 34);

    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillText('ISBN ' + String(b.isbn || '-'), 240, Math.max(yPos + 46, 480));

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(240, 560);
    ctx.lineTo(W - 54, 560);
    ctx.stroke();

    ctx.font = '24px "Courier New", monospace';
    ctx.fillText('1. ' + String(b.kategori || 'Umum'), 240, 608);
    ctx.fillText('I. Judul', 760, 608);

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px "Segoe UI", sans-serif';
    ctx.fillText('Omah Baca Spensago by Ilyas Auliya Alqarany @' + new Date().getFullYear() + ' · Kartu Katalog 7,5×12,5 cm', 28, H - 24);

    var a = document.createElement('a');
    a.download = 'katalog-buku-' + String(b.id).replace(/[^a-zA-Z0-9_-]/g, '') + '.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast('Kartu katalog PNG berhasil diunduh.');
  }

  function printPreviewBookCatalog() {
    if (!_previewCatalogBook) return;
    var paper = $('catPrintPaper') ? $('catPrintPaper').value : 'a4-p';
    printBookCatalogCards([_previewCatalogBook], paper, _previewCatalogBook.judul);
  }

  function adminPrintAllBookCatalog() {
    var paper = $('admKatPrintPaper') ? $('admKatPrintPaper').value : 'a4-p';
    toast('Menyiapkan cetak seluruh katalog buku perpustakaan (7,5×12,5 cm)...');
    window.OB_API.call('getAllKatalogCetak', {})
      .then(function (res) {
        var list = (res && res.items) || [];
        if (!list.length) { toast('Belum ada buku dalam katalog.'); return; }
        printBookCatalogCards(list, paper, 'Seluruh Koleksi Perpustakaan');
      })
      .catch(function (err) { toast(err.message); });
  }

  function downloadMyCardPng() {
    if (!_studentDashData || !_studentDashData.profil) return;
    downloadCardPng(_studentDashData.profil);
  }

  function printMyCard() {
    if (!_studentDashData || !_studentDashData.profil) return;
    var paper = $('myPrintPaper') ? $('myPrintPaper').value : 'a4-p';
    printMemberCards([_studentDashData.profil], paper, 'Kartu Pribadi');
  }

  function openCardPreview(listKey, idx) {
    var list = _admLists[listKey] || [];
    var m = list[idx];
    if (!m) return;
    _previewCardMember = m;
    $('cardPreviewSlot').innerHTML = '<div class="id-card">' + buildDigitalCardHtml(m) + '</div>';
    $('cardPreviewModal').classList.add('open');
  }

  function closeCardPreview() {
    $('cardPreviewModal').classList.remove('open');
  }

  function downloadPreviewCardPng() {
    if (_previewCardMember) downloadCardPng(_previewCardMember);
  }

  function printPreviewCard() {
    if (!_previewCardMember) return;
    var paper = $('previewPrintPaper') ? $('previewPrintPaper').value : 'a4-p';
    printMemberCards([_previewCardMember], paper, _previewCardMember.nama);
  }

  function adminPrintMassCards(roleOpt) {
    var tkt = roleOpt === 'Guru' ? 'Guru' : ($('admPrintTingkat') ? $('admPrintTingkat').value : '');
    var paper = roleOpt === 'Guru'
      ? ($('admGuruPrintPaper') ? $('admGuruPrintPaper').value : 'a4-p')
      : ($('admPrintPaper') ? $('admPrintPaper').value : 'a4-p');
    var reqRole = roleOpt === 'Guru' ? 'Guru' : (tkt === 'ALL_WITH_GURU' ? '' : 'Siswa');
    if (tkt === 'ALL_WITH_GURU') tkt = '';
    var label = reqRole === 'Guru' ? 'Semua Guru & TU' : (tkt || (reqRole ? 'Semua Siswa' : 'Semua Anggota'));
    toast('Menyiapkan lembar cetak KTP presisi: ' + label + '...');
    window.OB_API.call('getAnggotaCetak', { tingkat: tkt, role: reqRole })
      .then(function (res) {
        var list = (res && res.items) || [];
        if (!list.length) {
          toast('Tidak ada anggota aktif/terdaftar pada pilihan ' + label + '.');
          return;
        }
        printMemberCards(list, paper, label + ' (Standar KTP)');
      })
      .catch(function (err) { toast(err.message); });
  }

  function renderStudentDashboard(d) {
    var p = d.profil;
    $('studentIdCard').innerHTML = buildDigitalCardHtml(p);

    var bkgAktif = (d.booking || []).filter(function (x) { return x.status === 'Menunggu'; });
    $('qDipinjam').textContent = String(d.pinjamanAktif.length);
    $('qBooking').textContent = String(bkgAktif.length);
    $('qSisa').textContent = String(d.kuota.sisa);

    if (d.agendaKhusus && d.agendaKhusus.length) {
      _cachedAgenda = mergeAgendaLists(_cachedAgenda, d.agendaKhusus);
    }
    renderMemberAgendaDash(d);
    renderHomeAgendaDash();
    renderStudentTabPinjam(d);
    renderStudentTabFavorit(d);
    renderStudentTabUsulan(d);
    renderStudentTabKarya(d);
    renderCalendar();
    notifyTodayAgendas('member', (d.agendaKhusus && d.agendaKhusus.length) ? d.agendaKhusus : _cachedAgenda);
  }

  function switchStudentTab(tab) {
    document.querySelectorAll('[data-stab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-stab') === tab);
    });
    ['pinjam', 'favorit', 'usulan', 'karya'].forEach(function (t) {
      $('stab-' + t).classList.toggle('hide', t !== tab);
    });
  }

  function renderStudentTabPinjam(d) {
    var html = '<h3 style="margin:0 0 10px;font-size:1.02rem">Buku Sedang Dipinjam</h3>';
    if (!d.pinjamanAktif.length) {
      html += '<p style="color:var(--tx-mut);margin:0 0 18px">Anda tidak sedang meminjam buku cetak.</p>';
    } else {
      html += '<div class="table-wrap" style="margin-bottom:18px"><table class="data-table"><thead><tr><th>Kode</th><th>Judul Buku</th><th>Pinjam</th><th>Jatuh Tempo</th></tr></thead><tbody>';
      d.pinjamanAktif.forEach(function (x) {
        html += '<tr><td><strong>' + esc(x.idBuku) + '</strong></td><td>' + esc(x.judul) + '</td><td>' + esc(x.tglPinjam) + '</td><td>' +
          '<span class="tag ' + (x.terlambat ? 'tag-err' : 'tag-ok') + '">' + esc(x.jatuhTempo) + (x.terlambat ? ' (Terlambat)' : '') + '</span></td></tr>';
      });
      html += '</tbody></table></div>';
    }

    html += '<h3 style="margin:0 0 10px;font-size:1.02rem">Booking Pengambilan Buku</h3>';
    if (!d.booking.length) {
      html += '<p style="color:var(--tx-mut);margin:0 0 18px">Belum ada booking buku. Pilih buku di Katalog OPAC untuk membooking.</p>';
    } else {
      html += '<div class="table-wrap" style="margin-bottom:18px"><table class="data-table"><thead><tr><th>ID</th><th>Buku</th><th>Batas Ambil</th><th>Status</th><th></th></tr></thead><tbody>';
      d.booking.forEach(function (b) {
        html += '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.judul) + '</td><td>' + esc(b.batasAmbil) + '</td><td><span class="tag">' + esc(b.status) + '</span></td><td>' +
          (b.status === 'Menunggu' ? '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.batalBooking(\'' + esc(b.id) + '\')">Batal</button>' : '') +
          '</td></tr>';
      });
      html += '</tbody></table></div>';
    }

    html += '<h3 style="margin:0 0 10px;font-size:1.02rem">Riwayat Peminjaman Selesai</h3>';
    if (!d.riwayatPinjam.length) {
      html += '<p style="color:var(--tx-mut);margin:0">Belum ada riwayat peminjaman sebelumnya.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Judul</th><th>Pinjam</th><th>Kembali</th><th>Status</th></tr></thead><tbody>';
      d.riwayatPinjam.slice(0, 10).forEach(function (r) {
        html += '<tr><td>' + esc(r.judul) + '</td><td>' + esc(r.tglPinjam) + '</td><td>' + esc(r.tglKembali) + '</td><td><span class="tag tag-ok">' + esc(r.status) + '</span></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    $('stab-pinjam').innerHTML = html;
  }

  function batalBooking(idBooking) {
    window.OB_API.call('batalBooking', { idBooking: idBooking })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('member:');
        loadStudentDashboard(true);
        loadOpac(_opacPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function renderStudentTabFavorit(d) {
    var html = '<h3 style="margin:0 0 10px;font-size:1.02rem">Daftar Buku Favorit Saya</h3>';
    if (!d.favorit.length) {
      html += '<p style="color:var(--tx-mut);margin:0">Belum ada buku favorit. Klik tombol Simpan pada kartu buku di Katalog OPAC.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode</th><th>Judul Buku</th><th>Pengarang</th><th>Lokasi Rak</th><th>Aksi</th></tr></thead><tbody>';
      d.favorit.forEach(function (f) {
        html += '<tr><td><strong>' + esc(f.idBuku) + '</strong></td><td>' + esc(f.judul) + '</td><td>' + esc(f.pengarang) + '</td><td>' + esc(f.lokasi || '-') + '</td>' +
          '<td style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-sm" type="button" onclick="OB_APP.bookingBuku(\'' + esc(f.idBuku) + '\')">Booking</button>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.toggleFavorit(\'' + esc(f.idBuku) + '\')">Hapus</button></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    $('stab-favorit').innerHTML = html;
  }

  function renderStudentTabUsulan(d) {
    var html = '<h3 style="margin:0 0 10px;font-size:1.02rem">Usulkan Buku Baru untuk Perpustakaan</h3>' +
      '<div class="form-grid cols-2" style="margin-bottom:14px">' +
        '<div><label class="field-label">Judul Buku Usulan</label><input id="uslJudul" placeholder="Judul buku yang diinginkan"></div>' +
        '<div><label class="field-label">Pengarang / Penerbit</label><input id="uslPengarang" placeholder="Nama pengarang (opsional)"></div>' +
      '</div>' +
      '<div style="margin-bottom:12px"><label class="field-label">Alasan / Manfaat Usulan</label><textarea id="uslAlasan" rows="2" placeholder="Mengapa buku ini menarik atau bermanfaat?"></textarea></div>' +
      '<button class="btn" type="button" onclick="OB_APP.submitUsulan()">Kirim Usulan Buku</button>' +
      '<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0">' +
      '<h4 style="margin:0 0 10px">Riwayat Usulan Anda</h4>';

    if (!d.usulan.length) {
      html += '<p style="color:var(--tx-mut);margin:0">Anda belum pernah mengirim usulan buku.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Judul</th><th>Tanggal</th><th>Status</th><th>Tanggapan Petugas</th></tr></thead><tbody>';
      d.usulan.forEach(function (u) {
        html += '<tr><td>' + esc(u.judul) + '</td><td>' + esc(u.tgl) + '</td><td><span class="tag">' + esc(u.status) + '</span></td><td>' + esc(u.tanggapan || '-') + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }

    var mySaran = d.saranSaya || [];
    html += '<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
        '<h4 style="margin:0">Riwayat Kotak Saran &amp; Usul Agenda Anda</h4>' +
        '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.openSaranModal()">Kirim Saran Baru</button>' +
      '</div>';
    if (!mySaran.length) {
      html += '<p style="color:var(--tx-mut);margin:0">Anda belum pernah mengirim saran layanan atau usul agenda.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Topik</th><th>Isi Saran</th><th>Tanggal</th><th>Status</th><th>Tanggapan</th></tr></thead><tbody>';
      mySaran.forEach(function (sr) {
        html += '<tr><td>' + esc(sr.kategori) + '</td><td>' + esc(sr.isiSaran) + '</td><td>' + esc(sr.tgl) + '</td><td><span class="tag">' + esc(sr.status) + '</span></td><td>' + esc(sr.tanggapan || '-') + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    $('stab-usulan').innerHTML = html;
  }

  function submitUsulan() {
    var judul = ($('uslJudul').value || '').trim();
    var pengarang = ($('uslPengarang').value || '').trim();
    var alasan = ($('uslAlasan').value || '').trim();
    if (!judul) { toast('Judul buku usulan wajib diisi.'); return; }
    window.OB_API.call('kirimUsulan', { judul: judul, pengarang: pengarang, alasan: alasan })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('member:dash');
        loadStudentDashboard(true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function renderStudentTabKarya(d) {
    var html = '<h3 style="margin:0 0 10px;font-size:1.02rem">Kirim Resensi, Puisi, atau Karya Tulis</h3>' +
      '<div class="form-grid cols-2" style="margin-bottom:12px">' +
        '<div><label class="field-label">Judul Karya / Resensi</label><input id="kryJudul" placeholder="Judul karya Anda"></div>' +
        '<div><label class="field-label">Jenis Karya</label><select id="kryJenis"><option>Resensi Buku</option><option>Puisi</option><option>Cerpen</option><option>Artikel Literasi</option></select></div>' +
      '</div>' +
      '<div style="margin-bottom:12px"><label class="field-label">Isi Ringkas / Resensi</label><textarea id="kryIsi" rows="3" placeholder="Tulis ringkasan resensi atau karya Anda di sini..."></textarea></div>' +
      '<div style="margin-bottom:12px"><label class="field-label">Tautan Google Docs / Drive (Opsional)</label><input id="kryLink" placeholder="https://..."></div>' +
      '<button class="btn" type="button" onclick="OB_APP.submitKarya()">Kirim Karya Siswa</button>' +
      '<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0">' +
      '<h4 style="margin:0 0 10px">Karya Saya</h4>';

    if (!d.karya.length) {
      html += '<p style="color:var(--tx-mut);margin:0">Belum ada karya yang dikirim.</p>';
    } else {
      html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Judul</th><th>Jenis</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>';
      d.karya.forEach(function (k) {
        html += '<tr><td>' + esc(k.judul) + '</td><td>' + esc(k.jenis) + '</td><td>' + esc(k.tgl) + '</td><td><span class="tag">' + esc(k.status) + '</span></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    $('stab-karya').innerHTML = html;
  }

  function submitKarya() {
    var judul = ($('kryJudul').value || '').trim();
    var jenis = ($('kryJenis').value || '').trim();
    var isiRingkas = ($('kryIsi').value || '').trim();
    var link = ($('kryLink').value || '').trim();
    if (!judul) { toast('Judul karya wajib diisi.'); return; }
    window.OB_API.call('kirimKarya', { judul: judul, jenis: jenis, isiRingkas: isiRingkas, link: link })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('member:dash');
        loadStudentDashboard(true);
      })
      .catch(function (err) { toast(err.message); });
  }

  // === PORTAL PETUGAS / ADMIN + IMPORT EXCEL LANGSUNG ===

  function loadAdminDashboard(force) {
    if (!window.OB_AUTH.isAdmin() || !window.OB_API.isConfigured()) return;
    window.OB_API.call('getAdminDashboard', {}, { cacheKey: 'admin:dash', forceRefresh: !!force })
      .then(function (d) {
        _adminDashData = d;
        _publicConfig = d.config || _publicConfig;
        $('adminDefaultPinWarn').classList.toggle('hide', !d.pinDefaultWarning);
        renderAdminNotifications(d);
        renderAdminSirkulasi();
        renderAdminKatalogTab();
        renderAdminAnggotaTab();
        renderAdminGuruTab();
        renderAdminModerasiTab();
        renderAdminBackupTab();
        renderAdminPengaturanTab(d);
      })
      .catch(function (err) {
        toast(err.message);
      });
  }

  function startAdminNotifPoll(enable) {
    if (_adminNotifTimer) {
      clearInterval(_adminNotifTimer);
      _adminNotifTimer = null;
    }
    if (!enable) {
      _prevPendingLoanCount = null;
      _prevPendingMemberCount = null;
      return;
    }
    _adminNotifTimer = setInterval(function () {
      if (!window.OB_AUTH.isAdmin() || document.visibilityState !== 'visible') return;
      refreshAdminNotifs(false);
    }, 45000);
  }

  function refreshAdminNotifs(manual) {
    if (!window.OB_AUTH.isAdmin()) return;
    window.OB_API.call('getAdminDashboard', {}, { cacheKey: 'admin:dash', forceRefresh: true })
      .then(function (d) {
        _adminDashData = d;
        renderAdminNotifications(d);
        if (manual) {
          var cLoan = (d.pengajuanPinjam || []).length;
          var cReg = (d.pendaftarBaru || []).length;
          if (cLoan || cReg) {
            toast('Notifikasi aktif: ' + cReg + ' pendaftar baru & ' + cLoan + ' pengajuan pinjam menunggu Approve.');
          } else {
            toast('Belum ada pendaftar baru atau pengajuan peminjaman baru.');
          }
        }
      })
      .catch(function () {});
  }

  function setTabBadgeCount(elId, n) {
    var el = $(elId);
    if (!el) return;
    var val = Math.max(0, parseInt(n, 10) || 0);
    el.textContent = String(val);
    el.classList.toggle('hide', val === 0);
  }

  function renderAdminNotifications(d) {
    var reqs = (d && d.pengajuanPinjam) || [];
    var regs = (d && d.pendaftarBaru) || [];
    var ant = (d && d.antrean) || {};

    var pendingSiswaCnt = ant.pendingSiswaOnly !== undefined
      ? ant.pendingSiswaOnly
      : regs.filter(function (x) { return x.role !== 'Guru'; }).length;
    var pendingGuruCnt = ant.pendingGuruOnly !== undefined
      ? ant.pendingGuruOnly
      : regs.filter(function (x) { return x.role === 'Guru'; }).length;

    setTabBadgeCount('admSirkulasiBadge', reqs.length);
    setTabBadgeCount('admSiswaBadge', pendingSiswaCnt);
    setTabBadgeCount('admGuruBadge', pendingGuruCnt);
    var modCount = (ant.pendingSaran || 0) + (ant.pendingUsulan || 0) + (ant.pendingKarya || 0);
    setTabBadgeCount('admModerasiBadge', modCount);

    if (_prevPendingLoanCount !== null && reqs.length > _prevPendingLoanCount) {
      toast('Notifikasi: Ada ' + reqs.length + ' pengajuan peminjaman baru menunggu Approve!', { queue: true });
    }
    if (_prevPendingMemberCount !== null && regs.length > _prevPendingMemberCount) {
      toast('Notifikasi: Ada ' + regs.length + ' pendaftar anggota baru menunggu Approve!', { queue: true });
    }
    _prevPendingLoanCount = reqs.length;
    _prevPendingMemberCount = regs.length;

    var box = $('adminNotifWrap');
    if (!box) return;
    var agToday = ant.agendaHariIni || 0;
    var agNext = ant.agendaMendatang || 0;
    var srnCnt = ant.pendingSaran || 0;
    if (!reqs.length && !regs.length && !agToday && !srnCnt) {
      box.classList.add('hide');
      box.innerHTML = '';
      return;
    }
    box.classList.remove('hide');

    var regListHtml = '';
    if (regs.length) {
      regListHtml += '<div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span style="font-size:0.84rem;font-weight:700;color:var(--pri)">Pendaftar Anggota Baru (' + regs.length + ')</span>' +
        (regs.length > 1 ? '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminApproveSemuaPendaftar()">Approve Semua Pendaftar (' + regs.length + ')</button>' : '') +
      '</div><div class="notif-list">';
      regs.slice(0, 10).forEach(function (reg) {
        var isGr = reg.role === 'Guru';
        var roleTag = isGr ? '<span class="tag tag-warn">Guru/TU</span>' : '<span class="tag">Siswa</span>';
        var idLbl = isGr ? 'NIP/ID' : 'NIS';
        regListHtml += '<div class="notif-item">' +
          '<div style="min-width:220px;flex:1">' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' + roleTag + ' <strong>' + esc(reg.nama) + '</strong> <small style="color:var(--tx-mut)">(' + idLbl + ': ' + esc(reg.nis) + ' · ' + esc(reg.kelasJabatan || reg.tingkat) + ')</small></div>' +
            '<div style="font-size:0.82rem;color:var(--tx-mut);margin-top:3px">' + (reg.wa ? ('WA: ' + esc(reg.wa) + ' · ') : '') + 'Daftar: ' + esc(reg.tglDaftar || '-') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminApprovePendaftar(\'' + esc(reg.nis) + '\')">Approve (Aktifkan)</button>' +
            '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminRejectPendaftar(\'' + esc(reg.nis) + '\',\'' + esc(reg.nama) + '\')">Tolak</button>' +
          '</div>' +
        '</div>';
      });
      regListHtml += '</div>';
    }

    var loanListHtml = '';
    if (reqs.length) {
      loanListHtml += '<div style="margin-top:12px;font-size:0.84rem;font-weight:700;color:var(--pri)">Pengajuan Peminjaman Buku (' + reqs.length + ')</div><div class="notif-list">';
      reqs.slice(0, 10).forEach(function (req) {
        var roleTag = req.role === 'Guru' ? '<span class="tag tag-warn">Guru/TU</span>' : '<span class="tag">Siswa</span>';
        loanListHtml += '<div class="notif-item">' +
          '<div style="min-width:220px;flex:1">' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' + roleTag + ' <strong>' + esc(req.namaPeminjam) + '</strong> <small style="color:var(--tx-mut)">(' + esc(req.kelasJabatan || req.nis) + ')</small></div>' +
            '<div style="font-size:0.86rem;margin-top:3px">Mengajukan pinjam: <strong>' + esc(req.judul) + '</strong> <small>(' + esc(req.idBuku) + ' · ' + esc(req.tglBooking) + ')</small></div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.prosesBookingJadiPinjam(\'' + esc(req.idBuku) + '\',\'' + esc(req.nis) + '\')">Approve Pinjam</button>' +
            '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminBatalBooking(\'' + esc(req.id) + '\')">Tolak</button>' +
          '</div>' +
        '</div>';
      });
      loanListHtml += '</div>';
    }

    var summaryParts = [];
    if (regs.length) summaryParts.push(regs.length + ' pendaftar baru');
    if (reqs.length) summaryParts.push(reqs.length + ' pengajuan pinjam');
    if (srnCnt) summaryParts.push(srnCnt + ' saran baru');
    if (agToday) summaryParts.push(agToday + ' agenda hari ini');
    if (!summaryParts.length) summaryParts.push('Pantau agenda terjadwal');

    var agendaStrip = (agToday || agNext || srnCnt)
      ? '<div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:0.83rem;color:var(--tx-mut)">' +
          '<span>Agenda Aktif: <strong>' + agToday + ' hari ini</strong> · <strong>' + agNext + ' mendatang</strong>' + (srnCnt ? ' · <strong>' + srnCnt + ' saran belum dibaca</strong>' : '') + '</span>' +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.switchAdminTab(\'moderasi\')">Kelola Agenda &amp; Saran</button>' +
        '</div>'
      : '';

    box.innerHTML = '<div class="notif-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<div><strong style="color:var(--pri)">Notifikasi Petugas: ' + summaryParts.join(' · ') + '</strong></div>' +
        '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.refreshAdminNotifs(true)">Cek Notifikasi</button>' +
      '</div>' +
      agendaStrip +
      regListHtml +
      loanListHtml +
    '</div>';
  }

  function switchAdminTab(tab) {
    document.querySelectorAll('[data-atab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-atab') === tab);
    });
    ['sirkulasi', 'katalog', 'anggota', 'guru', 'moderasi', 'backup', 'pengaturan'].forEach(function (t) {
      if ($('atab-' + t)) $('atab-' + t).classList.toggle('hide', t !== tab);
    });
  }

  function renderAdminSirkulasi() {
    var defHari = _publicConfig.hariPinjam || 5;
    $('atab-sirkulasi').innerHTML =
      '<div class="panel" style="margin-bottom:16px">' +
        '<h3 style="margin:0 0 12px">Catat Peminjaman Baru</h3>' +
        '<div class="form-grid cols-4">' +
          '<input id="admPjmBuku" placeholder="Kode Buku (mis. B001)">' +
          '<input id="admPjmNis" placeholder="NIS Siswa / NIP / ID Guru (GRU-...)">' +
          '<select id="admPjmHari"><option value="">Durasi: Pengaturan (' + defHari + ' Hari)</option><option value="2">2 Hari</option><option value="3">3 Hari</option><option value="4">4 Hari</option><option value="5">5 Hari</option><option value="6">6 Hari</option></select>' +
          '<button class="btn" type="button" onclick="OB_APP.adminPinjam()">Pinjamkan Buku</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<div class="sec-head" style="margin-bottom:12px">' +
          '<h3 style="margin:0">Daftar Peminjaman</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<input id="admPjmQ" placeholder="Cari buku / NIS / NIP / nama..." style="width:210px">' +
            '<select id="admPjmStatus" style="width:150px" onchange="OB_APP.loadAdminPinjaman(1)"><option value="Dipinjam">Dipinjam</option><option value="">Semua Status</option><option value="Dikembalikan">Dikembalikan</option></select>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminPinjaman(1,true)">Cari</button>' +
          '</div>' +
        '</div>' +
        '<div id="admPjmTableWrap">Memuat data peminjaman...</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="sec-head" style="margin-bottom:12px">' +
          '<h3 style="margin:0">Notifikasi &amp; Antrean Pengajuan Peminjaman (Siswa &amp; Guru/TU)</h3>' +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminBooking(true)">Segarkan</button>' +
        '</div>' +
        '<div id="admBkgWrap">Memuat antrean pengajuan...</div>' +
      '</div>';

    loadAdminPinjaman(1);
    loadAdminBooking();
  }

  function loadAdminPinjaman(page, force) {
    _adminPinjamPage = page || 1;
    var q = ($('admPjmQ') ? $('admPjmQ').value : '').trim();
    var st = ($('admPjmStatus') ? $('admPjmStatus').value : 'Dipinjam');
    var extDays = _publicConfig.hariPinjam || 5;
    window.OB_API.call('getAdminPinjaman', { q: q, status: st, page: _adminPinjamPage, limit: 15 }, { cacheKey: 'admin:pjm:' + _adminPinjamPage + '|' + q + '|' + st, forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!rows.length) {
          $('admPjmTableWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Tidak ada data peminjaman sesuai filter.</p>';
          return;
        }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Buku</th><th>Peminjam</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          html += '<tr>' +
            '<td><strong>' + esc(r.id) + '</strong></td>' +
            '<td>' + esc(r.judul) + ' <small>(' + esc(r.idBuku) + ')</small></td>' +
            '<td>' + esc(r.peminjam) + '</td>' +
            '<td><span class="tag ' + (r.terlambat ? 'tag-err' : '') + '">' + esc(r.jatuhTempo) + (r.terlambat ? ' Telat' : '') + '</span></td>' +
            '<td>' + esc(r.status) + '</td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              (r.status === 'Dipinjam' ? '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminKembali(\'' + esc(r.id) + '\')">Kembali</button><button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminPerpanjang(\'' + esc(r.id) + '\')">+' + extDays + ' Hari</button>' : '-') +
            '</td></tr>';
        });
        html += '</tbody></table></div>' + buildPagerHtml(res, 'OB_APP.loadAdminPinjaman');
        $('admPjmTableWrap').innerHTML = html;
      })
      .catch(function (err) { toast(err.message); });
  }

  function loadAdminBooking(force) {
    window.OB_API.call('getAdminBooking', { page: 1, limit: 20 }, { cacheKey: 'admin:bkg', forceRefresh: !!force })
      .then(function (res) {
        var rows = (res.items || []).filter(function (b) { return b.status === 'Menunggu'; });
        if (!rows.length) {
          $('admBkgWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Tidak ada pengajuan peminjaman / booking aktif.</p>';
          return;
        }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID Pengajuan</th><th>Buku</th><th>Pemohon</th><th>Batas Ambil</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (b) {
          html += '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.judul) + ' (' + esc(b.idBuku) + ')</td><td>' + esc(b.pemesan) + '</td><td>' + esc(b.batasAmbil) + '</td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.prosesBookingJadiPinjam(\'' + esc(b.idBuku) + '\',\'' + esc(b.nis) + '\')">Approve Pinjam</button>' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminBatalBooking(\'' + esc(b.id) + '\')">Tolak</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>';
        $('admBkgWrap').innerHTML = html;
      })
      .catch(function () {});
  }

  function adminPinjam() {
    var idBuku = ($('admPjmBuku').value || '').trim().toUpperCase();
    var nis = ($('admPjmNis').value || '').trim();
    var hari = ($('admPjmHari') ? $('admPjmHari').value : '');
    window.OB_API.call('pinjamBuku', { idBuku: idBuku, nis: nis, hariPinjam: hari || undefined })
      .then(function (res) {
        toast(res.message);
        $('admPjmBuku').value = '';
        $('admPjmNis').value = '';
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        window.OB_API.clearCache('public:');
        loadAdminPinjaman(1, true);
        loadAdminBooking(true);
        refreshAdminNotifs(false);
        loadOpac(_opacPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function prosesBookingJadiPinjam(idBuku, nis) {
    window.OB_API.call('pinjamBuku', { idBuku: idBuku, nis: nis, catatan: 'Approve Pengajuan Online' })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        window.OB_API.clearCache('public:');
        loadAdminPinjaman(1, true);
        loadAdminBooking(true);
        refreshAdminNotifs(false);
        loadOpac(_opacPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminBatalBooking(id) {
    window.OB_API.call('batalBooking', { idBooking: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        loadAdminBooking(true);
        refreshAdminNotifs(false);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminKembali(id) {
    window.OB_API.call('kembaliBuku', { idPinjam: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        loadAdminPinjaman(_adminPinjamPage, true);
        loadOpac(_opacPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminPerpanjang(id) {
    window.OB_API.call('perpanjangPinjam', { idPinjam: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        loadAdminPinjaman(_adminPinjamPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  // --- Admin Tab: Katalog & Koleksi Baca Online ---

  function renderAdminKatalogTab() {
    $('atab-katalog').innerHTML =
      '<div class="form-grid cols-2" style="margin-bottom:16px">' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 12px">Tambah / Perbarui Buku Cetak</h3>' +
          '<div class="form-grid">' +
            '<input id="admBkId" placeholder="Kode Buku (kosongkan = otomatis BK-YYYYMM-XXX)">' +
            '<input id="admBkJudul" placeholder="Judul Buku *">' +
            '<input id="admBkPengarang" placeholder="Pengarang">' +
            '<div class="form-grid cols-2">' +
              '<select id="admBkKat"><option>Fiksi</option><option>Nonfiksi</option><option>Pelajaran</option><option>Referensi</option><option>E-Book</option><option>Digital</option></select>' +
              '<input id="admBkStok" type="number" min="1" value="1" placeholder="Stok">' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<input id="admBkPenerbit" placeholder="Penerbit">' +
              '<input id="admBkTahun" type="number" placeholder="Tahun">' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<input id="admBkRak" placeholder="Lokasi Rak (mis. Rak A1)">' +
              '<input id="admBkIsbn" placeholder="ISBN (opsional)">' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<input id="admBkKlas" placeholder="No. Klas DDC (mis. 020 / 813, opsional)">' +
              '<input id="admBkKota" placeholder="Kota Terbit (mis. Jakarta, opsional)">' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<input id="admBkEdisi" placeholder="Edisi / Cetakan (mis. Cet. 1)">' +
              '<input id="admBkKolasi" placeholder="Kolasi (mis. 240 hlm. ; 24 cm.)">' +
            '</div>' +
            '<input id="admBkLink" placeholder="Link Baca Online E-Book (opsional)">' +
            '<button class="btn" type="button" onclick="OB_APP.adminSimpanBuku()">Simpan Buku</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 12px">Tambah Koleksi Portal Baca Online (Publik)</h3>' +
          '<div class="form-grid">' +
            '<input id="admDigJudul" placeholder="Judul E-Book / Platform *">' +
            '<div class="form-grid cols-2">' +
              '<select id="admDigKat"><option>E-Book</option><option>Digital</option><option>Pelajaran</option><option>Referensi</option><option>Fiksi</option><option>Nonfiksi</option></select>' +
              '<select id="admDigTingkat"><option>Semua</option><option>Kelas 7</option><option>Kelas 8</option><option>Kelas 9</option></select>' +
            '</div>' +
            '<input id="admDigLink" placeholder="URL Tautan Baca Online (https://...) *">' +
            '<input id="admDigSumber" placeholder="Sumber / Penerbit (mis. Kemendikdasmen)">' +
            '<textarea id="admDigDesk" rows="2" placeholder="Deskripsi singkat bacaan..."></textarea>' +
            '<button class="btn btn-acc" type="button" onclick="OB_APP.adminSimpanDigital()">Simpan ke Portal Baca Online</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<div class="sec-head" style="margin-bottom:10px">' +
          '<div><h3 style="margin:0">Kelola Daftar Buku &amp; Katalog Kartu (7,5 × 12,5 cm)</h3><p style="margin:2px 0 0;font-size:0.8rem;color:var(--tx-mut)">Setiap buku otomatis memiliki Kartu Katalog standar perpustakaan (siap lihat, unduh PNG, atau cetak PDF massal).</p></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<select id="admKatPrintPaper" style="width:auto;min-width:170px"><option value="a4-p">A4 Portrait (3 kat/hal)</option><option value="a4-l">A4 Landscape (4 kat/hal)</option><option value="f4-p">F4 Portrait (3 kat/hal)</option><option value="f4-l">F4 Landscape (4 kat/hal)</option></select>' +
            '<button class="btn btn-acc btn-sm" type="button" onclick="OB_APP.adminPrintAllBookCatalog()">Cetak Semua Katalog Buku</button>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminKatalogList(1,true)">Segarkan</button>' +
          '</div>' +
        '</div>' +
        '<div id="admKatListWrap">Memuat...</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="sec-head" style="margin-bottom:10px"><h3 style="margin:0">Kelola Koleksi Portal Baca Online</h3><button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminDigitalList(true)">Segarkan</button></div>' +
        '<div id="admDigListWrap">Memuat...</div>' +
      '</div>';

    loadAdminKatalogList(1);
    loadAdminDigitalList();
  }

  function loadAdminKatalogList(page, force) {
    _adminKatalogPage = page || 1;
    window.OB_API.call('getKatalogBuku', { page: _adminKatalogPage, limit: 15 }, { cacheKey: 'admin:kat:' + _adminKatalogPage, forceRefresh: !!force })
      .then(function (res) {
        var items = res.items || [];
        if (!items.length) {
          $('admKatListWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada buku terdaftar.</p>';
          return;
        }
        window._admLastBooks = items;
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode</th><th>Judul &amp; No. Panggil</th><th>Kategori</th><th>Rak</th><th>Stok</th><th>Aksi</th></tr></thead><tbody>';
        items.forEach(function (b, idx) {
          html += '<tr><td><strong>' + esc(b.id) + '</strong></td><td>' + esc(b.judul) + '<br><small style="color:var(--tx-mut)">DDC: ' + esc(b.ddcAuto || '020') + ' · ' + esc(b.pengarang || '-') + '</small></td><td>' + esc(b.kategori) + '</td><td>' + esc(b.lokasi || '-') + '</td><td>' + esc(b.sisaTersedia) + '/' + esc(b.stok) + '</td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-acc btn-sm" type="button" onclick="OB_APP.openBookCatalog(\'admin\',' + idx + ')">Kartu Katalog</button>' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminEditBuku(' + idx + ')">Edit</button>' +
              '<button class="btn btn-danger btn-sm" type="button" onclick="OB_APP.adminHapusBuku(\'' + esc(b.id) + '\')">Hapus</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>' + buildPagerHtml(res, 'OB_APP.loadAdminKatalogList');
        $('admKatListWrap').innerHTML = html;
      })
      .catch(function () {});
  }

  function adminEditBuku(idx) {
    var b = (window._admLastBooks || [])[idx];
    if (!b) return;
    $('admBkId').value = b.id || '';
    $('admBkJudul').value = b.judul || '';
    $('admBkPengarang').value = b.pengarang || '';
    $('admBkKat').value = b.kategori || 'Fiksi';
    $('admBkStok').value = b.stok || 1;
    $('admBkPenerbit').value = b.penerbit || '';
    $('admBkTahun').value = b.tahun || '';
    $('admBkRak').value = b.lokasi || '';
    $('admBkIsbn').value = b.isbn || '';
    if ($('admBkKlas')) $('admBkKlas').value = b.noKlas || '';
    if ($('admBkKota')) $('admBkKota').value = b.kotaTerbit || '';
    if ($('admBkEdisi')) $('admBkEdisi').value = b.edisi || '';
    if ($('admBkKolasi')) $('admBkKolasi').value = b.kolasi || '';
    $('admBkLink').value = b.linkBaca || '';
    $('admBkJudul').focus();
    toast('Data buku ' + b.id + ' dimuat ke form. Edit lalu klik Simpan Buku.');
  }

  function loadAdminDigitalList(force) {
    window.OB_API.call('getKoleksiDigital', { page: 1, limit: 30 }, { cacheKey: 'admin:diglist', forceRefresh: !!force })
      .then(function (res) {
        var items = res.items || [];
        if (!items.length) {
          $('admDigListWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada koleksi baca online.</p>';
          return;
        }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Judul</th><th>Kategori</th><th>Jenjang</th><th>Hapus</th></tr></thead><tbody>';
        items.forEach(function (d) {
          html += '<tr><td>' + esc(d.id) + '</td><td><strong>' + esc(d.judul) + '</strong></td><td>' + esc(d.kategori) + '</td><td>' + esc(d.tingkat) + '</td>' +
            '<td><button class="btn btn-danger btn-sm" type="button" onclick="OB_APP.adminHapusDigital(\'' + esc(d.id) + '\')">Hapus</button></td></tr>';
        });
        html += '</tbody></table></div>';
        $('admDigListWrap').innerHTML = html;
      })
      .catch(function () {});
  }

  function adminHapusDigital(id) {
    if (!confirm('Hapus koleksi baca online ' + id + '?')) return;
    window.OB_API.call('hapusDigital', { id: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminDigitalList(true);
        loadDigital(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminSimpanBuku() {
    var payload = {
      id: ($('admBkId').value || '').trim(),
      judul: ($('admBkJudul').value || '').trim(),
      pengarang: ($('admBkPengarang').value || '').trim(),
      kategori: $('admBkKat').value,
      stok: $('admBkStok').value,
      penerbit: ($('admBkPenerbit').value || '').trim(),
      tahun: ($('admBkTahun').value || '').trim(),
      lokasi: ($('admBkRak').value || '').trim(),
      isbn: ($('admBkIsbn').value || '').trim(),
      noKlas: ($('admBkKlas') ? $('admBkKlas').value : '').trim(),
      kotaTerbit: ($('admBkKota') ? $('admBkKota').value : '').trim(),
      edisi: ($('admBkEdisi') ? $('admBkEdisi').value : '').trim(),
      kolasi: ($('admBkKolasi') ? $('admBkKolasi').value : '').trim(),
      linkBaca: ($('admBkLink').value || '').trim()
    };
    window.OB_API.call('simpanBuku', { buku: payload })
      .then(function (res) {
        toast(res.message);
        ['admBkId', 'admBkJudul', 'admBkKlas', 'admBkKota', 'admBkEdisi', 'admBkKolasi'].forEach(function (fid) {
          if ($(fid)) $(fid).value = '';
        });
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        window.OB_API.clearCache('public:');
        loadAdminKatalogList(1, true);
        loadOpac(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminHapusBuku(id) {
    if (!confirm('Hapus buku kode ' + id + '?')) return;
    window.OB_API.call('hapusBuku', { id: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        loadAdminKatalogList(_adminKatalogPage, true);
        loadOpac(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminSimpanDigital() {
    var item = {
      judul: ($('admDigJudul').value || '').trim(),
      kategori: $('admDigKat').value,
      tingkat: $('admDigTingkat').value,
      link: ($('admDigLink').value || '').trim(),
      sumber: ($('admDigSumber').value || '').trim(),
      deskripsi: ($('admDigDesk').value || '').trim(),
      aksesPublik: 'YA'
    };
    window.OB_API.call('simpanDigital', { item: item })
      .then(function (res) {
        toast(res.message);
        $('admDigJudul').value = '';
        $('admDigLink').value = '';
        $('admDigDesk').value = '';
        window.OB_API.clearCache('public:');
        window.OB_API.clearCache('admin:diglist');
        loadAdminDigitalList(true);
        loadDigital(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  // --- Admin Tab: Anggota & Import Langsung Excel ---

  function buildPaperSelectHtml(id) {
    return '<select id="' + id + '" style="width:auto;min-width:190px">' +
      '<option value="a4-p">A4 Portrait (KTP 8/hal)</option>' +
      '<option value="f4-p">F4 Portrait (KTP 10/hal)</option>' +
      '<option value="a4-l">A4 Landscape (KTP 9/hal)</option>' +
      '<option value="f4-l">F4 Landscape (KTP 9/hal)</option>' +
    '</select>';
  }

  function bindDropzone(elId, onFile) {
    var dz = $(elId);
    if (!dz) return;
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('drag-over'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('drag-over'); });
    dz.addEventListener('drop', function (e) {
      e.preventDefault();
      dz.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFile(e.dataTransfer.files[0]);
      }
    });
  }

  function renderAdminAnggotaTab() {
    $('atab-anggota').innerHTML =
      '<div class="panel" style="margin-bottom:16px">' +
        '<div class="sec-head" style="margin-bottom:10px">' +
          '<div><h3 style="margin:0">Import Langsung Daftar Anggota Siswa dari Excel (.xlsx / .xls / .csv)</h3>' +
          '<p style="margin:3px 0 0;font-size:0.85rem;color:var(--tx-mut)">Siswa yang diimpor otomatis menjadi anggota terdaftar (akses masuk via <strong>NIS + Tingkat Kelas 7/8/9</strong>).</p></div>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.downloadExcelTemplate()">Unduh Template CSV</button>' +
        '</div>' +
        '<div id="excelDropzone" class="dropzone" onclick="document.getElementById(\'excelFileInput\').click()">' +
          '<input id="excelFileInput" type="file" accept=".xlsx,.xls,.csv" class="hide" onchange="OB_APP.handleExcelFile(this.files[0])">' +
          '<div style="color:var(--pri-mid);margin-bottom:6px">' + iconSvg('upload', 28) + '</div>' +
          '<strong>Klik untuk memilih file Excel / CSV, atau tarik file ke area ini</strong>' +
          '<p style="margin:4px 0 0;font-size:0.82rem;color:var(--tx-mut)">Kolom yang dibaca: <code>NIS</code>, <code>Nama</code>, <code>Kelas</code> (mis. 7A/8B/9C), <code>Tingkat</code> (Kelas 7/8/9 — otomatis terdeteksi dari kolom Kelas jika kosong), <code>WA</code> (opsional).</p>' +
        '</div>' +
        '<div id="excelPreviewArea" class="hide" style="margin-top:16px"></div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<h3 style="margin:0 0 12px">Tambah Anggota Siswa Satuan</h3>' +
        '<div class="form-grid cols-3">' +
          '<input id="admAngNis" placeholder="NIS *">' +
          '<input id="admAngNama" placeholder="Nama Lengkap *">' +
          '<select id="admAngTingkat"><option value="Kelas 7">Kelas 7</option><option value="Kelas 8">Kelas 8</option><option value="Kelas 9">Kelas 9</option></select>' +
          '<input id="admAngKelas" placeholder="Rombel / Kelas (mis. 7A)">' +
          '<input id="admAngWa" placeholder="No. WA (opsional)">' +
          '<button class="btn" type="button" onclick="OB_APP.adminSimpanAnggota()">Simpan Anggota</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="sec-head" style="margin-bottom:12px">' +
          '<h3 style="margin:0">Daftar Anggota Siswa Terdaftar</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<input id="admAngQ" placeholder="Cari NIS / nama / kelas..." style="width:180px">' +
            '<select id="admAngFilterTingkat" style="width:130px" onchange="OB_APP.loadAdminAnggota(1)"><option value="">Semua Tingkat</option><option>Kelas 7</option><option>Kelas 8</option><option>Kelas 9</option></select>' +
            '<select id="admAngFilterStatus" style="width:145px" onchange="OB_APP.loadAdminAnggota(1)"><option value="">Semua Status</option><option value="Menunggu">Menunggu ACC</option><option value="BelumAktivasi">Belum Aktivasi</option><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option></select>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminAnggota(1,true)">Cari</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--bd);margin-bottom:14px">' +
          '<div style="font-size:0.86rem"><strong>Cetak Kartu Standar KTP (85,6 × 53,98 mm · QR + Barcode)</strong><br><span style="color:var(--tx-mut);font-size:0.8rem">Pilih sasaran cetak &amp; kertas A4/F4 Portrait presisi (tanpa potongan baris) lengkap dengan footer resmi.</span></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<select id="admPrintTingkat" style="width:auto;min-width:190px"><option value="">Semua Siswa (Cetak All Siswa)</option><option value="Kelas 7">Cetak Per Tingkat: Kelas 7</option><option value="Kelas 8">Cetak Per Tingkat: Kelas 8</option><option value="Kelas 9">Cetak Per Tingkat: Kelas 9</option><option value="ALL_WITH_GURU">Semua Siswa + Guru &amp; TU</option></select>' +
            buildPaperSelectHtml('admPrintPaper') +
            '<button class="btn btn-acc btn-sm" type="button" onclick="OB_APP.adminPrintMassCards()">Cetak Kartu Massal (PDF)</button>' +
          '</div>' +
        '</div>' +
        '<div class="bulk-action-bar">' +
          '<div style="font-size:0.84rem"><strong>Aktivasi Massal Keanggotaan Siswa</strong><br><span style="color:var(--tx-mut);font-size:0.79rem">Mengaktifkan semua akun Siswa berstatus BelumAktivasi / Menunggu sesuai filter di atas.</span></div>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
            '<label class="inline-check"><input id="admAngIncludeNonaktif" type="checkbox"> Sertakan Nonaktif</label>' +
            '<button id="btnAktifkanAllSiswa" class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminAktifkanSemua(\'Siswa\')">Aktifkan All Siswa</button>' +
          '</div>' +
        '</div>' +
        '<div id="admAngTableWrap">Memuat...</div>' +
      '</div>';

    bindDropzone('excelDropzone', handleExcelFile);
    loadAdminAnggota(1);
  }

  function renderAdminGuruTab() {
    var wrap = $('atab-guru');
    if (!wrap) return;
    wrap.innerHTML =
      '<div class="panel" style="margin-bottom:16px">' +
        '<div class="sec-head" style="margin-bottom:10px">' +
          '<div><h3 style="margin:0">Import Daftar Guru &amp; TU dari Excel (.xlsx / .xls / .csv)</h3>' +
          '<p style="margin:3px 0 0;font-size:0.85rem;color:var(--tx-mut)">Login Guru/TU dengan NIP: <strong>NIP + 4 angka terakhir NIP</strong>. Guru/TU tanpa NIP: kosongkan kolom NIP saat impor (otomatis dibuatkan ID <code>GRU-YYYYMM-XXX</code>), masuk via <strong>Nama Lengkap + password <code>1234</code></strong>.</p></div>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.downloadGuruTemplate()">Unduh Template CSV Guru</button>' +
        '</div>' +
        '<div id="guruDropzone" class="dropzone" onclick="document.getElementById(\'guruExcelFileInput\').click()">' +
          '<input id="guruExcelFileInput" type="file" accept=".xlsx,.xls,.csv" class="hide" onchange="OB_APP.handleGuruExcelFile(this.files[0])">' +
          '<div style="color:var(--pri-mid);margin-bottom:6px">' + iconSvg('upload', 28) + '</div>' +
          '<strong>Klik untuk memilih file Excel / CSV Guru &amp; TU, atau tarik file ke area ini</strong>' +
          '<p style="margin:4px 0 0;font-size:0.82rem;color:var(--tx-mut)">Kolom yang dibaca: <code>NIP</code> (opsional — kosongkan jika non-NIP), <code>Nama</code> (wajib), <code>Jabatan</code> / Mapel, <code>WA</code> (opsional).</p>' +
        '</div>' +
        '<div id="guruExcelPreviewArea" class="hide" style="margin-top:16px"></div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<h3 style="margin:0 0 12px">Tambah Guru / Tenaga Kependidikan (TU)</h3>' +
        '<div class="form-grid cols-3">' +
          '<input id="admGuruNip" placeholder="NIP (kosongkan jika tidak punya NIP)">' +
          '<input id="admGuruNama" placeholder="Nama Lengkap &amp; Gelar *">' +
          '<input id="admGuruJabatan" placeholder="Jabatan / Mapel (mis. Guru IPA / Staf TU)">' +
          '<input id="admGuruWa" placeholder="No. WA (opsional)">' +
          '<div></div>' +
          '<button class="btn" type="button" onclick="OB_APP.adminSimpanGuru()">Simpan Guru / TU</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="sec-head" style="margin-bottom:12px">' +
          '<h3 style="margin:0">Daftar Keanggotaan Guru &amp; TU</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<input id="admGuruQ" placeholder="Cari NIP / ID / nama / jabatan..." style="width:210px">' +
            '<select id="admGuruFilterStatus" style="width:145px" onchange="OB_APP.loadAdminGuru(1)"><option value="">Semua Status</option><option value="Menunggu">Menunggu ACC</option><option value="BelumAktivasi">Belum Aktivasi</option><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option></select>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.loadAdminGuru(1,true)">Cari</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--bd);margin-bottom:14px">' +
          '<div style="font-size:0.86rem"><strong>Cetak Kartu Standar KTP Guru &amp; TU (85,6 × 53,98 mm · QR + Barcode)</strong><br><span style="color:var(--tx-mut);font-size:0.8rem">Ketentuan pinjam sama dengan siswa (maks. 2 buku). Gunakan format A4/F4 Portrait presisi.</span></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            buildPaperSelectHtml('admGuruPrintPaper') +
            '<button class="btn btn-acc btn-sm" type="button" onclick="OB_APP.adminPrintMassCards(\'Guru\')">Cetak Semua Kartu Guru &amp; TU (PDF)</button>' +
          '</div>' +
        '</div>' +
        '<div class="bulk-action-bar">' +
          '<div style="font-size:0.84rem"><strong>Aktivasi Massal Keanggotaan Guru &amp; TU</strong><br><span style="color:var(--tx-mut);font-size:0.79rem">Mengaktifkan semua akun Guru &amp; TU berstatus BelumAktivasi / Menunggu sesuai filter di atas.</span></div>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
            '<label class="inline-check"><input id="admGuruIncludeNonaktif" type="checkbox"> Sertakan Nonaktif</label>' +
            '<button id="btnAktifkanAllGuru" class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminAktifkanSemua(\'Guru\')">Aktifkan All Guru &amp; TU</button>' +
          '</div>' +
        '</div>' +
        '<div id="admGuruTableWrap">Memuat...</div>' +
      '</div>';

    bindDropzone('guruDropzone', handleGuruExcelFile);
    loadAdminGuru(1);
  }

  function triggerDownloadCsv(filename, csvText) {
    var blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function downloadExcelTemplate() {
    triggerDownloadCsv(
      'template-anggota-siswa-spensago.csv',
      'NIS,Nama,Kelas,Tingkat,WA\n20260701,Ahmad Fajar Pratama,7A,Kelas 7,081234567890\n20260801,Siti Nurhaliza,8B,Kelas 8,081234567891\n20260901,Budi Santoso,9C,Kelas 9,081234567892\n'
    );
  }

  function downloadGuruTemplate() {
    triggerDownloadCsv(
      'template-guru-tu-spensago.csv',
      'NIP,Nama,Jabatan,WA\n198501012010011001,Drs. Ahmad Fauzi M.Pd,Guru Bahasa Indonesia,081234567890\n,Siti Aminah S.Pd,Guru BK / Non-NIP,081234567891\n,Budi Santoso,Staf Tata Usaha / Non-NIP,081234567892\n'
    );
  }

  function ensureSheetJsLoaded() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      script.onload = function () { resolve(window.XLSX); };
      script.onerror = function () { reject(new Error('Gagal memuat pembaca Excel (.xlsx). Gunakan format .csv atau periksa koneksi internet.')); };
      document.head.appendChild(script);
    });
  }

  function inferTingkatClient(val) {
    var s = String(val || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (!s) return '';
    if (s.indexOf('7') > -1 || s.indexOf('VII ') === 0 || s === 'VII') return 'Kelas 7';
    if (s.indexOf('8') > -1 || s.indexOf('VIII') > -1) return 'Kelas 8';
    if (s.indexOf('9') > -1 || s.indexOf('IX') > -1) return 'Kelas 9';
    return '';
  }

  function parseCsvFallback(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim() !== ''; });
    if (lines.length < 2) return [];
    var sep = lines[0].indexOf(';') > -1 ? ';' : ',';
    function splitRow(line) {
      var res = [];
      var cur = '';
      var inQ = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i);
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === sep && !inQ) { res.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      res.push(cur.trim());
      return res;
    }
    var headers = splitRow(lines[0]);
    var objs = [];
    for (var r = 1; r < lines.length; r++) {
      var cols = splitRow(lines[r]);
      var obj = {};
      for (var c = 0; c < headers.length; c++) {
        obj[headers[c]] = cols[c] || '';
      }
      objs.push(obj);
    }
    return objs;
  }

  function pickExcelCol(normObj, exactKeys, substrKeys) {
    for (var i = 0; i < exactKeys.length; i++) {
      if (normObj[exactKeys[i]]) return normObj[exactKeys[i]];
    }
    var keys = Object.keys(normObj);
    for (var j = 0; j < substrKeys.length; j++) {
      for (var k = 0; k < keys.length; k++) {
        if (keys[k].indexOf(substrKeys[j]) > -1 && normObj[keys[k]]) return normObj[keys[k]];
      }
    }
    return '';
  }

  function cleanWaClient(val) {
    var s = String(val || '').replace(/[\s\-().]+/g, '').trim();
    if (!s) return '';
    if (/^8\d{8,12}$/.test(s)) s = '0' + s;
    if (s.indexOf('628') === 0 && s.length >= 11) s = '0' + s.substring(2);
    return s;
  }

  function normalizeRowKeys(row) {
    var norm = {};
    Object.keys(row).forEach(function (k) {
      norm[String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '')] = String(row[k] === null || row[k] === undefined ? '' : row[k]).trim();
    });
    return norm;
  }

  function normalizeImportedRows(rawList) {
    var out = [];
    rawList.forEach(function (row) {
      var norm = normalizeRowKeys(row);
      var nis = pickExcelCol(norm, ['nis', 'nisn', 'nomorinduk', 'id'], []);
      var nama = pickExcelCol(norm, ['nama', 'namalengkap', 'namasiswa', 'siswa'], ['nama']);
      var kelas = pickExcelCol(norm, ['kelas', 'rombel', 'kelassiswa'], ['kelas', 'rombel']);
      var tingkat = inferTingkatClient(pickExcelCol(norm, ['tingkat', 'jenjang'], []) || kelas);
      var wa = cleanWaClient(pickExcelCol(norm, ['wa', 'nowa', 'nomorwa', 'whatsapp', 'nowhatsapp', 'hp', 'nohp', 'nomorhp', 'telepon', 'notelp', 'telp'], ['whatsapp', 'wa', 'hp', 'telp']));
      if (!nis && !nama) return;
      out.push({
        nis: nis,
        nama: nama,
        kelas: kelas || tingkat,
        tingkat: tingkat,
        wa: wa,
        valid: !!(nis && nama && tingkat)
      });
    });
    return out;
  }

  function normalizeImportedGuruRows(rawList) {
    var out = [];
    rawList.forEach(function (row) {
      var norm = normalizeRowKeys(row);
      var nip = pickExcelCol(norm, ['nip', 'niy', 'nik', 'nomorinduk', 'id', 'idpegawai', 'nippegawai'], ['nip']);
      var nama = pickExcelCol(norm, ['nama', 'namalengkap', 'namalengkapgelar', 'namaguru', 'guru', 'tendik', 'tu', 'pegawai'], ['nama']);
      var jabatan = pickExcelCol(norm, ['jabatan', 'jabatanmapel', 'mapeljabatan', 'mapel', 'matapelajaran', 'tugas', 'tugastambahan', 'bidang', 'bidangstudi', 'unit', 'unitkerja', 'bagian', 'posisi', 'statuskepegawaian', 'kelas'], ['jabatan', 'mapel', 'tugas', 'bidang', 'unit']) || 'Guru / TU';
      var wa = cleanWaClient(pickExcelCol(norm, ['wa', 'nowa', 'nomorwa', 'whatsapp', 'nowhatsapp', 'nomorwhatsapp', 'hp', 'nohp', 'nomorhp', 'telepon', 'notelp', 'telp', 'handphone', 'kontak'], ['whatsapp', 'wa', 'hp', 'telp']));
      if (!nip && !nama) return;
      out.push({
        nip: nip,
        nama: nama,
        jabatan: jabatan,
        wa: wa,
        valid: !!nama
      });
    });
    return out;
  }

  function readSpreadsheetFile(file, onRows) {
    if (!file) return;
    var name = (file.name || '').toLowerCase();
    if (name.slice(-4) === '.csv') {
      var readerCsv = new FileReader();
      readerCsv.onload = function (ev) {
        onRows(parseCsvFallback(ev.target.result));
      };
      readerCsv.readAsText(file);
      return;
    }

    toast('Membaca file Excel...');
    ensureSheetJsLoaded()
      .then(function (XLSX) {
        var reader = new FileReader();
        reader.onload = function (ev) {
          var wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          var firstSheet = wb.Sheets[wb.SheetNames[0]];
          var json = XLSX.utils.sheet_to_json(firstSheet, { defval: '', raw: false });
          onRows(json);
        };
        reader.readAsArrayBuffer(file);
      })
      .catch(function (err) { toast(err.message); });
  }

  function handleExcelFile(file) {
    readSpreadsheetFile(file, function (raw) {
      _excelParsedRows = normalizeImportedRows(raw);
      renderExcelPreview(file.name);
    });
  }

  function handleGuruExcelFile(file) {
    readSpreadsheetFile(file, function (raw) {
      _guruParsedRows = normalizeImportedGuruRows(raw);
      renderGuruExcelPreview(file.name);
    });
  }

  function renderExcelPreview(fileName) {
    var box = $('excelPreviewArea');
    box.classList.remove('hide');
    if (!_excelParsedRows.length) {
      box.innerHTML = '<p style="color:var(--err)">Tidak ada baris siswa yang terbaca dari file ' + esc(fileName) + '. Pastikan kolom bernama NIS, Nama, Kelas/Tingkat.</p>';
      return;
    }
    var validCount = _excelParsedRows.filter(function (x) { return x.valid; }).length;
    var invalidCount = _excelParsedRows.length - validCount;

    var html = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
      '<div><strong>Pratinjau: ' + esc(fileName) + '</strong> · <span class="tag tag-ok">' + validCount + ' valid</span> ' +
      (invalidCount ? '<span class="tag tag-err">' + invalidCount + ' tidak lengkap</span>' : '') + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<select id="excelModeUpdate" style="width:auto"><option value="skip">Lewati NIS yang sudah ada</option><option value="update">Perbarui Nama/Kelas NIS lama</option></select>' +
        '<button id="btnCommitExcel" class="btn btn-sm" type="button" onclick="OB_APP.commitExcelImport()">Impor ' + validCount + ' Siswa Sekarang</button>' +
      '</div>' +
    '</div>' +
    '<div id="excelProgressWrap" class="hide" style="margin-bottom:10px">' +
      '<div class="progress-track"><div id="excelProgressBar" class="progress-fill"></div></div>' +
      '<small id="excelProgressText" style="color:var(--tx-mut)"></small>' +
    '</div>' +
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>Tingkat</th><th>Status Baris</th></tr></thead><tbody>';

    _excelParsedRows.slice(0, 12).forEach(function (r) {
      html += '<tr><td>' + esc(r.nis || '-') + '</td><td>' + esc(r.nama || '-') + '</td><td>' + esc(r.kelas || '-') + '</td><td>' + esc(r.tingkat || '-') + '</td>' +
        '<td><span class="tag ' + (r.valid ? 'tag-ok' : 'tag-err') + '">' + (r.valid ? 'Siap Impor' : 'Perlu NIS/Nama/Tingkat 7-9') + '</span></td></tr>';
    });
    if (_excelParsedRows.length > 12) {
      html += '<tr><td colspan="5" style="color:var(--tx-mut)">... dan ' + (_excelParsedRows.length - 12) + ' baris lainnya.</td></tr>';
    }
    html += '</tbody></table></div>';
    box.innerHTML = html;
  }

  function renderGuruExcelPreview(fileName) {
    var box = $('guruExcelPreviewArea');
    box.classList.remove('hide');
    if (!_guruParsedRows.length) {
      box.innerHTML = '<p style="color:var(--err)">Tidak ada baris Guru/TU yang terbaca dari file ' + esc(fileName) + '. Pastikan minimal ada kolom Nama (NIP boleh dikosongkan).</p>';
      return;
    }
    var validCount = _guruParsedRows.filter(function (x) { return x.valid; }).length;
    var invalidCount = _guruParsedRows.length - validCount;

    var html = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
      '<div><strong>Pratinjau Guru &amp; TU: ' + esc(fileName) + '</strong> · <span class="tag tag-ok">' + validCount + ' valid</span> ' +
      (invalidCount ? '<span class="tag tag-err">' + invalidCount + ' tanpa nama</span>' : '') + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<select id="guruModeUpdate" style="width:auto"><option value="skip">Lewati yang sudah ada</option><option value="update">Perbarui Nama/Jabatan lama</option></select>' +
        '<button id="btnCommitGuruExcel" class="btn btn-sm" type="button" onclick="OB_APP.commitGuruExcelImport()">Impor ' + validCount + ' Guru/TU Sekarang</button>' +
      '</div>' +
    '</div>' +
    '<div id="guruProgressWrap" class="hide" style="margin-bottom:10px">' +
      '<div class="progress-track"><div id="guruProgressBar" class="progress-fill"></div></div>' +
      '<small id="guruProgressText" style="color:var(--tx-mut)"></small>' +
    '</div>' +
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>NIP / ID</th><th>Nama Lengkap</th><th>Jabatan / Mapel</th><th>WhatsApp</th><th>Password Awal</th><th>Status Baris</th></tr></thead><tbody>';

    _guruParsedRows.slice(0, 12).forEach(function (r) {
      var passHint = r.nip && r.nip.length >= 4 ? ('4 digit akhir (' + r.nip.slice(-4) + ')') : '1234 (Non-NIP)';
      html += '<tr><td>' + esc(r.nip || 'Auto GRU-...') + '</td><td>' + esc(r.nama || '-') + '</td><td>' + esc(r.jabatan || '-') + '</td><td>' + esc(r.wa || '-') + '</td><td>' + esc(passHint) + '</td>' +
        '<td><span class="tag ' + (r.valid ? 'tag-ok' : 'tag-err') + '">' + (r.valid ? 'Siap Impor' : 'Nama wajib diisi') + '</span></td></tr>';
    });
    if (_guruParsedRows.length > 12) {
      html += '<tr><td colspan="6" style="color:var(--tx-mut)">... dan ' + (_guruParsedRows.length - 12) + ' baris lainnya.</td></tr>';
    }
    html += '</tbody></table></div>';
    box.innerHTML = html;
  }

  function runBatchImport(opts) {
    var validRows = (opts.rows || []).filter(function (x) { return x.valid; });
    if (!validRows.length) { toast('Tidak ada baris valid untuk diimpor.'); return; }
    var modeUpdate = ($(opts.modeSelectId) ? $(opts.modeSelectId).value : 'skip');
    var btn = $(opts.btnId);
    btn.disabled = true;
    $(opts.wrapId).classList.remove('hide');

    var batchSize = 150;
    var batches = [];
    for (var i = 0; i < validRows.length; i += batchSize) {
      batches.push(validRows.slice(i, i + batchSize));
    }

    var totalIns = 0;
    var totalUpd = 0;
    var totalSkip = 0;
    var idx = 0;

    function runNext() {
      if (idx >= batches.length) {
        $(opts.barId).style.width = '100%';
        $(opts.textId).textContent = 'Selesai: +' + totalIns + ' ' + opts.label + ' baru, ' + totalUpd + ' diperbarui, ' + totalSkip + ' dilewati.';
        toast('Import selesai! +' + totalIns + ' ' + opts.label + ' baru terdaftar otomatis.');
        btn.disabled = false;
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        opts.onDone();
        return;
      }
      var pct = Math.round(((idx + 0.3) / batches.length) * 100);
      $(opts.barId).style.width = pct + '%';
      $(opts.textId).textContent = 'Mengimpor batch ' + (idx + 1) + ' dari ' + batches.length + '...';

      window.OB_API.call(opts.action, { rows: batches[idx], modeUpdate: modeUpdate })
        .then(function (res) {
          totalIns += res.inserted || 0;
          totalUpd += res.updated || 0;
          totalSkip += res.skipped || 0;
          idx++;
          runNext();
        })
        .catch(function (err) {
          btn.disabled = false;
          toast('Gagal pada batch ' + (idx + 1) + ': ' + err.message);
        });
    }
    runNext();
  }

  function commitExcelImport() {
    runBatchImport({
      rows: _excelParsedRows,
      modeSelectId: 'excelModeUpdate',
      btnId: 'btnCommitExcel',
      wrapId: 'excelProgressWrap',
      barId: 'excelProgressBar',
      textId: 'excelProgressText',
      action: 'importAnggotaBatch',
      label: 'siswa',
      onDone: function () { loadAdminAnggota(1, true); }
    });
  }

  function commitGuruExcelImport() {
    runBatchImport({
      rows: _guruParsedRows,
      modeSelectId: 'guruModeUpdate',
      btnId: 'btnCommitGuruExcel',
      wrapId: 'guruProgressWrap',
      barId: 'guruProgressBar',
      textId: 'guruProgressText',
      action: 'importGuruBatch',
      label: 'Guru/TU',
      onDone: function () { loadAdminGuru(1, true); }
    });
  }

  function formatWaCell(wa) {
    var s = String(wa || '').trim();
    if (!s) return '<small style="color:var(--tx-mut)">-</small>';
    var digits = s.replace(/[^0-9]/g, '');
    if (digits.indexOf('0') === 0) digits = '62' + digits.substring(1);
    if (digits.length >= 9) {
      return '<a href="https://wa.me/' + esc(digits) + '" target="_blank" rel="noopener" style="color:var(--ok);font-weight:700">' + esc(s) + '</a>';
    }
    return esc(s);
  }

  function renderMemberTableHtml(rows, listKey, pagerFnName, isGuruList) {
    var colId = isGuruList ? 'NIP / ID Anggota' : 'NIS';
    var colNama = isGuruList ? 'Nama Guru / TU' : 'Nama';
    var colUnit = isGuruList ? 'Jabatan / Mapel' : 'Kelas / Tingkat';
    var headWa = isGuruList ? '<th>WhatsApp</th>' : '';
    var roleArg = isGuruList ? 'Guru' : 'Siswa';
    var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>' + colId + '</th><th>' + colNama + '</th><th>' + colUnit + '</th>' + headWa + '<th>Status Akun</th><th><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>Kartu &amp; Kelola</span><button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminAktifkanSemua(\'' + roleArg + '\')">Aktifkan All</button></div></th></tr></thead><tbody>';
    rows.forEach(function (a, idx) {
      var badgeCls = a.statusAkun === 'Aktif' ? 'tag-ok' : (a.statusAkun === 'Menunggu' ? 'tag-warn' : (a.statusAkun === 'Nonaktif' ? 'tag-err' : ''));
      var namaCell = isGuruList
        ? ('<td>' + esc(a.nama) + '</td>')
        : ('<td>' + esc(a.nama) + (a.wa ? '<br><small style="color:var(--tx-mut)">' + esc(a.wa) + '</small>' : '') + '</td>');
      var unitCell = isGuruList
        ? ('<td><strong>' + esc(a.jabatan || a.kelas || 'Guru / TU') + '</strong></td><td>' + formatWaCell(a.wa) + '</td>')
        : ('<td>' + esc(a.kelas) + ' · <span class="tag">' + esc(a.tingkat) + '</span></td>');
      html += '<tr>' +
        '<td><strong>' + esc(a.nis) + '</strong></td>' +
        namaCell +
        unitCell +
        '<td><span class="tag ' + badgeCls + '">' + esc(a.statusAkun) + '</span></td>' +
        '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="btn btn-acc btn-sm" type="button" onclick="OB_APP.openCardPreview(\'' + listKey + '\',' + idx + ')">Kartu</button>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.openEditMember(\'' + listKey + '\',' + idx + ')">Ubah</button>' +
          '<button class="btn btn-danger btn-sm" type="button" onclick="OB_APP.adminHapusAnggota(\'' + listKey + '\',' + idx + ')">Hapus</button>' +
          (a.statusAkun !== 'Aktif' ? '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminUbahStatus(\'' + esc(a.nis) + '\',\'Aktif\',false)">Aktifkan</button>' : '') +
          (a.statusAkun !== 'Nonaktif' ? '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminUbahStatus(\'' + esc(a.nis) + '\',\'Nonaktif\',false)">Nonaktifkan</button>' : '') +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.adminUbahStatus(\'' + esc(a.nis) + '\',\'\',true)">Reset</button>' +
        '</td></tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  function loadAdminAnggota(page, force) {
    if (!$('admAngTableWrap')) return;
    _adminAnggotaPage = page || 1;
    var q = ($('admAngQ') ? $('admAngQ').value : '').trim();
    var tkt = ($('admAngFilterTingkat') ? $('admAngFilterTingkat').value : '');
    var st = ($('admAngFilterStatus') ? $('admAngFilterStatus').value : '');
    var key = 'admin:ang:Siswa:' + _adminAnggotaPage + '|' + q + '|' + tkt + '|' + st;

    window.OB_API.call('getAdminAnggota', { q: q, tingkat: tkt, status: st, role: 'Siswa', page: _adminAnggotaPage, limit: 20 }, { cacheKey: key, forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!rows.length) {
          _admLists.siswa = [];
          $('admAngTableWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Tidak ada anggota siswa sesuai filter.</p>';
          return;
        }
        _admLists.siswa = rows;
        $('admAngTableWrap').innerHTML = renderMemberTableHtml(rows, 'siswa', 'OB_APP.loadAdminAnggota', false) + buildPagerHtml(res, 'OB_APP.loadAdminAnggota');
      })
      .catch(function () {});
  }

  function loadAdminGuru(page, force) {
    if (!$('admGuruTableWrap')) return;
    _adminGuruPage = page || 1;
    var q = ($('admGuruQ') ? $('admGuruQ').value : '').trim();
    var st = ($('admGuruFilterStatus') ? $('admGuruFilterStatus').value : '');
    var key = 'admin:ang:Guru:' + _adminGuruPage + '|' + q + '|' + st;

    window.OB_API.call('getAdminAnggota', { q: q, tingkat: '', status: st, role: 'Guru', page: _adminGuruPage, limit: 20 }, { cacheKey: key, forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!rows.length) {
          _admLists.guru = [];
          $('admGuruTableWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada data Guru / TU sesuai filter.</p>';
          return;
        }
        _admLists.guru = rows;
        $('admGuruTableWrap').innerHTML = renderMemberTableHtml(rows, 'guru', 'OB_APP.loadAdminGuru', true) + buildPagerHtml(res, 'OB_APP.loadAdminGuru');
      })
      .catch(function () {});
  }

  function adminSimpanAnggota() {
    var payload = {
      nis: ($('admAngNis').value || '').trim(),
      nama: ($('admAngNama').value || '').trim(),
      tingkat: $('admAngTingkat').value,
      kelas: ($('admAngKelas').value || '').trim(),
      wa: ($('admAngWa').value || '').trim(),
      statusAkun: 'BelumAktivasi',
      role: 'Siswa'
    };
    window.OB_API.call('simpanAnggota', { anggota: payload })
      .then(function (res) {
        toast(res.message);
        $('admAngNis').value = '';
        $('admAngNama').value = '';
        window.OB_API.clearCache('admin:');
        loadAdminAnggota(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminSimpanGuru() {
    var payload = {
      nis: ($('admGuruNip').value || '').trim(),
      nama: ($('admGuruNama').value || '').trim(),
      tingkat: 'Guru',
      kelas: ($('admGuruJabatan').value || '').trim() || 'Guru / TU',
      wa: ($('admGuruWa').value || '').trim(),
      statusAkun: 'BelumAktivasi',
      role: 'Guru'
    };
    window.OB_API.call('simpanAnggota', { anggota: payload })
      .then(function (res) {
        toast(res.message);
        $('admGuruNip').value = '';
        $('admGuruNama').value = '';
        $('admGuruJabatan').value = '';
        $('admGuruWa').value = '';
        window.OB_API.clearCache('admin:');
        loadAdminGuru(1, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminUbahStatus(nis, statusAkun, resetAktivasi) {
    window.OB_API.call('ubahStatusAnggota', { nis: nis, statusAkun: statusAkun, resetAktivasi: !!resetAktivasi })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminAnggota(_adminAnggotaPage, true);
        loadAdminGuru(_adminGuruPage, true);
        refreshAdminNotifs(false);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminAktifkanSemua(roleTarget) {
    var isGuru = roleTarget === 'Guru';
    var q = isGuru
      ? ($('admGuruQ') ? $('admGuruQ').value : '').trim()
      : ($('admAngQ') ? $('admAngQ').value : '').trim();
    var tkt = isGuru ? '' : ($('admAngFilterTingkat') ? $('admAngFilterTingkat').value : '');
    var st = isGuru
      ? ($('admGuruFilterStatus') ? $('admGuruFilterStatus').value : '')
      : ($('admAngFilterStatus') ? $('admAngFilterStatus').value : '');
    var incNon = isGuru
      ? !!($('admGuruIncludeNonaktif') && $('admGuruIncludeNonaktif').checked)
      : !!($('admAngIncludeNonaktif') && $('admAngIncludeNonaktif').checked);
    var labelTarget = isGuru ? 'Guru & TU' : ('Siswa' + (tkt ? ' (' + tkt + ')' : ''));
    var scopeDesc = incNon ? 'termasuk akun Nonaktif' : 'berstatus BelumAktivasi & Menunggu (akun Nonaktif tetap aman)';
    if (!confirm('Aktifkan semua akun ' + labelTarget + ' ' + scopeDesc + '?')) return;

    var btn = isGuru ? $('btnAktifkanAllGuru') : $('btnAktifkanAllSiswa');
    if (btn) btn.disabled = true;
    window.OB_API.call('aktifkanSemuaAnggota', {
      role: roleTarget,
      tingkat: tkt,
      statusFilter: st,
      q: q,
      includeNonaktif: incNon
    })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminAnggota(_adminAnggotaPage, true);
        loadAdminGuru(_adminGuruPage, true);
        refreshAdminNotifs(false);
      })
      .catch(function (err) { toast(err.message); })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  function adminApproveSemuaPendaftar() {
    if (!confirm('Approve dan aktifkan semua pendaftar baru yang berstatus Menunggu ACC?')) return;
    window.OB_API.call('aktifkanSemuaAnggota', { statusFilter: 'Menunggu', includeNonaktif: false })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminAnggota(1, true);
        loadAdminGuru(1, true);
        refreshAdminNotifs(false);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminApprovePendaftar(nis) {
    adminUbahStatus(nis, 'Aktif', false);
  }

  function adminRejectPendaftar(nis, nama) {
    if (!confirm('Tolak / nonaktifkan pendaftaran "' + (nama || nis) + '" (' + nis + ')?')) return;
    adminUbahStatus(nis, 'Nonaktif', false);
  }

  function toggleEditRoleFields() {
    var isGr = $('editAngTingkat') && $('editAngTingkat').value === 'Guru';
    if ($('editAngRole')) $('editAngRole').value = isGr ? 'Guru' : 'Siswa';
    if ($('editAngNisLabel')) $('editAngNisLabel').textContent = isGr ? 'NIP / ID Anggota *' : 'NIS *';
    if ($('editAngKelasLabel')) $('editAngKelasLabel').textContent = isGr ? 'Jabatan / Mapel' : 'Rombel / Kelas (mis. 7A)';
  }

  function openEditMember(listKey, idx) {
    var a = (_admLists[listKey] || [])[idx];
    if (!a) return;
    var isGr = (a.role === 'Guru' || a.tingkat === 'Guru' || listKey === 'guru');
    $('editAngTingkat').value = a.tingkat || (isGr ? 'Guru' : 'Kelas 7');
    toggleEditRoleFields();
    $('editAngNisLama').value = a.nis || '';
    $('editAngNis').value = a.nis || '';
    $('editAngNama').value = a.nama || '';
    $('editAngKelas').value = (isGr ? (a.jabatan || a.kelas) : a.kelas) || '';
    $('editAngWa').value = a.wa || '';
    $('editAngStatus').value = a.statusAkun || 'BelumAktivasi';
    $('editMemberModal').classList.add('open');
  }

  function closeEditMember() {
    $('editMemberModal').classList.remove('open');
  }

  function submitEditMember() {
    var tkt = $('editAngTingkat').value;
    var role = tkt === 'Guru' ? 'Guru' : ($('editAngRole').value === 'Guru' ? 'Guru' : 'Siswa');
    var payload = {
      nisLama: ($('editAngNisLama').value || '').trim(),
      nis: ($('editAngNis').value || '').trim(),
      nama: ($('editAngNama').value || '').trim(),
      tingkat: tkt,
      kelas: ($('editAngKelas').value || '').trim(),
      wa: ($('editAngWa').value || '').trim(),
      statusAkun: $('editAngStatus').value,
      role: role
    };
    window.OB_API.call('simpanAnggota', { anggota: payload })
      .then(function (res) {
        toast(res.message);
        closeEditMember();
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminAnggota(_adminAnggotaPage, true);
        loadAdminGuru(_adminGuruPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminHapusAnggota(listKey, idx) {
    var a = (_admLists[listKey] || [])[idx];
    if (!a) return;
    var idLbl = (a.role === 'Guru' || a.tingkat === 'Guru' || listKey === 'guru') ? 'NIP/ID' : 'NIS';
    if (!confirm('Hapus anggota "' + a.nama + '" (' + idLbl + ': ' + a.nis + ')?\nCatatan: Penghapusan otomatis ditolak jika anggota masih meminjam atau membooking buku.')) return;
    window.OB_API.call('hapusAnggota', { nis: a.nis })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminAnggota(_adminAnggotaPage, true);
        loadAdminGuru(_adminGuruPage, true);
      })
      .catch(function (err) { toast(err.message); });
  }

  // --- Admin Tab: Moderasi Usulan, Karya & Berita ---

  function buildTemplateChipsHtml(mode) {
    return AGENDA_TEMPLATES.map(function (t, idx) {
      return '<button class="tpl-chip" type="button" onclick="OB_APP.applyAgendaTemplate(\'' + mode + '\',' + idx + ')">' + esc(t.label) + '</button>';
    }).join('');
  }

  function applyAgendaTemplate(mode, idx) {
    var t = AGENDA_TEMPLATES[idx];
    if (!t) return;
    var p = mode === 'quick' ? 'qAg' : 'admBrt';
    if ($(p + 'Judul')) $(p + 'Judul').value = t.judul;
    if ($(p + 'Kat')) $(p + 'Kat').value = t.kategori;
    if ($(p + 'Sasaran')) $(p + 'Sasaran').value = t.sasaran;
    if ($(p + 'Prioritas')) $(p + 'Prioritas').value = t.prioritas;
    if ($(p + 'Waktu')) $(p + 'Waktu').value = t.waktu;
    if ($(p + 'Ringkas')) $(p + 'Ringkas').value = t.ringkas;
    toast('Template "' + t.label + '" diterapkan. Silakan sesuaikan bila perlu.');
  }

  function renderAdminModerasiTab() {
    var todayIso = formatIsoDateLocal(new Date());
    $('atab-moderasi').innerHTML =
      '<div class="panel" style="margin-bottom:16px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
          '<h3 id="admBrtFormTitle" style="margin:0">Terbitkan Berita, Agenda &amp; Catatan Pengumuman</h3>' +
          '<button id="btnAdmBatalEditBerita" class="btn btn-outline btn-sm hide" type="button" onclick="OB_APP.adminResetBeritaForm()">Batal Edit</button>' +
        '</div>' +
        '<div style="margin-bottom:12px">' +
          '<div class="field-label" style="margin-bottom:6px">Saran Template Pengumuman Cepat (1-Klik Isi)</div>' +
          '<div id="admBrtTplChips" class="tpl-chips">' + buildTemplateChipsHtml('admin') + '</div>' +
        '</div>' +
        '<input id="admBrtId" type="hidden">' +
        '<div class="form-grid cols-2" style="margin-bottom:10px">' +
          '<div><label class="field-label" for="admBrtJudul">Judul Agenda / Pengumuman *</label><input id="admBrtJudul" placeholder="Contoh: Rapat Literasi Dewan Guru / Lomba Resensi"></div>' +
          '<div><label class="field-label" for="admBrtKat">Kategori</label><select id="admBrtKat"><option value="Pengumuman">Pengumuman</option><option value="Agenda">Agenda</option><option value="Kegiatan">Kegiatan</option><option value="Lomba">Lomba</option><option value="Koleksi">Koleksi</option><option value="Layanan">Layanan</option></select></div>' +
        '</div>' +
        '<div class="form-grid cols-3" style="margin-bottom:10px">' +
          '<div><label class="field-label" for="admBrtTanggal">Tanggal Mulai Agenda *</label><input id="admBrtTanggal" type="date" value="' + esc(todayIso) + '"></div>' +
          '<div><label class="field-label" for="admBrtTanggalSelesai">Tanggal Selesai (Opsional)</label><input id="admBrtTanggalSelesai" type="date"></div>' +
          '<div><label class="field-label" for="admBrtWaktu">Jam / Lokasi (Opsional)</label><input id="admBrtWaktu" placeholder="Misal: 08.00 WIB · Ruang Perpus"></div>' +
        '</div>' +
        '<div class="form-grid cols-2" style="margin-bottom:10px">' +
          '<div><label class="field-label" for="admBrtSasaran">Ditujukan Kepada (Sasaran)</label><select id="admBrtSasaran"><option value="Semua">Semua (Guru, Siswa &amp; User)</option><option value="Guru">Khusus Guru / TU (Tampil Setelah Login Guru)</option><option value="Siswa">Khusus Siswa (Tampil Setelah Login Siswa)</option></select></div>' +
          '<div><label class="field-label" for="admBrtPrioritas">Prioritas Notifikasi</label><select id="admBrtPrioritas"><option value="Normal">Normal</option><option value="Penting">Penting (Sorot Merah &amp; Toast Pengingat)</option></select></div>' +
        '</div>' +
        '<div style="margin-bottom:10px"><label class="field-label" for="admBrtRingkas">Isi Catatan / Pengumuman *</label><textarea id="admBrtRingkas" rows="3" placeholder="Tulis pesan pengumuman atau rincian agenda..."></textarea></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button id="btnAdmSimpanBerita" class="btn" type="button" onclick="OB_APP.adminSimpanBerita()">Terbitkan Agenda / Pengumuman</button>' +
        '</div>' +
        '<div id="admBrtListWrap" style="margin-top:16px"></div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<h3 style="margin:0 0 10px">Kotak Saran &amp; Masukan (Guru &amp; Siswa)</h3>' +
        '<div id="admSrnWrap">Memuat...</div>' +
      '</div>' +
      '<div class="panel" style="margin-bottom:16px">' +
        '<h3 style="margin:0 0 10px">Moderasi Usulan Buku Siswa</h3>' +
        '<div id="admUslWrap">Memuat...</div>' +
      '</div>' +
      '<div class="panel">' +
        '<h3 style="margin:0 0 10px">Moderasi Karya Siswa</h3>' +
        '<div id="admKryWrap">Memuat...</div>' +
      '</div>';

    loadAdminModerasiData();
  }

  function loadAdminModerasiData(force) {
    window.OB_API.call('getBeritaPublik', { page: 1, limit: 40, includeDraft: true }, { cacheKey: 'admin:brt', forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        _adminAgendaList = rows;
        if (!rows.length) { $('admBrtListWrap').innerHTML = ''; return; }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Judul &amp; Catatan</th><th>Kategori &amp; Sasaran</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (b) {
          var tglDisp = b.tanggalSelesai ? (b.tanggal + ' s/d ' + b.tanggalSelesai) : b.tanggal;
          html += '<tr>' +
            '<td><strong>' + esc(tglDisp || '-') + '</strong>' + (b.waktu ? '<br><small style="color:var(--tx-mut)">' + esc(b.waktu) + '</small>' : '') + '</td>' +
            '<td><strong>' + esc(b.judul) + '</strong>' + (b.prioritas === 'Penting' ? ' <span class="tag tag-err">Penting</span>' : '') + '<br><small style="color:var(--tx-mut)">' + esc(b.ringkasan) + '</small></td>' +
            '<td><div style="display:flex;gap:4px;flex-wrap:wrap"><span class="tag">' + esc(b.kategori) + '</span>' + getSasaranBadgeHtml(b.sasaran) + '</div></td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminEditBerita(\'' + esc(b.id) + '\')">Edit</button>' +
              '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.shareAgendaWa(\'' + esc(b.id) + '\')">WA</button>' +
              '<button class="btn btn-danger btn-sm" type="button" onclick="OB_APP.adminHapusBerita(\'' + esc(b.id) + '\')">Hapus</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>';
        $('admBrtListWrap').innerHTML = html;
      })
      .catch(function () {});

    window.OB_API.call('getAdminSaran', { page: 1, limit: 25 }, { cacheKey: 'admin:srn', forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!$('admSrnWrap')) return;
        if (!rows.length) { $('admSrnWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada saran masuk.</p>'; return; }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal &amp; Pengirim</th><th>Topik &amp; Isi Saran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (sr) {
          html += '<tr>' +
            '<td><strong>' + esc(sr.nama) + '</strong> <span class="tag">' + esc(sr.role) + '</span><br><small style="color:var(--tx-mut)">' + esc(sr.tgl) + '</small></td>' +
            '<td><strong>' + esc(sr.kategori) + '</strong><br><small>' + esc(sr.isiSaran) + '</small>' + (sr.tanggapan ? '<br><small style="color:var(--ok)">Balasan: ' + esc(sr.tanggapan) + '</small>' : '') + '</td>' +
            '<td><span class="tag ' + (sr.status === 'Selesai' ? 'tag-ok' : (sr.status === 'Baru' ? 'tag-warn' : '')) + '">' + esc(sr.status) + '</span></td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminTanggapiSaran(\'' + esc(sr.id) + '\',\'Ditinjau\')">Tinjau</button>' +
              '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminTanggapiSaran(\'' + esc(sr.id) + '\',\'Selesai\')">Tanggapi</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>';
        $('admSrnWrap').innerHTML = html;
      })
      .catch(function () {});

    window.OB_API.call('getAdminUsulan', { page: 1, limit: 20 }, { cacheKey: 'admin:usl', forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!rows.length) { $('admUslWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada usulan buku.</p>'; return; }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Pengusul</th><th>Judul Usulan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (u) {
          html += '<tr><td>' + esc(u.id) + '</td><td>' + esc(u.pengusul) + '</td><td><strong>' + esc(u.judul) + '</strong><br><small>' + esc(u.alasan) + '</small></td><td><span class="tag">' + esc(u.status) + '</span></td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminTanggapiUsulan(\'' + esc(u.id) + '\',\'Diterima\')">Terima</button>' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminTanggapiUsulan(\'' + esc(u.id) + '\',\'Ditolak\')">Tolak</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>';
        $('admUslWrap').innerHTML = html;
      })
      .catch(function () {});

    window.OB_API.call('getAdminKarya', { page: 1, limit: 20 }, { cacheKey: 'admin:kry', forceRefresh: !!force })
      .then(function (res) {
        var rows = res.items || [];
        if (!rows.length) { $('admKryWrap').innerHTML = '<p style="color:var(--tx-mut);margin:0">Belum ada karya siswa.</p>'; return; }
        var html = '<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Penulis</th><th>Judul &amp; Jenis</th><th>Status</th><th>Aksi</th></tr></thead><tbody>';
        rows.forEach(function (k) {
          html += '<tr><td>' + esc(k.id) + '</td><td>' + esc(k.penulis) + '</td><td><strong>' + esc(k.judul) + '</strong> (' + esc(k.jenis) + ')</td><td><span class="tag">' + esc(k.status) + '</span></td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button class="btn btn-ok btn-sm" type="button" onclick="OB_APP.adminModerasiKarya(\'' + esc(k.id) + '\',\'Terbit\')">Terbitkan</button>' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.adminModerasiKarya(\'' + esc(k.id) + '\',\'Ditolak\')">Tolak</button>' +
            '</td></tr>';
        });
        html += '</tbody></table></div>';
        $('admKryWrap').innerHTML = html;
      })
      .catch(function () {});
  }

  function clearAgendaToastMemory() {
    try {
      var keys = [];
      for (var i = 0; i < sessionStorage.length; i++) {
        var k = sessionStorage.key(i);
        if (k && k.indexOf('ob_agenda_toast_') === 0) keys.push(k);
      }
      keys.forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) {}
  }

  function adminResetBeritaForm() {
    if ($('admBrtId')) $('admBrtId').value = '';
    if ($('admBrtJudul')) $('admBrtJudul').value = '';
    if ($('admBrtKat')) $('admBrtKat').value = 'Pengumuman';
    if ($('admBrtTanggal')) $('admBrtTanggal').value = formatIsoDateLocal(new Date());
    if ($('admBrtTanggalSelesai')) $('admBrtTanggalSelesai').value = '';
    if ($('admBrtWaktu')) $('admBrtWaktu').value = '';
    if ($('admBrtSasaran')) $('admBrtSasaran').value = 'Semua';
    if ($('admBrtPrioritas')) $('admBrtPrioritas').value = 'Normal';
    if ($('admBrtRingkas')) $('admBrtRingkas').value = '';
    if ($('admBrtFormTitle')) $('admBrtFormTitle').textContent = 'Terbitkan Berita, Agenda & Catatan Pengumuman';
    if ($('btnAdmSimpanBerita')) $('btnAdmSimpanBerita').textContent = 'Terbitkan Agenda / Pengumuman';
    if ($('btnAdmBatalEditBerita')) $('btnAdmBatalEditBerita').classList.add('hide');
  }

  function adminEditBerita(id) {
    var found = (_adminAgendaList || []).filter(function (x) { return x.id === id; })[0];
    if (!found) return;
    $('admBrtId').value = found.id || '';
    $('admBrtJudul').value = found.judul || '';
    $('admBrtKat').value = found.kategori || 'Pengumuman';
    $('admBrtTanggal').value = normalizeCalendarKey(found.tanggal) || formatIsoDateLocal(new Date());
    $('admBrtTanggalSelesai').value = normalizeCalendarKey(found.tanggalSelesai) || '';
    $('admBrtWaktu').value = found.waktu || '';
    $('admBrtSasaran').value = found.sasaran || 'Semua';
    $('admBrtPrioritas').value = found.prioritas || 'Normal';
    $('admBrtRingkas').value = found.ringkasan || '';
    if ($('admBrtFormTitle')) $('admBrtFormTitle').textContent = 'Ubah Agenda / Pengumuman (' + found.id + ')';
    if ($('btnAdmSimpanBerita')) $('btnAdmSimpanBerita').textContent = 'Simpan Perubahan Agenda';
    if ($('btnAdmBatalEditBerita')) $('btnAdmBatalEditBerita').classList.remove('hide');
    $('admBrtJudul').focus();
  }

  function validateAndSaveAgendaPayload(berita, onSuccess, btnEl) {
    if (!berita.judul || !berita.ringkasan) {
      toast('Judul dan isi catatan/pengumuman wajib diisi.');
      return;
    }
    if (!berita.tanggal) {
      toast('Pilih tanggal agenda terlebih dahulu.');
      return;
    }
    if (berita.tanggalSelesai && berita.tanggalSelesai < berita.tanggal) {
      toast('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }
    if (btnEl) btnEl.disabled = true;
    window.OB_API.call('simpanBerita', { berita: berita })
      .then(function (res) {
        clearAgendaToastMemory();
        window.OB_API.clearCache('public:');
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        var shareSnapshot = {
          id: res.id || berita.id || '',
          judul: berita.judul,
          kategori: berita.kategori,
          tanggal: berita.tanggal,
          tanggalSelesai: berita.tanggalSelesai,
          waktu: berita.waktu,
          sasaran: berita.sasaran,
          prioritas: berita.prioritas,
          ringkasan: berita.ringkasan
        };
        toast(res.message, {
          isAgenda: true,
          duration: 7500,
          actionLabel: 'Bagikan WA',
          onAction: function () { shareAgendaObjectWa(shareSnapshot); }
        });
        if (typeof onSuccess === 'function') onSuccess(res);
        if (window.OB_AUTH.isAdmin()) {
          loadAdminModerasiData(true);
          refreshAdminNotifs(false);
        }
        refreshPublicContent();
      })
      .catch(function (err) { toast(err.message); })
      .finally(function () { if (btnEl) btnEl.disabled = false; });
  }

  function adminSimpanBerita() {
    var payload = {
      id: ($('admBrtId') ? $('admBrtId').value : '').trim() || undefined,
      judul: ($('admBrtJudul').value || '').trim(),
      kategori: $('admBrtKat').value,
      tanggal: ($('admBrtTanggal') ? $('admBrtTanggal').value : '').trim(),
      tanggalSelesai: ($('admBrtTanggalSelesai') ? $('admBrtTanggalSelesai').value : '').trim(),
      waktu: ($('admBrtWaktu') ? $('admBrtWaktu').value : '').trim(),
      sasaran: $('admBrtSasaran') ? $('admBrtSasaran').value : 'Semua',
      prioritas: $('admBrtPrioritas') ? $('admBrtPrioritas').value : 'Normal',
      ringkasan: ($('admBrtRingkas').value || '').trim()
    };
    validateAndSaveAgendaPayload(payload, function () {
      adminResetBeritaForm();
    }, $('btnAdmSimpanBerita'));
  }

  function requestQuickAgendaForDate(isoDate) {
    var k = normalizeCalendarKey(isoDate) || formatIsoDateLocal(new Date());
    if (window.OB_AUTH.isAdmin()) {
      openQuickAgendaModal(k);
      return;
    }
    _pendingQuickAgendaDate = k;
    openAuthModal('admin');
    toast('Masuk dengan PIN Petugas untuk menambah agenda pada ' + formatFullDateId(k) + '.');
  }

  function openQuickAgendaModal(isoDate, editId) {
    var modal = $('quickAgendaModal');
    if (!modal) return;
    if (!window.OB_AUTH.isAdmin()) {
      requestQuickAgendaForDate(isoDate);
      return;
    }
    if ($('qAgTplChips')) $('qAgTplChips').innerHTML = buildTemplateChipsHtml('quick');
    var editItem = editId ? findAgendaById(editId) : null;
    if (editItem) {
      $('qAgId').value = editItem.id || '';
      $('qAgJudul').value = editItem.judul || '';
      $('qAgKat').value = editItem.kategori || 'Pengumuman';
      $('qAgTanggal').value = normalizeCalendarKey(editItem.tanggal) || formatIsoDateLocal(new Date());
      $('qAgTanggalSelesai').value = normalizeCalendarKey(editItem.tanggalSelesai) || '';
      $('qAgWaktu').value = editItem.waktu || '';
      $('qAgSasaran').value = editItem.sasaran || 'Semua';
      $('qAgPrioritas').value = editItem.prioritas || 'Normal';
      $('qAgRingkas').value = editItem.ringkasan || '';
      if ($('qAgModalTitle')) $('qAgModalTitle').textContent = 'Ubah Agenda / Pengumuman (' + editItem.id + ')';
      if ($('btnSubmitQuickAgenda')) $('btnSubmitQuickAgenda').textContent = 'Simpan Perubahan Agenda';
    } else {
      var targetIso = normalizeCalendarKey(isoDate) || _calSelectedDate || formatIsoDateLocal(new Date());
      $('qAgId').value = '';
      $('qAgJudul').value = '';
      $('qAgKat').value = 'Pengumuman';
      $('qAgTanggal').value = targetIso;
      $('qAgTanggalSelesai').value = '';
      $('qAgWaktu').value = '';
      $('qAgSasaran').value = 'Semua';
      $('qAgPrioritas').value = 'Normal';
      $('qAgRingkas').value = '';
      if ($('qAgModalTitle')) $('qAgModalTitle').textContent = 'Tambah Agenda Baru (' + formatFullDateId(targetIso) + ')';
      if ($('btnSubmitQuickAgenda')) $('btnSubmitQuickAgenda').textContent = 'Terbitkan ke Kalender & Dasbor';
    }
    modal.classList.add('open');
    if ($('qAgJudul')) $('qAgJudul').focus();
  }

  function closeQuickAgendaModal() {
    if ($('quickAgendaModal')) $('quickAgendaModal').classList.remove('open');
  }

  function submitQuickAgenda() {
    var payload = {
      id: ($('qAgId') ? $('qAgId').value : '').trim() || undefined,
      judul: ($('qAgJudul').value || '').trim(),
      kategori: $('qAgKat').value,
      tanggal: ($('qAgTanggal').value || '').trim(),
      tanggalSelesai: ($('qAgTanggalSelesai').value || '').trim(),
      waktu: ($('qAgWaktu').value || '').trim(),
      sasaran: $('qAgSasaran').value,
      prioritas: $('qAgPrioritas').value,
      ringkasan: ($('qAgRingkas').value || '').trim()
    };
    validateAndSaveAgendaPayload(payload, function () {
      closeQuickAgendaModal();
      _calSelectedDate = payload.tanggal;
      var pts = payload.tanggal.split('-');
      if (pts.length === 3) {
        _calYear = parseInt(pts[0], 10);
        _calMonth = parseInt(pts[1], 10) - 1;
      }
    }, $('btnSubmitQuickAgenda'));
  }

  function openSaranModal(tglOpt) {
    var modal = $('saranModal');
    if (!modal) return;
    var tglClean = normalizeCalendarKey(tglOpt) || '';
    if (!window.OB_AUTH.isLoggedIn()) {
      _pendingOpenSaran = true;
      _pendingSaranDate = tglClean;
      openAuthModal('siswa');
      toast('Masuk sebagai Guru / TU atau Siswa terlebih dahulu untuk mengirim saran.');
      return;
    }
    var user = window.OB_AUTH.getUser();
    var noteBox = $('saranIdentityNote');
    if (noteBox && user) {
      noteBox.innerHTML = '<div><strong>Mengirim sebagai:</strong> ' + esc(user.nama || user.subjek) + ' (' + esc(user.role || 'Anggota') + ')</div>';
    }
    if ($('srnTgl')) $('srnTgl').value = tglClean;
    if ($('srnIsi')) $('srnIsi').value = '';
    modal.classList.add('open');
    if ($('srnIsi')) $('srnIsi').focus();
  }

  function closeSaranModal() {
    if ($('saranModal')) $('saranModal').classList.remove('open');
  }

  function submitSaran() {
    if (!window.OB_AUTH.isLoggedIn()) {
      openSaranModal($('srnTgl') ? $('srnTgl').value : '');
      return;
    }
    var nowMs = Date.now();
    if (_lastSaranSentAt && (nowMs - _lastSaranSentAt) < 15000) {
      toast('Tunggu beberapa detik sebelum mengirim saran berikutnya.');
      return;
    }
    var isi = ($('srnIsi') ? $('srnIsi').value : '').trim();
    if (isi.length < 5) {
      toast('Tuliskan isi saran atau masukan minimal 5 karakter.');
      return;
    }
    var payload = {
      kategori: $('srnKategori') ? $('srnKategori').value : 'Saran Agenda & Kegiatan',
      tanggalTerkait: $('srnTgl') ? $('srnTgl').value : '',
      isiSaran: isi
    };
    var btn = $('btnSubmitSaran');
    if (btn) btn.disabled = true;
    window.OB_API.call('kirimSaran', payload)
      .then(function (res) {
        _lastSaranSentAt = Date.now();
        closeSaranModal();
        toast(res.message);
        if (window.OB_AUTH.isMember()) {
          window.OB_API.clearCache('member:dash');
          loadStudentDashboard(true);
        }
        if (window.OB_AUTH.isAdmin()) {
          window.OB_API.clearCache('admin:');
          loadAdminModerasiData(true);
          refreshAdminNotifs(false);
        }
      })
      .catch(function (err) { toast(err.message); })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  function adminTanggapiSaran(id, status) {
    var tanggapan = status === 'Selesai'
      ? (prompt('Tulis balasan / tindak lanjut pustakawan (opsional):', 'Terima kasih atas sarannya, akan kami tindak lanjuti.') || '')
      : 'Sedang ditinjau pustakawan.';
    window.OB_API.call('tanggapiSaran', { id: id, status: status, tanggapan: tanggapan })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        loadAdminModerasiData(true);
        refreshAdminNotifs(false);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminHapusBerita(id) {
    if (!confirm('Hapus agenda / berita ' + id + '?')) return;
    window.OB_API.call('hapusBerita', { id: id })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('public:');
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('member:');
        loadAdminModerasiData(true);
        refreshAdminNotifs(false);
        refreshPublicContent();
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminTanggapiUsulan(id, status) {
    var tanggapan = prompt('Catatan tanggapan untuk siswa (opsional):', status === 'Diterima' ? 'Usulan diterima untuk pengadaan berikutnya.' : '') || '';
    window.OB_API.call('tanggapiUsulan', { id: id, status: status, tanggapan: tanggapan })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        loadAdminModerasiData(true);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminModerasiKarya(id, status) {
    window.OB_API.call('moderasiKarya', { id: id, status: status })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache('admin:');
        window.OB_API.clearCache('public:');
        loadAdminModerasiData(true);
        refreshPublicContent();
      })
      .catch(function (err) { toast(err.message); });
  }

  // --- Admin Tab: Backup & Restore (JSON & ZIP) ---

  var BACKUP_SHEET_LIST = [
    'Buku', 'Anggota', 'Peminjaman', 'KoleksiDigital', 'Favorit',
    'Usulan', 'Config', 'Berita', 'KaryaSiswa', 'Booking',
    'Pengunjung', 'Saran', 'Log'
  ];

  function renderAdminBackupTab() {
    var wrap = $('atab-backup');
    if (!wrap) return;
    _restorePreviewState = null;

    var sheetChecks = BACKUP_SHEET_LIST.map(function (name) {
      return '<label class="backup-sheet-chip"><input type="checkbox" class="bkp-sheet-chk" value="' + esc(name) + '" checked><span>' + esc(name) + '</span></label>';
    }).join('');

    wrap.innerHTML =
      '<div class="form-grid cols-2">' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 6px">Backup Database Perpustakaan</h3>' +
          '<p style="margin:0 0 12px;font-size:0.84rem;color:var(--tx-mut)">Unduh salinan data Google Sheets dalam format <strong>JSON</strong> (restore instan) atau <strong>ZIP</strong> (berisi <code>manifest.json</code>, <code>backup-full.json</code>, &amp; file <code>.csv</code> per sheet siap buka di Excel).</p>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
            '<span class="field-label" style="margin:0">Pilih Sheet yang Di-Backup</span>' +
            '<div style="display:flex;gap:6px">' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.toggleAllBackupSheets(true)">Pilih Semua</button>' +
              '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.toggleAllBackupSheets(false)">Kosongkan</button>' +
            '</div>' +
          '</div>' +
          '<div class="backup-sheet-grid" style="margin-bottom:12px">' + sheetChecks + '</div>' +
          '<div class="banner banner-install" style="padding:10px 12px;font-size:0.8rem;margin-bottom:14px">' +
            '<div><strong>Perlindungan Keamanan:</strong> Sheet <code>Sesi</code> dan kunci rahasia <code>ADMIN_PIN_HASH</code> otomatis dikecualikan dari ekspor.</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button id="btnBackupJson" class="btn" style="flex:1" type="button" onclick="OB_APP.adminDownloadBackup(\'json\')">Unduh Backup JSON (.json)</button>' +
            '<button id="btnBackupZip" class="btn btn-acc" style="flex:1" type="button" onclick="OB_APP.adminDownloadBackup(\'zip\')">Unduh Backup ZIP (.zip)</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 6px">Restore Database (JSON / ZIP)</h3>' +
          '<p style="margin:0 0 12px;font-size:0.84rem;color:var(--tx-mut)">Unggah file backup <code>.json</code> atau <code>.zip</code> untuk melihat pratinjau isi data sebelum memulihkan ke Google Sheets.</p>' +
          '<div id="backupDropzone" class="dropzone" onclick="document.getElementById(\'backupFileInput\').click()">' +
            '<input id="backupFileInput" type="file" accept=".json,.zip" class="hide" onchange="OB_APP.handleBackupFile(this.files[0])">' +
            '<div style="color:var(--pri-mid);margin-bottom:6px">' + iconSvg('upload', 28) + '</div>' +
            '<strong>Klik untuk memilih file Backup (.json / .zip), atau tarik ke sini</strong>' +
            '<p style="margin:4px 0 0;font-size:0.8rem;color:var(--tx-mut)">Format teks NIS/WA &amp; tanggal otomatis dipulihkan aman sesuai standar <code>Setup.gs</code>.</p>' +
          '</div>' +
          '<div id="backupRestorePreview" class="hide" style="margin-top:14px"></div>' +
        '</div>' +
      '</div>';

    bindDropzone('backupDropzone', handleBackupFile);
  }

  function toggleAllBackupSheets(checked) {
    document.querySelectorAll('.bkp-sheet-chk').forEach(function (cb) {
      cb.checked = !!checked;
    });
  }

  function getSelectedBackupSheets() {
    var list = [];
    document.querySelectorAll('.bkp-sheet-chk').forEach(function (cb) {
      if (cb.checked) list.push(cb.value);
    });
    return list;
  }

  function triggerBlobDownload(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function base64ToBlob(b64, mimeType) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
  }

  function arrayBufferToBase64(buf) {
    var bytes = new Uint8Array(buf);
    var chunks = [];
    var step = 8192;
    for (var i = 0; i < bytes.length; i += step) {
      var slice = bytes.subarray(i, Math.min(i + step, bytes.length));
      chunks.push(String.fromCharCode.apply(null, slice));
    }
    return btoa(chunks.join(''));
  }

  function adminDownloadBackup(format) {
    var sheets = getSelectedBackupSheets();
    if (!sheets.length) {
      toast('Pilih minimal 1 sheet untuk di-backup.');
      return;
    }
    var btn = format === 'zip' ? $('btnBackupZip') : $('btnBackupJson');
    if (btn) btn.disabled = true;
    toast('Menyiapkan arsip backup ' + format.toUpperCase() + '...');

    window.OB_API.call('exportBackup', { format: format, sheets: sheets })
      .then(function (res) {
        if (res.format === 'zip') {
          var zipBlob = base64ToBlob(res.base64, res.mimeType || 'application/zip');
          triggerBlobDownload(res.fileName || 'backup-omah-baca.zip', zipBlob);
        } else {
          var jsonStr = JSON.stringify(res.backup || {}, null, 2);
          var jsonBlob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
          triggerBlobDownload(res.fileName || 'backup-omah-baca.json', jsonBlob);
        }
        toast('Backup ' + format.toUpperCase() + ' berhasil diunduh (' + (res.fileName || '') + ').');
      })
      .catch(function (err) { toast(err.message || 'Gagal mengekspor backup.'); })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  function handleBackupFile(file) {
    if (!file) return;
    var name = String(file.name || '').toLowerCase();
    var prevEl = $('backupRestorePreview');
    if (!prevEl) return;

    if (name.slice(-5) === '.json') {
      var rJson = new FileReader();
      rJson.onload = function (ev) {
        try {
          var parsed = JSON.parse(String(ev.target.result || '{}'));
          if (!parsed || !parsed.sheets || typeof parsed.sheets !== 'object') {
            throw new Error('Struktur file JSON bukan format backup Omah Baca Spensago.');
          }
          _restorePreviewState = {
            fileName: file.name,
            format: 'json',
            backup: parsed
          };
          renderBackupPreview();
        } catch (err) {
          _restorePreviewState = null;
          prevEl.classList.add('hide');
          toast(err.message || 'File JSON tidak valid.');
        }
      };
      rJson.readAsText(file, 'UTF-8');
      return;
    }

    if (name.slice(-4) === '.zip') {
      prevEl.classList.remove('hide');
      prevEl.innerHTML = '<p style="margin:0;color:var(--tx-mut)">Membaca &amp; memverifikasi arsip ZIP di server...</p>';
      var rZip = new FileReader();
      rZip.onload = function (ev) {
        var b64 = arrayBufferToBase64(ev.target.result);
        window.OB_API.call('previewBackupZip', { base64: b64 })
          .then(function (res) {
            _restorePreviewState = {
              fileName: file.name,
              format: 'zip',
              backup: res.backup
            };
            renderBackupPreview();
          })
          .catch(function (err) {
            _restorePreviewState = null;
            prevEl.classList.add('hide');
            toast(err.message || 'Gagal membaca file ZIP backup.');
          });
      };
      rZip.readAsArrayBuffer(file);
      return;
    }

    toast('Format file tidak didukung. Pilih file backup .json atau .zip.');
  }

  function renderBackupPreview() {
    var prevEl = $('backupRestorePreview');
    if (!prevEl || !_restorePreviewState || !_restorePreviewState.backup) return;
    var b = _restorePreviewState.backup;
    var sheetNames = Object.keys(b.sheets || {}).filter(function (n) {
      return BACKUP_SHEET_LIST.indexOf(n) > -1;
    });
    if (!sheetNames.length) {
      prevEl.classList.add('hide');
      toast('Tidak ada sheet yang dikenali di dalam file backup.');
      return;
    }

    var sheetListHtml = sheetNames.map(function (name) {
      var rows = (b.sheets[name] && b.sheets[name].rows) || [];
      return '<label class="backup-sheet-chip"><input type="checkbox" class="rst-sheet-chk" value="' + esc(name) + '" checked><span>' + esc(name) + ' (' + rows.length + ')</span></label>';
    }).join('');

    prevEl.classList.remove('hide');
    prevEl.innerHTML =
      '<div style="padding:12px;border-radius:12px;background:var(--surface-soft);border:1px solid var(--bd);margin-bottom:12px">' +
        '<div><strong>Pratinjau File:</strong> ' + esc(_restorePreviewState.fileName) + ' <span class="tag">' + esc(_restorePreviewState.format.toUpperCase()) + '</span></div>' +
        '<div style="font-size:0.8rem;color:var(--tx-mut);margin-top:4px">Aplikasi: ' + esc(b.app || 'Omah Baca Spensago') + ' · Skema: ' + esc(b.schemaVersion || '-') + ' · Ekspor: ' + esc(b.exportedAt || '-') + '</div>' +
      '</div>' +
      '<div style="margin-bottom:10px"><div class="field-label" style="margin-bottom:6px">Sheet yang Akan Dipulihkan</div><div class="backup-sheet-grid">' + sheetListHtml + '</div></div>' +
      '<div style="margin-bottom:10px">' +
        '<label class="field-label" for="restoreModeSelect">Mode Pemulihan Data</label>' +
        '<select id="restoreModeSelect" onchange="OB_APP.toggleRestoreConfirmBox()">' +
          '<option value="merge">Gabung / Aman (Merge — Tambah &amp; perbarui ID/NIS tanpa menghapus data lama)</option>' +
          '<option value="replace">Timpa Penuh (Replace — Kosongkan sheet terpilih lalu isi ulang dari backup)</option>' +
        '</select>' +
      '</div>' +
      '<div id="restoreDangerConfirmBox" class="restore-danger-box hide" style="margin-bottom:10px">' +
        '<div style="font-size:0.82rem;color:var(--err);font-weight:700;margin-bottom:6px">Perhatian: Mode Timpa Penuh akan mengganti seluruh isi data pada sheet terpilih (PIN Petugas &amp; Sesi tetap aman dipertahankan).</div>' +
        '<label class="inline-check" style="margin-bottom:8px"><input id="restoreReplaceAgree" type="checkbox"> Saya mengerti data lama pada sheet terpilih akan ditimpa.</label>' +
        '<input id="restoreConfirmWord" placeholder="Ketik RESTORE untuk konfirmasi timpa penuh">' +
      '</div>' +
      '<div style="font-size:0.79rem;color:var(--tx-mut);margin-bottom:10px">Keamanan: <code>ADMIN_PIN_HASH</code> dan sesi aktif Petugas otomatis dipertahankan agar tidak terkunci.</div>' +
      '<button id="btnExecRestore" class="btn btn-ok" style="width:100%" type="button" onclick="OB_APP.adminExecuteRestore()">Jalankan Restore Data</button>';
  }

  function toggleRestoreConfirmBox() {
    var mode = $('restoreModeSelect') ? $('restoreModeSelect').value : 'merge';
    if ($('restoreDangerConfirmBox')) {
      $('restoreDangerConfirmBox').classList.toggle('hide', mode !== 'replace');
    }
  }

  function adminExecuteRestore() {
    if (!_restorePreviewState || !_restorePreviewState.backup) {
      toast('Pilih file backup terlebih dahulu.');
      return;
    }
    var sheets = [];
    document.querySelectorAll('.rst-sheet-chk').forEach(function (cb) {
      if (cb.checked) sheets.push(cb.value);
    });
    if (!sheets.length) {
      toast('Pilih minimal 1 sheet untuk dipulihkan.');
      return;
    }
    var mode = $('restoreModeSelect') ? $('restoreModeSelect').value : 'merge';
    if (mode === 'replace') {
      if (!$('restoreReplaceAgree') || !$('restoreReplaceAgree').checked) {
        toast('Centang kotak konfirmasi sebelum menjalankan mode Timpa Penuh.');
        return;
      }
      var kw = ($('restoreConfirmWord') ? $('restoreConfirmWord').value : '').trim().toUpperCase();
      if (kw !== 'RESTORE') {
        toast('Ketik RESTORE dengan benar untuk melanjutkan mode Timpa Penuh.');
        return;
      }
    }

    var btn = $('btnExecRestore');
    if (btn) btn.disabled = true;
    toast('Memulihkan ' + sheets.length + ' sheet (' + mode + ')...');
    window.OB_API.call('restoreBackup', {
      mode: mode,
      sheets: sheets,
      backup: _restorePreviewState.backup
    })
      .then(function (res) {
        toast(res.message);
        window.OB_API.clearCache();
        loadAdminDashboard(true);
        bootData();
      })
      .catch(function (err) { toast(err.message || 'Restore gagal diproses.'); })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  // --- Admin Tab: Pengaturan & Log ---

  function renderAdminPengaturanTab(d) {
    var cfg = d.config || {};
    var hp = parseInt(cfg.hariPinjam, 10) || 5;
    var logsHtml = (d.logs || []).map(function (l) {
      return '<tr><td>' + esc(l.waktu) + '</td><td>' + esc(l.user) + '</td><td>' + esc(l.aktivitas) + '</td></tr>';
    }).join('') || '<tr><td colspan="3">Belum ada log.</td></tr>';

    $('atab-pengaturan').innerHTML =
      '<div class="form-grid cols-2" style="margin-bottom:16px">' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 12px">Pengaturan Sistem &amp; Batas Peminjaman</h3>' +
          '<div class="form-grid">' +
            '<div><label class="field-label">URL Portal GitHub Pages (APP_URL)</label><input id="cfgAppUrl" value="' + esc(cfg.appUrl || location.href.split('#')[0]) + '"></div>' +
            '<div><label class="field-label">Batas Waktu Peminjaman (Hari)</label><select id="cfgHariPinjam">' +
              '<option value="2"' + (hp === 2 ? ' selected' : '') + '>2 Hari</option>' +
              '<option value="3"' + (hp === 3 ? ' selected' : '') + '>3 Hari</option>' +
              '<option value="4"' + (hp === 4 ? ' selected' : '') + '>4 Hari</option>' +
              '<option value="5"' + (hp === 5 ? ' selected' : '') + '>5 Hari</option>' +
              '<option value="6"' + (hp === 6 ? ' selected' : '') + '>6 Hari</option>' +
              (hp === 7 ? '<option value="7" selected>7 Hari (Mingguan)</option>' : '') +
            '</select></div>' +
            '<div><label class="field-label">Mode Login Siswa</label><select id="cfgAuthMode">' +
              '<option value="NIS_TINGKAT"' + (cfg.authSiswaMode === 'NIS_TINGKAT' ? ' selected' : '') + '>NIS + Tingkat Kelas 7/8/9 (Tanpa Password)</option>' +
              '<option value="NIS_PASSWORD"' + (cfg.authSiswaMode === 'NIS_PASSWORD' ? ' selected' : '') + '>NIS + Tingkat + Password Pribadi</option>' +
            '</select></div>' +
            '<div><label class="field-label">Pendaftar Mandiri (NIS Belum di Excel)</label><select id="cfgAutoAktif">' +
              '<option value="TIDAK"' + (cfg.autoAktifPendaftar !== 'YA' ? ' selected' : '') + '>Menunggu Persetujuan Petugas (Direkomendasikan)</option>' +
              '<option value="YA"' + (cfg.autoAktifPendaftar === 'YA' ? ' selected' : '') + '>Langsung Aktif Otomatis</option>' +
            '</select></div>' +
            '<button class="btn" type="button" onclick="OB_APP.adminSimpanConfig()">Simpan Pengaturan</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<h3 style="margin:0 0 12px">Ganti PIN Petugas (Terenkripsi SHA-256)</h3>' +
          '<div class="form-grid">' +
            '<div><label class="field-label">PIN Lama</label><input id="admPinLama" type="password" placeholder="PIN saat ini"></div>' +
            '<div><label class="field-label">PIN Baru (Minimal 6 karakter)</label><input id="admPinBaru" type="password" placeholder="PIN baru yang kuat"></div>' +
            '<button class="btn btn-acc" type="button" onclick="OB_APP.adminGantiPin()">Perbarui PIN Petugas</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<h3 style="margin:0 0 10px">Log Aktivitas Terbaru</h3>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Aktor</th><th>Aktivitas</th></tr></thead><tbody>' + logsHtml + '</tbody></table></div>' +
      '</div>';
  }

  function adminSimpanConfig() {
    var settings = {
      appUrl: ($('cfgAppUrl').value || '').trim(),
      hariPinjam: $('cfgHariPinjam') ? $('cfgHariPinjam').value : undefined,
      authSiswaMode: $('cfgAuthMode').value,
      autoAktifPendaftar: $('cfgAutoAktif').value
    };
    window.OB_API.call('updateConfigSettings', { settings: settings })
      .then(function (res) {
        _publicConfig = res.config || _publicConfig;
        syncAuthUi();
        renderAdminSirkulasi();
        toast(res.message);
      })
      .catch(function (err) { toast(err.message); });
  }

  function adminGantiPin() {
    var pinLama = ($('admPinLama').value || '').trim();
    var pinBaru = ($('admPinBaru').value || '').trim();
    if (pinBaru.length < 6) { toast('PIN baru minimal 6 karakter.'); return; }
    window.OB_API.call('gantiPinAdmin', { pinLama: pinLama, pinBaru: pinBaru })
      .then(function (res) {
        toast(res.message);
        $('admPinLama').value = '';
        $('admPinBaru').value = '';
        $('adminDefaultPinWarn').classList.add('hide');
      })
      .catch(function (err) { toast(err.message); });
  }

  // === FAQ & CHATBOT PUSTAKU ===

  function initFaqAndBot() {
    var faqHtml = '';
    FAQ_ITEMS.forEach(function (item) {
      faqHtml += '<details class="faq-item"><summary><span>' + esc(item[0]) + '</span>' + iconSvg('chevron', 16) + '</summary><p>' + esc(item[1]) + '</p></details>';
    });
    $('faqList').innerHTML = faqHtml;

    var qHtml = '';
    Object.keys(BOT_ANSWERS).forEach(function (k) {
      qHtml += '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.askBot(\'' + esc(k) + '\')">' + esc(k) + '</button>';
    });
    $('chatQuick').innerHTML = qHtml;
  }

  // === INFINITE LOGO SLIDER (MITRA & PORTAL RESMI) ===

  var PARTNER_LOGOS = [
    { name: 'Omah Baca Spensago', sub: 'SMPN 1 Gondang', code: 'OB', logoImg: 'assets/logo-omah-baca.jpg', url: '#home' },
    { name: 'Kemendikdasmen RI', sub: 'Portal Pendidikan', code: 'KD', bg: '#e8f1fd', color: '#0b2d6b', url: 'https://www.kemendikdasmen.go.id' },
    { name: 'iPusnas Perpusnas', sub: 'Perpustakaan Nasional', code: 'iP', bg: '#ccfbf1', color: '#0f766e', url: 'https://ipusnas.perpusnas.go.id/login' },
    { name: 'Rumah Pendidikan', sub: 'Superaplikasi Resmi', code: 'RP', bg: '#fef3c7', color: '#b45309', url: 'https://rumah.pendidikan.go.id/' },
    { name: 'Ruang Belajar Murid', sub: 'Materi & Latihan', code: 'RB', bg: '#e0f2fe', color: '#0369a1', url: 'https://share.google/5cYUmnGy7Rjybdsg6' },
    { name: 'Buku SIBI', sub: 'Buku Elektronik Sekolah', code: 'SB', bg: '#ede9fe', color: '#5b21b6', url: 'https://buku.kemendikdasmen.go.id/katalog' },
    { name: 'Indonesia OneSearch', sub: 'Koleksi Nusantara', code: 'OS', bg: '#fce7f3', color: '#9d174d', url: 'https://onesearch.id' },
    { name: 'KBBI Daring', sub: 'Kamus Bahasa Indonesia', code: 'KB', bg: '#dcfce7', color: '#166534', url: 'https://kbbi.web.id/' },
    { name: 'Cambridge Dictionary', sub: 'English Reference', code: 'CD', bg: '#fee2e2', color: '#991b1b', url: 'https://dictionary.cambridge.org/' },
    { name: 'Translate Jawa', sub: 'Ngoko & Krama', code: 'BJ', bg: '#fef9c3', color: '#854d0e', url: 'https://bahasajawa.id/' },
    { name: 'Al-Qur\'an Kemenag', sub: 'Mushaf & Tafsir', code: 'AQ', bg: '#d1fae5', color: '#065f46', url: 'https://quran.kemenag.go.id/' },
    { name: 'ASN Digital & INFO GTK', sub: 'Layanan GTK', code: 'GT', bg: '#f1f5f9', color: '#334155', url: 'https://info.gtk.kemendikdasmen.go.id/info' }
  ];

  function buildLogoSlideHtml(item, isDup) {
    var attrDup = isDup ? ' aria-hidden="true" tabindex="-1"' : '';
    var targetAttr = item.url.charAt(0) === '#' ? '' : ' target="_blank" rel="noopener"';
    var emblemHtml = item.logoImg
      ? '<span class="logo-emblem"><img src="' + esc(item.logoImg) + '" alt="' + esc(item.name) + '"></span>'
      : '<span class="logo-emblem" style="background:' + esc(item.bg) + ';color:' + esc(item.color) + '">' + esc(item.code) + '</span>';
    return '<a class="logo-item" href="' + esc(item.url) + '"' + targetAttr + attrDup + '>' +
      emblemHtml +
      '<div><strong style="display:block;font-size:0.84rem;line-height:1.2">' + esc(item.name) + '</strong><small style="color:var(--tx-mut);font-size:0.74rem">' + esc(item.sub) + '</small></div>' +
    '</a>';
  }

  function renderLogoSlider() {
    var track = $('logoSliderTrack');
    if (!track) return;
    var firstSet = PARTNER_LOGOS.map(function (it) { return buildLogoSlideHtml(it, false); }).join('');
    var secondSet = PARTNER_LOGOS.map(function (it) { return buildLogoSlideHtml(it, true); }).join('');
    track.innerHTML = firstSet + secondSet;
  }

  // === CALENDAR GRID 1 BULAN INTERAKTIF ===

  function normalizeCalendarKey(rawDate) {
    var s = String(rawDate || '').trim();
    var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }

  function buildCalendarEventMap() {
    var map = {};
    function pushEvt(dateStr, evt) {
      var k = normalizeCalendarKey(dateStr);
      if (!k) return;
      if (!map[k]) map[k] = [];
      map[k].push(evt);
    }

    var agendaSource = (_cachedAgenda && _cachedAgenda.length) ? _cachedAgenda : (_cachedBerita || []);
    agendaSource.forEach(function (b) {
      var start = normalizeCalendarKey(b.tanggal);
      if (!start) return;
      var end = normalizeCalendarKey(b.tanggalSelesai) || start;
      if (end < start) end = start;
      var evt = {
        id: b.id || '',
        kind: 'agenda',
        tag: b.kategori || 'Agenda',
        title: b.judul,
        desc: b.ringkasan,
        sasaran: b.sasaran || 'Semua',
        waktu: b.waktu || '',
        urgent: b.prioritas === 'Penting'
      };
      var cur = start;
      var guard = 0;
      while (cur && cur <= end && guard < 60) {
        pushEvt(cur, evt);
        cur = addDaysIsoLocal(cur, 1);
        guard++;
      }
    });

    if (_studentDashData) {
      (_studentDashData.pinjamanAktif || []).forEach(function (p) {
        pushEvt(p.jatuhTempo, { kind: 'due', tag: 'Jatuh Tempo Pinjam', title: p.judul + ' (' + p.idBuku + ')', desc: 'Kembalikan atau perpanjang tepat waktu.' });
      });
      (_studentDashData.booking || []).forEach(function (bk) {
        if (bk.status === 'Menunggu') {
          pushEvt(bk.batasAmbil, { kind: 'due', tag: 'Batas Ambil', title: bk.judul, desc: 'Ambil buku di meja sirkulasi.' });
        }
      });
    }
    return map;
  }

  function calPrevMonth() {
    _calMonth--;
    if (_calMonth < 0) {
      _calMonth = 11;
      _calYear--;
    }
    renderCalendar();
  }

  function calNextMonth() {
    _calMonth++;
    if (_calMonth > 11) {
      _calMonth = 0;
      _calYear++;
    }
    renderCalendar();
  }

  function calGoToday() {
    var now = new Date();
    _calYear = now.getFullYear();
    _calMonth = now.getMonth();
    _calSelectedDate = formatIsoDateLocal(now);
    renderCalendar();
  }

  function calSelectDate(isoDate) {
    _calSelectedDate = isoDate;
    renderCalendar();
    var evs = buildCalendarEventMap()[isoDate] || [];
    if (evs.length) {
      var firstEv = evs[0];
      var msg = formatFullDateId(isoDate) + ' — [' + firstEv.tag + '] ' + firstEv.title;
      if (evs.length > 1) msg += ' (+' + (evs.length - 1) + ' agenda lainnya)';
      toast(msg, { isAgenda: true, duration: 5200 });
    }
  }

  function formatFullDateId(isoDate) {
    var parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return isoDate;
    var dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    if (isNaN(dt.getTime())) return isoDate;
    return CAL_DAYS_FULL_ID[dt.getDay()] + ', ' + dt.getDate() + ' ' + CAL_MONTHS_ID[dt.getMonth()] + ' ' + dt.getFullYear();
  }

  function getServiceHoursByDay(dayIdx) {
    if (dayIdx === 0 || dayIdx === 6) return 'Perpustakaan Fisik Tutup · Portal Baca Online Aktif 24 Jam';
    if (dayIdx === 5) return 'Buka Layanan Sirkulasi: 07.00–11.00 WIB';
    return 'Buka Layanan Sirkulasi: 07.00–14.00 WIB (Istirahat 09.30–10.00)';
  }

  function renderCalendar() {
    var wrap = $('calendarSection');
    if (!wrap) return;

    var firstDow = new Date(_calYear, _calMonth, 1).getDay();
    var daysInMonth = new Date(_calYear, _calMonth + 1, 0).getDate();
    var prevMonthLastDay = new Date(_calYear, _calMonth, 0).getDate();
    var todayIso = formatIsoDateLocal(new Date());
    var evMap = buildCalendarEventMap();

    var cellsHtml = '';
    for (var p = firstDow - 1; p >= 0; p--) {
      cellsHtml += '<button class="cal-day is-muted" type="button" disabled>' + (prevMonthLastDay - p) + '</button>';
    }

    for (var d = 1; d <= daysInMonth; d++) {
      var mm = String(_calMonth + 1);
      var dd = String(d);
      if (mm.length < 2) mm = '0' + mm;
      if (dd.length < 2) dd = '0' + dd;
      var iso = _calYear + '-' + mm + '-' + dd;
      var dow = (firstDow + d - 1) % 7;
      var cls = 'cal-day';
      if (dow === 0) cls += ' is-sun';
      if (iso === todayIso) cls += ' is-today';
      if (iso === _calSelectedDate) cls += ' is-selected';

      var dayEvents = evMap[iso] || [];
      var hasUrgent = dayEvents.some(function (x) { return x.kind === 'agenda' && x.urgent; });
      var hasAgenda = dayEvents.some(function (x) { return x.kind === 'agenda' && !x.urgent; });
      var hasDue = dayEvents.some(function (x) { return x.kind === 'due'; });
      var dotsHtml = '<span class="cal-dots">' +
        (hasUrgent ? '<span class="cal-dot cal-dot-urgent" title="Pengumuman Penting"></span>' : '') +
        (hasAgenda ? '<span class="cal-dot" title="Agenda/Berita"></span>' : '') +
        (hasDue ? '<span class="cal-dot cal-dot-due" title="Jadwal Pinjam"></span>' : '') +
      '</span>';

      cellsHtml += '<button class="' + cls + '" type="button" onclick="OB_APP.calSelectDate(\'' + iso + '\')" aria-label="' + formatFullDateId(iso) + '">' +
        '<span>' + d + '</span>' + dotsHtml + '</button>';
    }

    var totalCells = firstDow + daysInMonth;
    var rem = (7 - (totalCells % 7)) % 7;
    for (var n = 1; n <= rem; n++) {
      cellsHtml += '<button class="cal-day is-muted" type="button" disabled>' + n + '</button>';
    }

    var selParts = _calSelectedDate.split('-');
    var selDt = selParts.length === 3
      ? new Date(parseInt(selParts[0], 10), parseInt(selParts[1], 10) - 1, parseInt(selParts[2], 10))
      : new Date();
    var selEvents = evMap[_calSelectedDate] || [];
    var selEventsHtml = '';
    var isAdm = window.OB_AUTH.isAdmin();
    if (!selEvents.length) {
      selEventsHtml = '<p style="margin:0;color:var(--tx-mut);font-size:0.86rem">Tidak ada agenda literasi atau batas peminjaman tercatat pada tanggal ini.</p>';
    } else {
      selEvents.forEach(function (ev) {
        var evActions = '';
        if (ev.kind === 'agenda' && ev.id) {
          evActions = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.copyAgendaText(\'' + esc(ev.id) + '\')">Salin</button>' +
            '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.shareAgendaWa(\'' + esc(ev.id) + '\')">Bagikan WA</button>' +
            (isAdm ? '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.openQuickAgendaModal(\'\',\'' + esc(ev.id) + '\')">Edit</button>' : '') +
          '</div>';
        }
        selEventsHtml += '<div class="cal-event-item' + (ev.urgent ? ' is-urgent' : '') + '">' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px">' +
            '<span class="tag ' + (ev.kind === 'due' ? 'tag-ok' : 'tag-warn') + '">' + esc(ev.tag) + '</span>' +
            (ev.urgent ? '<span class="tag tag-err">Penting</span>' : '') +
            (ev.sasaran ? getSasaranBadgeHtml(ev.sasaran) : '') +
          '</div>' +
          '<div><strong>' + esc(ev.title) + '</strong></div>' +
          (ev.waktu ? '<div style="font-size:0.78rem;color:var(--pri);font-weight:700;margin-top:2px">' + esc(ev.waktu) + '</div>' : '') +
          (ev.desc ? '<div style="color:var(--tx-mut);margin-top:3px">' + esc(ev.desc) + '</div>' : '') +
          evActions +
        '</div>';
      });
    }

    var leftPanel = '<div class="panel">' +
      '<div class="cal-head">' +
        '<h4 class="cal-title">' + esc(CAL_MONTHS_ID[_calMonth] + ' ' + _calYear) + '</h4>' +
        '<div class="cal-nav">' +
          '<button class="icon-btn" style="width:32px;height:32px" type="button" onclick="OB_APP.calPrevMonth()" aria-label="Bulan Sebelumnya">&lsaquo;</button>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.calGoToday()">Hari Ini</button>' +
          '<button class="icon-btn" style="width:32px;height:32px" type="button" onclick="OB_APP.calNextMonth()" aria-label="Bulan Berikutnya">&rsaquo;</button>' +
          '<button class="btn btn-soft btn-sm" type="button" onclick="OB_APP.printMonthAgenda()" title="Cetak Rekap Agenda Bulan Ini">Cetak</button>' +
        '</div>' +
      '</div>' +
      '<div class="cal-weekdays"><span>Min</span><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span></div>' +
      '<div class="cal-grid">' + cellsHtml + '</div>' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;font-size:0.76rem;color:var(--tx-mut)">' +
        '<span><span class="cal-dot cal-dot-urgent" style="display:inline-block;margin-right:5px;vertical-align:middle"></span>Pengumuman Penting</span>' +
        '<span><span class="cal-dot" style="display:inline-block;margin-right:5px;vertical-align:middle"></span>Agenda / Berita</span>' +
        '<span><span class="cal-dot cal-dot-due" style="display:inline-block;margin-right:5px;vertical-align:middle"></span>Jadwal Pinjam / Booking</span>' +
      '</div>' +
    '</div>';

    var addAgendaBtn = isAdm
      ? '<button class="btn btn-sm" type="button" onclick="OB_APP.openQuickAgendaModal(\'' + esc(_calSelectedDate) + '\')">+ Tambah Agenda di Tanggal Ini</button>'
      : '<button class="btn btn-sm" type="button" onclick="OB_APP.requestQuickAgendaForDate(\'' + esc(_calSelectedDate) + '\')">+ Tambah Agenda (Petugas)</button>';

    var rightPanel = '<div class="panel cal-detail-card">' +
      '<div>' +
        '<div class="eyebrow" style="margin-bottom:4px">Detail Tanggal Pilihan</div>' +
        '<strong style="font-size:1.02rem;color:var(--pri)">' + esc(formatFullDateId(_calSelectedDate)) + '</strong>' +
        '<div style="margin-top:6px;font-size:0.84rem;color:var(--tx-mut)">' + esc(getServiceHoursByDay(selDt.getDay())) + '</div>' +
      '</div>' +
      '<hr style="border:0;border-top:1px solid var(--bd);margin:2px 0">' +
      selEventsHtml +
      '<div class="cal-detail-actions">' +
        addAgendaBtn +
        '<button class="btn btn-outline btn-sm" type="button" onclick="OB_APP.openSaranModal(\'' + esc(_calSelectedDate) + '\')">Beri Saran / Usul Agenda</button>' +
      '</div>' +
    '</div>';

    wrap.innerHTML = leftPanel + rightPanel;
  }

  function printMonthAgenda() {
    var mmStr = String(_calMonth + 1);
    if (mmStr.length < 2) mmStr = '0' + mmStr;
    var daysCnt = new Date(_calYear, _calMonth + 1, 0).getDate();
    var ddEnd = String(daysCnt);
    if (ddEnd.length < 2) ddEnd = '0' + ddEnd;
    var monthFirstIso = _calYear + '-' + mmStr + '-01';
    var monthLastIso = _calYear + '-' + mmStr + '-' + ddEnd;

    var source = (_cachedAgenda && _cachedAgenda.length) ? _cachedAgenda : (_cachedBerita || []);
    var monthRows = source.filter(function (b) {
      var start = normalizeCalendarKey(b.tanggal);
      if (!start) return false;
      var end = normalizeCalendarKey(b.tanggalSelesai) || start;
      return start <= monthLastIso && end >= monthFirstIso;
    }).sort(function (a, b) {
      var da = normalizeCalendarKey(a.tanggal) || '';
      var db = normalizeCalendarKey(b.tanggal) || '';
      return da < db ? -1 : (da > db ? 1 : 0);
    });

    if (!monthRows.length) {
      toast('Belum ada agenda atau pengumuman pada bulan ' + CAL_MONTHS_ID[_calMonth] + ' ' + _calYear + '.');
      return;
    }

    var dynStyle = $('dynamicPrintPageStyle');
    if (dynStyle) {
      dynStyle.textContent = '@media print { @page { size: A4 portrait; margin: 10mm; } }';
    }
    var sheet = $('printSheet');
    if (!sheet) return;
    var tahun = new Date().getFullYear();
    var tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    var rowsHtml = monthRows.map(function (b, idx) {
      var sas = b.sasaran === 'Guru' ? 'Khusus Guru/TU' : (b.sasaran === 'Siswa' ? 'Khusus Siswa' : 'Semua');
      return '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td><strong>' + esc(formatAgendaDateLabel(b)) + '</strong>' + (b.waktu ? '<br><small>' + esc(b.waktu) + '</small>' : '') + '</td>' +
        '<td>' + esc(b.kategori || 'Pengumuman') + (b.prioritas === 'Penting' ? ' (PENTING)' : '') + '</td>' +
        '<td>' + esc(sas) + '</td>' +
        '<td><strong>' + esc(b.judul) + '</strong><br>' + esc(b.ringkasan) + '</td>' +
      '</tr>';
    }).join('');

    sheet.innerHTML = '<div class="print-page a4-p">' +
      '<div class="print-page-head">' +
        '<div><strong>REKAP AGENDA &amp; PENGUMUMAN ' + esc(CAL_MONTHS_ID[_calMonth].toUpperCase() + ' ' + _calYear) + '</strong> — SMP Negeri 1 Gondang</div>' +
        '<div>Total: ' + monthRows.length + ' agenda</div>' +
      '</div>' +
      '<div style="flex:1"><table class="print-agenda-table"><thead><tr><th style="width:26px">No</th><th style="width:155px">Tanggal &amp; Waktu</th><th style="width:92px">Kategori</th><th style="width:88px">Sasaran</th><th>Judul &amp; Catatan Pengumuman</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="print-page-footer">' +
        '<div><strong>Omah Baca Spensago</strong> by Ilyas Auliya Alqarany @' + tahun + '</div>' +
        '<div>Dicetak: ' + esc(tglCetak) + ' · Kertas A4 Portrait</div>' +
      '</div>' +
    '</div>';
    setTimeout(function () { window.print(); }, 180);
  }

  // === FLOATING WHATSAPP CTA ===

  function toggleWaBubble(force) {
    var b = $('waBubble');
    if (!b) return;
    var next = typeof force === 'boolean' ? force : !b.classList.contains('open');
    b.classList.toggle('open', next);
    if (next && $('chatBox')) $('chatBox').classList.remove('open');
  }

  function setWaQuickTopic(txt) {
    var inp = $('waMsgInput');
    if (!inp) return;
    inp.value = txt || '';
    inp.focus();
  }

  function sendWaChat() {
    var num = (window.OB_CONFIG && window.OB_CONFIG.WA_NUMBER) || '628132530912';
    var raw = ($('waMsgInput') ? $('waMsgInput').value : '').trim();
    var msg = raw || 'Halo Pustakawan Omah Baca Spensago, saya ingin bertanya seputar layanan perpustakaan.';
    window.open('https://wa.me/' + encodeURIComponent(num) + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    toggleWaBubble(false);
  }

  function toggleChat() {
    var next = !$('chatBox').classList.contains('open');
    $('chatBox').classList.toggle('open', next);
    if (next && $('waBubble')) $('waBubble').classList.remove('open');
  }

  function askBot(key) {
    var m = $('chatMsgs');
    m.innerHTML += '<div class="chat-bubble-user">' + esc(key) + '</div>' +
      '<div class="chat-bubble-bot">' + esc(BOT_ANSWERS[key] || '') + '</div>';
    m.scrollTop = m.scrollHeight;
  }

  function toggleGuideDropdown(force) {
    var dd = $('navGuideDd');
    if (!dd) return;
    var next = typeof force === 'boolean' ? force : !dd.classList.contains('open');
    dd.classList.toggle('open', next);
    var btn = $('btnNavGuide');
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  function openGuideModal(tab) {
    toggleGuideDropdown(false);
    switchGuideTab(tab || 'pengunjung');
    if ($('guideModal')) $('guideModal').classList.add('open');
  }

  function closeGuideModal() {
    if ($('guideModal')) $('guideModal').classList.remove('open');
  }

  function switchGuideTab(tab) {
    document.querySelectorAll('[data-gtab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-gtab') === tab);
    });
    ['pengunjung', 'siswa', 'petugas'].forEach(function (t) {
      if ($('guideTab-' + t)) $('guideTab-' + t).classList.toggle('hide', t !== tab);
    });
  }

  // === HERO TYPING TEXT EFFECT ===

  var HERO_TYPING_TITLES = [
    'Portal Baca Online 24 Jam',
    'Katalog OPAC & Booking Cetak',
    'Kartu Anggota QR & Barcode KTP',
    'Agenda, Pengumuman & Karya Siswa',
    'Akses Siswa, Guru & TU Terpadu'
  ];

  function initHeroTyping() {
    var el = $('heroTypingText');
    if (!el || !HERO_TYPING_TITLES.length) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = HERO_TYPING_TITLES[0];
      return;
    }

    var idx = 0;
    var charIdx = HERO_TYPING_TITLES[0].length;
    var isDeleting = true;
    var timer = null;

    function schedule(delay) {
      clearTimeout(timer);
      if (document.visibilityState === 'hidden') return;
      timer = setTimeout(tick, delay);
    }

    function tick() {
      var phrase = HERO_TYPING_TITLES[idx] || '';
      if (isDeleting) {
        charIdx = Math.max(0, charIdx - 1);
        el.textContent = phrase.substring(0, charIdx);
        if (charIdx === 0) {
          isDeleting = false;
          idx = (idx + 1) % HERO_TYPING_TITLES.length;
          schedule(340);
        } else {
          schedule(34);
        }
      } else {
        charIdx = Math.min(phrase.length, charIdx + 1);
        el.textContent = phrase.substring(0, charIdx);
        if (charIdx >= phrase.length) {
          isDeleting = true;
          schedule(1900);
        } else {
          schedule(62);
        }
      }
    }

    el.textContent = HERO_TYPING_TITLES[0];
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer);
      } else {
        schedule(450);
      }
    });
    schedule(1650);
  }

  // === BOOTSTRAP ===

  function init() {
    if ($('footerYear')) $('footerYear').textContent = String(new Date().getFullYear());
    document.addEventListener('click', function (e) {
      var dd = $('navGuideDd');
      if (dd && !dd.contains(e.target)) toggleGuideDropdown(false);
    });
    initTheme();
    initHeroTyping();
    initAvatarGenerator();
    initFaqAndBot();
    renderLogoSlider();
    renderCalendar();
    checkApiBanner();
    checkPostUpdateNotice();
    if (window.OB_PWA && typeof window.OB_PWA.onUpdate === 'function') {
      window.OB_PWA.onUpdate(showUpdateAvailableBanner);
    }
    window.OB_PWA.init(updateInstallUi);
    syncAuthUi();
    bootData();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    toggleTheme: toggleTheme,
    extractAvatarInitials: extractAvatarInitials,
    toggleDrawer: toggleDrawer,
    navTo: navTo,
    setActiveDeckMenu: setActiveDeckMenu,
    jumpToAgendaSection: jumpToAgendaSection,
    goToMemberOrAuth: goToMemberOrAuth,
    handleInstallClick: handleInstallClick,
    dismissInstallBanner: dismissInstallBanner,
    dismissUpdateBanner: dismissUpdateBanner,
    applyAppUpdate: applyAppUpdate,
    checkAppUpdates: checkAppUpdates,
    dismissUpdatedNotice: dismissUpdatedNotice,
    saveQuickApiUrl: saveQuickApiUrl,
    openAuthModal: openAuthModal,
    closeAuthModal: closeAuthModal,
    switchAuthTab: switchAuthTab,
    toggleRegRoleFields: toggleRegRoleFields,
    submitLoginSiswa: submitLoginSiswa,
    submitLoginGuru: submitLoginGuru,
    submitDaftarSiswa: submitDaftarSiswa,
    submitDaftarGuru: submitDaftarGuru,
    submitGantiPasswordGuru: submitGantiPasswordGuru,
    loginAdmin: loginAdmin,
    loginAdminFromModal: loginAdminFromModal,
    logout: logout,
    refreshPublicContent: refreshPublicContent,
    debouncedSearchDigital: debouncedSearchDigital,
    loadDigital: loadDigital,
    debouncedSearchOpac: debouncedSearchOpac,
    loadOpac: loadOpac,
    toggleOpacViewMode: toggleOpacViewMode,
    openBookCatalog: openBookCatalog,
    closeBookCatalog: closeBookCatalog,
    downloadBookCatalogPng: downloadBookCatalogPng,
    printPreviewBookCatalog: printPreviewBookCatalog,
    adminPrintAllBookCatalog: adminPrintAllBookCatalog,
    toggleFavorit: toggleFavorit,
    bookingBuku: bookingBuku,
    batalBooking: batalBooking,
    loadStudentDashboard: loadStudentDashboard,
    switchStudentTab: switchStudentTab,
    submitUsulan: submitUsulan,
    submitKarya: submitKarya,
    switchAdminTab: switchAdminTab,
    refreshAdminNotifs: refreshAdminNotifs,
    loadAdminPinjaman: loadAdminPinjaman,
    loadAdminBooking: loadAdminBooking,
    adminPinjam: adminPinjam,
    prosesBookingJadiPinjam: prosesBookingJadiPinjam,
    adminBatalBooking: adminBatalBooking,
    adminKembali: adminKembali,
    adminPerpanjang: adminPerpanjang,
    loadAdminKatalogList: loadAdminKatalogList,
    adminEditBuku: adminEditBuku,
    loadAdminDigitalList: loadAdminDigitalList,
    adminHapusDigital: adminHapusDigital,
    adminSimpanBuku: adminSimpanBuku,
    adminHapusBuku: adminHapusBuku,
    adminSimpanDigital: adminSimpanDigital,
    downloadExcelTemplate: downloadExcelTemplate,
    handleExcelFile: handleExcelFile,
    commitExcelImport: commitExcelImport,
    loadAdminAnggota: loadAdminAnggota,
    adminSimpanAnggota: adminSimpanAnggota,
    loadAdminGuru: loadAdminGuru,
    downloadGuruTemplate: downloadGuruTemplate,
    handleGuruExcelFile: handleGuruExcelFile,
    commitGuruExcelImport: commitGuruExcelImport,
    adminSimpanGuru: adminSimpanGuru,
    adminUbahStatus: adminUbahStatus,
    adminAktifkanSemua: adminAktifkanSemua,
    adminApproveSemuaPendaftar: adminApproveSemuaPendaftar,
    adminApprovePendaftar: adminApprovePendaftar,
    adminRejectPendaftar: adminRejectPendaftar,
    toggleAllBackupSheets: toggleAllBackupSheets,
    adminDownloadBackup: adminDownloadBackup,
    handleBackupFile: handleBackupFile,
    toggleRestoreConfirmBox: toggleRestoreConfirmBox,
    adminExecuteRestore: adminExecuteRestore,
    toggleEditRoleFields: toggleEditRoleFields,
    openEditMember: openEditMember,
    closeEditMember: closeEditMember,
    submitEditMember: submitEditMember,
    adminHapusAnggota: adminHapusAnggota,
    downloadMyCardPng: downloadMyCardPng,
    printMyCard: printMyCard,
    openCardPreview: openCardPreview,
    closeCardPreview: closeCardPreview,
    downloadPreviewCardPng: downloadPreviewCardPng,
    printPreviewCard: printPreviewCard,
    adminPrintMassCards: adminPrintMassCards,
    adminSimpanBerita: adminSimpanBerita,
    adminEditBerita: adminEditBerita,
    adminResetBeritaForm: adminResetBeritaForm,
    adminHapusBerita: adminHapusBerita,
    applyAgendaTemplate: applyAgendaTemplate,
    requestQuickAgendaForDate: requestQuickAgendaForDate,
    openQuickAgendaModal: openQuickAgendaModal,
    closeQuickAgendaModal: closeQuickAgendaModal,
    submitQuickAgenda: submitQuickAgenda,
    openSaranModal: openSaranModal,
    closeSaranModal: closeSaranModal,
    submitSaran: submitSaran,
    adminTanggapiSaran: adminTanggapiSaran,
    copyAgendaText: copyAgendaText,
    shareAgendaWa: shareAgendaWa,
    printMonthAgenda: printMonthAgenda,
    dismissToast: dismissToast,
    runToastAction: runToastAction,
    jumpToCalendarDate: jumpToCalendarDate,
    adminTanggapiUsulan: adminTanggapiUsulan,
    adminModerasiKarya: adminModerasiKarya,
    adminSimpanConfig: adminSimpanConfig,
    adminGantiPin: adminGantiPin,
    toggleChat: toggleChat,
    askBot: askBot,
    calPrevMonth: calPrevMonth,
    calNextMonth: calNextMonth,
    calGoToday: calGoToday,
    calSelectDate: calSelectDate,
    toggleWaBubble: toggleWaBubble,
    setWaQuickTopic: setWaQuickTopic,
    sendWaChat: sendWaChat,
    toggleGuideDropdown: toggleGuideDropdown,
    openGuideModal: openGuideModal,
    closeGuideModal: closeGuideModal,
    switchGuideTab: switchGuideTab
  };
})();
