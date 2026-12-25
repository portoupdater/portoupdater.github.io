# Panduan & Prompt Migrasi Tanpa Merusak Tampilan (Zero-UI-Change)

Dokumen ini dirancang khusus untuk memigrasikan website portofolio yang sudah jadi (seperti `hhhaaaannnnn.github.io`) agar terhubung ke Admin Control Panel **`portoupdater.github.io`** dengan jaminan **100% tampilan visual, animasi, dan struktur CSS tetap utuh seperti aslinya**.

---

## Strategi Agar Tampilan Tidak Rusak Sedikitpun

Penyebab paling umum rusaknya tampilan saat migrasi ke CMS adalah AI Agent mengubah struktur tag HTML, menghapus class CSS, atau merusak urutan inisialisasi JavaScript/animasi (seperti GSAP, ScrollTrigger, AOS, atau slider). 

Untuk mencegah hal tersebut, migrasi dilakukan dengan **3 aturan ketat**:
1. **Jangan Hapus Struktur DOM Awal:** Pertahankan konten bawaan di `index.html` sebagai *initial fallback* (sehingga tidak ada *blank screen* atau pergeseran layout saat halaman pertama kali dimuat), lalu timpa nilainya secara halus (*in-place hydration*) setelah data JSON selesai di-*fetch*.
2. **Kloning Template Kartu Asli (`cloneNode`):** Untuk bagian berulang (*Projects*, *Services*, *Experience*, *Skills*), AI Agent dilarang menulis ulang string HTML dari nol. AI wajib menyalin (`cloneNode(true)`) elemen kartu pertama yang sudah ada di DOM asli agar seluruh atribut, class CSS, dan *event listener* tetap identik.
3. **Re-inisialisasi Animasi (Jika Ada):** Jika website menggunakan pustaka animasi (seperti GSAP/ScrollTrigger/IntersectionObserver), panggil ulang fungsi *refresh*-nya tepat setelah data JSON selesai dirender.

---

## Prompt Siap Pakai untuk AI Agent (Jalankan di Workspace Portofolio)

Letakkan file ini di root proyek portofolio Anda (`hhhaaaannnnn.github.io`), buka AI Agent Anda (Cursor, Windsurf, Copilot, Claude Code), lalu jalankan prompt berikut:

```text
Baca dokumen referensi `@panduan-migrasi-zero-ui-change.md`. Tugas Anda adalah memigrasikan website portofolio di workspace ini (`hhhaaaannnnn.github.io`) agar seluruh kontennya dapat dikelola dari jarak jauh oleh Admin CMS saya di `portoupdater.github.io`, DENGAN SYARAT MUTLAK: TIDAK BOLEH MERUSAK ATAU MENGUBAH TAMPILAN VISUAL, LAYOUT, CSS, MAUPUN ANIMASI SEDIKITPUN.

Ikuti aturan ketat dan 4 langkah berikut secara berurutan:

### ATURAN ANTI-RUSAK TAMPILAN (WAJIB DIPATUHI):
1. DILARANG mengubah file CSS mana pun.
2. DILARANG mengganti nama class, struktur wrapper, atau hierarki tag HTML.
3. Gunakan teknik **In-Place Hydration & DOM Cloning**:
   - Untuk teks tunggal (Hero, About, Kontak), ubah properti `.textContent` atau `.href` / `.src` langsung pada elemen yang sudah ada tanpa menghapus elemen induknya.
   - Untuk elemen berulang (daftar proyek, layanan, pengalaman, skills), ambil elemen item pertama dari container aslinya menggunakan `.cloneNode(true)` sebagai cetakan (template), isi data JSON ke dalam elemen turunan hasil kloning tersebut, lalu masukkan ke container. Dengan cara ini, 100% class CSS dan struktur HTML asli tetap terjaga utuh.
4. Pertahankan konten HTML awal di dalam DOM sebagai fallback instan agar tidak terjadi layout shift (CLS) sebelum JSON selesai dimuat.

---

### LANGKAH 1: Setup Core Engine (`core/git-cms.js`) & Folder Aset
- Buat folder `core/`, `data/`, dan `assets/uploads/` (tambahkan `.gitkeep` di `assets/uploads/`).
- Buatkan file `core/git-cms.js` yang mengekspor class `GitCMS` dengan method publik `async getJSON(path)` menggunakan `fetch(`./${path}?t=${Date.now()}`)` agar browser selalu memuat pembaruan terbaru dari admin.

### LANGKAH 2: Ekstraksi Seluruh Konten Eksisting ke `data/*.json`
Pindai seluruh teks, link, angka, dan path gambar yang ada di halaman ini, lalu salin persis sama ke dalam file JSON terstruktur di folder `data/`:
- `data/profile.json`: Data bagian Hero & About (`name`, `tagline`, `location`, `availability`, `role`, `about_title`, `about_lead`, `about_body`, `portrait_image`, `currently`, `education`, `email`, serta link `socials`).
- `data/projects.json`: Array berisi seluruh karya pada bagian "Latest Portfolio" (`number`, `category`, `title`, `subtitle`, `year`, `cover_image`, `url`).
- `data/services.json`: Array berisi seluruh layanan pada bagian "Core Capabilities / Services" (`number`, `title`, `description`).
- `data/experience.json`: Array berisi seluruh riwayat pada bagian "Experience so far" (`period`, `date_range`, `role`, `company`, `description`).
- `data/skills.json`: Array berisi seluruh keahlian pada bagian "Stack & Tools" (`number`, `name`, `category`, `percentage`, `description`).
*(Catatan: Pertahankan path gambar lama apa adanya, seperti `images/works/...` atau `images/brand/...`, agar tidak ada gambar yang rusak).*

### LANGKAH 3: Generate Kontrak Skema (`data/schema.json`)
Buatkan file `data/schema.json` dengan struktur `{"version": "1.0", "collections": [...]}` yang mendaftarkan semua koleksi di atas (`profile` bertipe `"single"`, serta `projects`, `services`, `experience`, `skills` bertipe `"list"`). Definisikan `fields` pada setiap koleksi menggunakan tipe standar (`text`, `textarea`, `image`, `number`, `url`) beserta `label`-nya agar `portoupdater.github.io` langsung merender form editnya secara otomatis.

### LANGKAH 4: Pasang Skrip Hydration Non-Destruktif
- Tambahkan `<script type="module">` di bagian paling bawah `index.html` (setelah seluruh skrip animasi/UI bawaan dimuat).
- Import `GitCMS` dari `./core/git-cms.js`, baca seluruh file JSON di folder `data/`, dan lakukan pembaruan DOM secara *in-place* (menjaga seluruh class CSS dan animasi tetap berjalan normal).
- Jika di dalam proyek terdapat script animasi (seperti GSAP ScrollTrigger atau IntersectionObserver) atau slider/marquee, pastikan tetap berjalan normal setelah item di-render.
```

---

## Verifikasi Sebelum Push ke GitHub

Setelah AI Agent selesai memproses perintah di atas:
1. Buka website lewat **Live Server** dan bandingkan berdampingan dengan versi live `https://hhhaaaannnnn.github.io` saat ini.
2. Coba ubah satu teks kecil di `data/profile.json` secara lokal lalu refresh browser—jika teks di layar berubah mengikuti JSON namun gaya huruf, warna, jarak, dan animasinya sama persis, migrasi dinyatakan **berhasil 100%**.
3. Lakukan `git push` ke repositori, lalu tambahkan repo tersebut ke daftar *workspace* di **`portoupdater.github.io`**.
