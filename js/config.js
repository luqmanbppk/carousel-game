/* =====================================================================
   CAROUSEL PENGETAHUAN — KONFIGURASI
   File ini boleh diedit untuk mengganti soal / pengaturan permainan.
   ===================================================================== */
window.CP_CONFIG = {
  title: 'Carousel Pengetahuan',
  subtitle: 'Trivia Keuangan Negara',
  tagline: 'Kemenkeu Mengajar 11 • Tingkat SMA • #UangKita',

  /* Jumlah maksimal siswa dalam mode "Main Bersama Teman" */
  maxPlayers: 40,

  /* Durasi tiap fase (detik) */
  timing: {
    intro: 4,      // hitung mundur awal
    question: 18,  // soal tampil, carousel berputar + musik (bgm-carousel.mp3)
    run: 20,       // lari menuju kamar jawaban
    lock: 0.8,     // "waktu habis"
    reveal: 5,     // kunci jawaban + eliminasi
    pause: 5       // jeda antar soal (bersiap-siap)
  },

  /* Kapasitas tiap kamar = 80% dari pemain yang masih bertahan.
     Berlaku untuk SEMUA soal, termasuk soal terakhir. */
  capacityRatio: 0.8,

  /* Pembulatan kapasitas: 'floor' (80% apa adanya, default),
     'round' (pembulatan terdekat), atau 'ceil' (dibulatkan ke atas).
     Catatan: dengan 'floor', sisa 2 pemain menghasilkan kapasitas 1,
     sehingga juara bersama hanya mungkin bila tersisa >= 3 pemain.
     Pilih 'round' bila ingin 2 pemain terakhir tetap bisa juara bersama. */
  capacityRound: 'floor',

  /* Server realtime (MQTT over WebSocket) untuk mode multipemain.
     Default memakai broker publik gratis. Kode game 5 angka otomatis
     menentukan broker mana yang dipakai, jadi semua pemain otomatis
     masuk ke server yang sama. Boleh diganti broker milik sendiri. */
  brokers: [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ],
  mqttUser: '',
  mqttPass: '',
  topicPrefix: 'carpeng-km11-v1',

  /* Hash password pengawas (password: SiniAkuBuatin, peka huruf besar/kecil) */
  pengawasHash: '6fvjry0lej',

  /* Paket soal — sumber: soal_game.docx (Paket 02 / 5 soal)
     answer: indeks jawaban benar (0 = A, 1 = B, 2 = C, 3 = D) */
  questions: [
    {
      level: 'Mudah',
      q: 'PTP merupakan singkatan dari …',
      options: ['Pejabat Teknologi Pembelajaran', 'Pengembang Teknologi Pembelajaran', 'Pengembang Teknologi Pelatihan', 'Pejabat Tapi Piket'],
      answer: 1,
      explain: 'Sudah jelas.'
    },
    {
      level: 'Menengah',
      q: 'Jumlah PTP di BPPK berdasarkan Laporan Kinerja BPPK Tahun 2025 sebanyak… orang.',
      options: ['65', '53', '60', '58'],
      answer: 2,
      explain: 'Berdasarkan data komposisi SDM BPPK pada Laporan Kinerja BPPK Tahun 2025, PTP berjumlah 60 orang.'
    },
    {
      level: 'Agak Sulit',
      q: 'Sebelum tahun 2001, APBN Indonesia dimulai pada bulan ….',
      options: ['Januari', 'Maret', 'April', 'Juli'],
      answer: 2,
      explain: 'Sebelum perubahan ke tahun kalender pada 2001, tahun anggaran dimulai 1 April dan berakhir 31 Maret.'
    },
    {
      level: 'Sulit',
      q: 'Hasil dari 83² – 17² = ….',
      options: ['7.600', '6.600', '7.660', '6.666'],
      answer: 1,
      explain: '83² – 17² = (83 + 17)(83 – 17) = 100 × 66 = 6.600'
    },
    {
      level: 'Sangat Sulit',
      q: 'Instrumen investasi syariah pemerintah yang bisa dijual sebelum jatuh tempo di pasar sekunder adalah ….',
      options: ['Sukuk Tabungan', 'Deposito Syariah', 'Sukuk Ritel', 'Sukuk Wakaf Ritel'],
      answer: 2,
      explain: 'Sukuk Ritel dapat diperjualbelikan di pasar sekunder, sedangkan Sukuk Tabungan tidak dapat diperdagangkan.'
    }
  ],

  /* Lawan AI untuk mode "Main Sendiri" */
  difficulty: {
    mudah:    { label: 'Mudah',    bots: 10, accuracy: 0.70, speed: 4.2, kickRate: 0.10, chaseHuman: 0.00, pushOut: 0.00, react: [1.2, 4.0] },
    menengah: { label: 'Menengah', bots: 15, accuracy: 0.78, speed: 4.6, kickRate: 0.60, chaseHuman: 0.20, pushOut: 0.45, react: [0.8, 3.0] },
    sulit:    { label: 'Sulit',    bots: 20, accuracy: 0.85, speed: 5.0, kickRate: 1.60, chaseHuman: 0.50, pushOut: 0.90, react: [0.4, 2.0] }
  }
};
