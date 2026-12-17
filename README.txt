CAROUSEL PENGETAHUAN - Gamifikasi Battle Royale Kasual (SCORM 1.2)
====================================================================
Tema   : Kemenkeu Mengajar 11 - Tingkat SMA (#UangKita)
Soal   : Paket 02 / 5 soal (Trivia Keuangan Negara), dapat diedit di js/config.js
Format : SCORM 1.2 (Moodle) + bisa di-hosting statis (GitHub Pages)


1. UNGGAH KE MOODLE
-------------------
a. Tambah aktivitas > "SCORM package" > unggah file ZIP ini apa adanya (jangan diekstrak).
b. Pengaturan tampilan yang disarankan:
   - Display package : "New window" (agar bisa layar penuh), atau "Current window"
     dengan lebar 100% dan tinggi minimal 600 px.
   - Pemain memerlukan internet hanya untuk mode "Main Bersama Teman".
c. Nilai yang dikirim ke Moodle: persentase jawaban benar (0-100) dan status "completed".
   Nama siswa dari Moodle otomatis diisikan ke kolom nama (huruf & angka saja).


2. BAGIKAN LEWAT GITHUB PAGES
-----------------------------
a. Ekstrak ZIP ini.
b. Buat repository baru di GitHub, unggah SELURUH isi folder (index.html harus berada di root).
c. Settings > Pages > Source: "Deploy from a branch" > Branch: main, folder: / (root) > Save.
d. Tunggu 1-2 menit. Link game: https://NAMA-AKUN.github.io/NAMA-REPO/


3. CARA MAIN
------------
MAIN SENDIRI
  Isi nama (maks. 15 karakter, huruf & angka), pilih avatar, pilih tingkat kesulitan:
  Mudah (10 lawan AI, tidak agresif), Menengah (15, terkadang agresif), Sulit (20, sangat agresif).

MAIN BERSAMA TEMAN (maks. 40 siswa per room)
  1. Pengawas menekan "Login Pengawas" (kanan atas halaman utama).
     Password: SiniAkuBuatin   (huruf besar/kecil berpengaruh)
  2. Layar Pengawas menampilkan KODE GAME 5 angka (acak). Tampilkan ke siswa, misal lewat proyektor.
  3. Siswa: "Main Bersama Teman" > masukkan kode > isi nama & pilih avatar > masuk lobby.
     Nama yang sama tidak boleh dipakai dua kali (muncul peringatan "Nama sudah digunakan").
  4. Pengawas menekan MULAI. Pengawas dapat memantau dari segala sisi (kamera Lebar/Bebas,
     seret layar untuk memutar, scroll untuk zoom, klik nama pemain untuk mengikuti kamera),
     dan dapat menekan "Akhiri Permainan" kapan saja.
  5. Setelah selesai, Pengawas bisa "Kembali ke Lobby" (kode sama) untuk ronde berikutnya.
  PENTING: Biarkan tab/jendela Pengawas tetap terbuka selama permainan, karena perangkat
  Pengawas bertindak sebagai Master Game.

ALUR TIAP SOAL
  Soal tampil 18 detik di atas carousel (carousel berputar + musik bgm-carousel) > carousel berhenti >
  "Segera lari menuju kamar jawaban anda!" (20 detik, pilihan jawaban muncul di bawah label
  kamar A-D) > kunci jawaban (label hijau = benar, merah = salah) > pemain di kamar salah atau
  masih di arena tereliminasi (efek tertembak) dan menjadi spectator > jeda 5 detik
  "Bersiap-siap!", avatar otomatis kembali ke carousel.
  Kapasitas tiap kamar = 80% pemain yang masih bertahan (lampu BIRU = penuh, pintu tertutup),
  dibulatkan ke bawah dan minimal 1. Aturan kapasitas ini BERLAKU UNTUK SEMUA SOAL, TERMASUK
  SOAL TERAKHIR. Yang paling cepat masuk yang mendapat tempat; bila kamar sudah penuh, pendatang
  terakhir terdorong keluar pintu (bila sempat masuk lalu ditendang keluar, waktu masuk pertama
  tidak dihitung - yang dihitung adalah saat masuk kembali).
  JUARA: pada soal terakhir, SEMUA pemain yang bertahan di kamar jawaban benar menjadi
  CHAMPION bersama-sama (bisa lebih dari satu orang). Tidak ada lagi pemangkasan menjadi
  1 juara. Saat soal terakhir dimulai muncul pengumuman "SOAL TERAKHIR: SEMUA YANG BENAR
  JADI JUARA!", dan penjelasan lengkapnya ada di menu "Cara Bermain".

KONTROL
  Desktop : Panah = gerak 8 arah, A = lompat, D = tendang (lawan jatuh 3 detik; tendang lagi
            saat terjatuh untuk mendorongnya keluar kamar), C = ganti kamera,
            Q/E = putar kamera, scroll = zoom, seret mouse = putar kamera.
  Ponsel  : joystick transparan (kiri), tombol A & D (kanan), seret layar untuk memutar kamera,
            cubit untuk zoom. Hanya mode landscape (mode portrait menampilkan peringatan).


4. MENGGANTI SOAL / PENGATURAN
------------------------------
Buka js/config.js dengan editor teks:
  - questions : teks soal, 4 pilihan (A-D), answer (0=A, 1=B, 2=C, 3=D), pembahasan.
  - timing    : durasi tiap fase (detik).
  - maxPlayers, capacityRatio, difficulty (jumlah & perilaku lawan AI).
  - capacityRound : pembulatan kapasitas kamar. 'floor' (default, 80% apa adanya),
    'round' (pembulatan terdekat) atau 'ceil' (ke atas). Dengan 'floor', sisa 2 pemain
    menghasilkan kapasitas 1 sehingga juara bersama baru mungkin bila tersisa >= 3 pemain;
    gunakan 'round' bila ingin 2 pemain terakhir pun bisa menjadi juara bersama.


5. SERVER REALTIME (MODE MULTIPEMAIN)
-------------------------------------
Mode multipemain memakai server MQTT-over-WebSocket publik gratis (HiveMQ, EMQX, Mosquitto).
Kode game otomatis menentukan server yang dipakai sehingga semua pemain masuk ke server yang sama.
  - Jaringan sekolah/kantor harus mengizinkan koneksi WebSocket aman ke port 8884, 8084, atau 8081.
  - Server publik tidak menjamin ketersediaan. Untuk kelas besar/acara resmi, disarankan memakai
    broker sendiri (mis. HiveMQ Cloud gratis): isi alamat wss di "brokers" serta mqttUser/mqttPass
    pada js/config.js.
  - Data yang dikirim hanya posisi avatar, nama panggilan, dan status permainan.
Mode "Main Sendiri" tidak memerlukan server.

Catatan keamanan: password Pengawas disimpan dalam bentuk hash di config.js; ini pengaman ringan
untuk kelas, bukan sistem login yang aman.


6. KREDIT
---------
- Grafis 3D, musik chiptune, dan efek suara dibuat secara prosedural (orisinal) di dalam kode.
- Musik saat soal tampil: assets/audio/bgm-carousel.mp3 (file dari pengguna). Ganti file ini
  dengan nama yang sama untuk mengganti musik.
- Font: Archivo Black, Fira Sans, Poppins (SIL Open Font License).
- Gambar carousel di halaman utama: aset yang disediakan pengguna.
