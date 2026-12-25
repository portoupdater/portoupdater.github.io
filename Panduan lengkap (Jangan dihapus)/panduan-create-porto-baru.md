# Panduan & Prompt Pembuatan Web Portofolio Baru (Kompatibel `portoupdater.github.io`)

Dokumen ini adalah cetak biru dan **Prompt Generator** resmi untuk membuat website portofolio baru dari nol yang langsung terhubung ke Admin Control Panel terpusat **`portoupdater.github.io`** (arsitektur *One-to-Many*).

---

## Struktur Wajib Repositori Portofolio Baru

Setiap proyek portofolio baru yang Anda buat harus memiliki struktur folder berikut agar otomatis dikenali oleh `portoupdater.github.io`:

```text
repo-porto-baru/
├── index.html               # Halaman utama publik (merender data dari folder data/)
├── core/
│   └── git-cms.js           # Mesin pembaca data publik (Public Reader)
├── data/                    # "Database" konten JSON
│   ├── schema.json          # Peta struktur field (dibaca otomatis oleh portoupdater)
│   ├── profile.json         # Data identitas, bio, kontak, sosial media
│   └── projects.json        # Daftar karya / portofolio (bisa ditambah koleksi lain)
└── assets/
    └── uploads/             # Folder tujuan unggahan gambar dari portoupdater
```

---

## Aturan Wajib: Ketahanan Data GitCMS

Panel admin memperlakukan semua field sebagai opsional dan dapat menyimpan `""`, `[]`, atau item list kosong. Website portofolio baru wajib:

- Menormalkan seluruh JSON di satu helper/modul batas konten sebelum dirender (string, list, angka, boolean, record).
- Melewati item list yang kosong agar tidak tampil sebagai kartu kosong; menyembunyikan field opsional kosong pada item valid.
- Menyembunyikan section/elemen yang datanya kosong dan tidak mengasumsikan array selalu memiliki panjang tertentu.
- Menyediakan fallback judul/kategori untuk field yang kosong, dan fallback bahasa (`_en`/`_id`) bila website bilingual.
- Tidak menampilkan `undefined`/`null`, gambar rusak, atau error console saat field dikosongkan.
- Menguji ulang dengan checklist verifikasi di bagian akhir dokumen ini sebelum push.

---

## Prompt Siap Pakai untuk AI Agent (Membuat Proyek Baru)

Saat Anda ingin membuat website portofolio baru di workspace kosong, letakkan file `.md` ini di folder proyek tersebut, buka AI Agent Anda (Cursor, Windsurf, Copilot, Claude Code), lalu jalankan prompt berikut (cukup sesuaikan bagian `[DESKRIPSI GAYA VISUAL]`):

```text
Baca dokumen referensi `@panduan-create-porto-baru.md`. Saya ingin membuat website portofolio statis baru dari nol yang 100% kompatibel dan dapat dikelola secara jarak jauh oleh Admin CMS saya di `portoupdater.github.io` (arsitektur `GitCMS`).

GAYA VISUAL & TEMA YANG DIINGINKAN:
[Tulis gaya desain yang Anda mau di sini, contoh: "Minimalis modern dengan dark mode, tipografi editorial bersih, dan animasi halus saat scroll" atau "Brutalist aesthetic dengan aksen warna neon"].

Lakukan 4 langkah berikut secara berurutan di dalam workspace ini, lalu jalankan checklist verifikasi di bagian akhir dokumen:

### 1. Setup Core Engine (`core/git-cms.js`) & Struktur Folder
- Buat folder `core/`, `data/`, dan `assets/uploads/` (tambahkan `.gitkeep` di `assets/uploads/`).
- Buatkan file `core/git-cms.js` yang mengekspor class `GitCMS` dengan method publik `async getJSON(path)` yang mem-fetch file JSON lokal menggunakan `fetch(`./${path}?t=${Date.now()}`)` agar browser selalu memuat pembaruan terbaru dari admin tanpa tertahan cache.

### 2. Buat Kontrak Skema (`data/schema.json`)
Buatkan file `data/schema.json` yang mendefinisikan struktur data website ini agar `portoupdater.github.io` dapat otomatis merender form editnya. Gunakan struktur berikut (boleh ditambah koleksi seperti `experience` atau `services` jika sesuai dengan desain):
```json
{
  "version": "1.0",
  "collections": [
    {
      "id": "profile",
      "label": "Profil & Bio",
      "file": "data/profile.json",
      "type": "single",
      "fields": [
        { "key": "name", "label": "Nama Lengkap", "type": "text" },
        { "key": "role", "label": "Jabatan / Role", "type": "text" },
        { "key": "tagline", "label": "Tagline Hero", "type": "text" },
        { "key": "about", "label": "Tentang Saya", "type": "textarea" },
        { "key": "avatar", "label": "Foto Profil", "type": "image" },
        { "key": "location", "label": "Lokasi", "type": "text" },
        { "key": "email", "label": "Email Kontak", "type": "text" },
        { "key": "github", "label": "URL GitHub", "type": "url" },
        { "key": "linkedin", "label": "URL LinkedIn", "type": "url" }
      ]
    },
    {
      "id": "projects",
      "label": "Daftar Proyek",
      "file": "data/projects.json",
      "type": "list",
      "itemLabel": "title",
      "fields": [
        { "key": "title", "label": "Judul Proyek", "type": "text" },
        { "key": "category", "label": "Kategori", "type": "text" },
        { "key": "year", "label": "Tahun", "type": "text" },
        { "key": "description", "label": "Deskripsi Singkat", "type": "textarea" },
        { "key": "cover_image", "label": "Gambar Cover", "type": "image" },
        { "key": "tags", "label": "Teknologi / Tags", "type": "tags" },
        { "key": "demo_url", "label": "Link Demo / Repo", "type": "url" }
      ]
    }
  ]
}
```
- Semua field bersifat opsional; jangan menganggap ada field yang wajib terisi.
- Field yang dikelola panel harus datar (`text`, `textarea`, `number`, `url`, `tags`, `image`, `gallery`, `file`). Key bersarang/ekstra di luar skema tetap aman dipertahankan panel, tetapi tidak diedit dari form.
- Untuk website bilingual, gunakan pasangan key `_en` dan `_id` (mis. `title_en`, `title_id`) dan isi `itemLabel` dengan salah satunya.

### 3. Buat Data Awal (`data/profile.json` & `data/projects.json`)
- Isi `data/profile.json` dan `data/projects.json` dengan data dummy/placeholder yang realistis dan sesuai persis dengan key yang didefinisikan di `data/schema.json` (gunakan placeholder image yang valid seperti `https://placehold.co/800x600/18181b/ffffff?text=Project+Preview` untuk proyek awal).
- Semua field boleh kosong atau salah tipe dari panel, jadi jangan membuat kode yang mengandalkan semua field selalu terisi.

### 4. Bangun Halaman Utama (`index.html`) Berbasis Data Dinamis
- Buat `index.html` yang responsif, modern, dan sesuai dengan gaya visual yang diminta.
- DILARANG menulis mati (hardcode) teks profil maupun daftar proyek di dalam HTML.
- Gunakan `<script type="module">` untuk mengimpor `GitCMS` dari `./core/git-cms.js`, memanggil `getJSON('data/profile.json')` dan `getJSON('data/projects.json')`, lalu merender seluruh konten ke halaman secara dinamis.
- Buat helper normalisasi konten (string/list/angka/boolean/record) dan lewatkan semua data JSON melalui helper tersebut sebelum dirender.
- Lewati item list yang kosong, sembunyikan field/section kosong, dan jangan mengasumsikan array (galeri, gambar, fase, dsb.) selalu punya item pada indeks tertentu.
- Sediakan fallback judul/kategori; jika bilingual, field `_en`/`_id` yang kosong harus fallback ke bahasa lain termasuk saat toggle bahasa.
- Pastikan kode aman dari XSS (gunakan `.textContent` untuk teks biasa) dan memiliki state loading yang halus sebelum data JSON muncul.
```

---

## Checklist Verifikasi Sebelum Push

- [ ] Tambah item baru di panel tanpa mengisi field utama; item kosong tidak tampil sebagai kartu kosong di website publik.
- [ ] Daftar item di admin tetap menampilkan judul dari field lain (fallback bilingual/field teks lain); `"Item N"` hanya muncul jika item benar-benar kosong.
- [ ] Kosongkan field opsional (gambar, file, galeri, tags, deskripsi): tidak ada `undefined`/`null` tampil, gambar rusak, atau error console.
- [ ] Hapus semua item pada salah satu koleksi list: section terkait hilang atau menampilkan empty state rapi, halaman tidak crash.
- [ ] Kurangi/kosongkan item galeri, fase, atau gambar: kode tidak mengasumsikan indeks array selalu ada.
- [ ] Jika bilingual: isi hanya salah satu bahasa (`_en` atau `_id`), toggle bahasa, lalu refresh; teks tetap tampil.
- [ ] Jalankan build/lint lokal dan cek console browser tanpa error.

---

## Cara Menghubungkan ke `portoupdater.github.io` Setelah Selesai

1. **Publish ke GitHub:** Buat repositori baru di GitHub (misalnya `porto-desain.github.io`), push seluruh kode hasil generate AI Agent, dan aktifkan **GitHub Pages**.
2. **Buat Fine-Grained PAT:** Buat token baru di GitHub Settings yang hanya memiliki akses *Read & Write* (`Contents` dan `Actions`) khusus untuk repositori baru tersebut.
3. **Tambahkan ke `portoupdater.github.io`:**
   - Buka `portoupdater.github.io`.
   - Klik **Tambah Workspace Baru**, masukkan nama label, owner, nama repo baru, `liveUrl`, dan PAT-nya.
   - Halaman admin akan langsung membaca `data/schema.json` dan siap digunakan untuk mengganti data dummy dengan konten asli Anda.
   - Setelah terhubung, uji ulang checklist verifikasi di atas dengan mengubah/mengosongkan beberapa field dari panel.
