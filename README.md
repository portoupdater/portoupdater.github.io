# Gitara CMS
 
[**Buka Gitara Studio**](https://gitaracms.github.io/) · [Kode sumber](https://github.com/gitaracms/gitaracms.github.io)

**Satu panel statis untuk mengelola konten JSON di banyak repositori GitHub.**

`Gitara Studio` adalah panel admin berbasis web (tanpa backend) yang berfungsi sebagai *One-to-Many CMS*: satu panel admin dapat mengelola banyak repositori website statis melalui GitHub REST API. Konten website tidak disimpan di database, melainkan sebagai file JSON di repositori GitHub target, sehingga setiap perubahan langsung menjadi commit dan dapat di-deploy oleh GitHub Pages.

---

## Dua cara memakai Gitara

- **Studio** adalah panel GitHub Pages di `index.html`. Hubungkan repo website untuk mengedit konten.
- **Framework** terdiri dari modul `core/` dan CLI `gitara.mjs`. Developer menjalankannya dari checkout Gitara dengan Node.js 20+ untuk menyiapkan repo website terpisah. Studio dan CLI memakai skema yang sama.

## Framework dan CLI

Gunakan Node.js 20 atau lebih baru. Paket npm berisi CLI, core, preset dan SDK preview. Panel Studio di-host terpisah. Pilih satu perintah inisialisasi untuk setiap situs baru.

```sh
npx gitara@latest list
npx gitara@latest init ./website --preset portfolio --dry-run
npx gitara@latest init ./website --preset portfolio
```

Untuk memakai modul dari aplikasi, jalankan `npm install gitara`, kemudian gunakan `import { Gitara } from 'gitara'`. Jangan sertakan PAT di website publik.

## Editor opsional

Skema lama tetap menggunakan editor asal. Tambahkan koleksi berikut ke array `collections` di `data/schema.json` sesuai kebutuhan.

```json
[
  {
    "id": "profile", "type": "single", "file": "data/profile.json",
    "label": "Profil", "preview": true,
    "fields": [
      {"key":"name","type":"text","label":"Nama"},
      {"key":"intro","type":"markdown","label":"Pengantar"},
      {"key":"about","type":"richtext","label":"Tentang"}
    ]
  },
  {"id":"guide","label":"Panduan","type":"single","file":"content/guide.md"}
]
```

- `markdown` menyimpan teks Markdown, `richtext` menyimpan HTML. Keduanya didukung dalam objek maupun item daftar. Frontend harus merender format tersebut dan menyaring HTML sebelum ditampilkan.
- Satu koleksi `single` dapat menunjuk satu berkas `.md`. Studio mempertahankan blok front matter YAML dan mengedit bagian isi. Tidak ada parsing atau eksekusi MDX.
- Gunakan **Sumber** untuk HTML khusus, gambar, tabel, atau Markdown yang perlu dipertahankan persis. **Visual** terbuka otomatis untuk rich text dan Markdown. Editor menyaring HTML dan tidak memuat gambar eksternal. Preset baru memakai richtext untuk paragraf panjang. Untuk situs lama, ubah textarea menjadi richtext hanya setelah frontend mendukung HTML yang disanitasi. Mengedit di mode Visual dapat menormalkan Markdown dan menghapus elemen yang tidak didukung. Periksa sumber sebelum menyimpan.
- Untuk membangun ulang bundle editor di checkout, jalankan `npm install` lalu `npm run build:editor`. Lisensi dependensi ada di `EDITOR-LICENSES.txt`.

### Edit teks pada situs

Untuk koleksi JSON `single`, aktifkan `"preview":true`, isi Live URL HTTPS tepercaya di workspace dan pasang SDK pada situs yang mengizinkan iframe dari Studio. Gunakan origin berbeda dari Studio. Contoh untuk bundler setelah instalasi paket npm berikut menggunakan ID koleksi dan key field.

```html
<h1 data-gitara="profile.name">Nama</h1>
<script type="module">
  import { enableGitaraPreview } from 'gitara/preview';
  enableGitaraPreview();
</script>
```

Tanpa bundler, salin `preview.js` ke situs dan impor dari `./preview.js`. Untuk Studio yang di-host sendiri, berikan origin Studio sebagai argumen. Tombol **Edit di situs** membuka pratinjau setelah konfirmasi. Hanya teks pada elemen sederhana tanpa anak yang ditandai dan sesuai field `text` atau `textarea` yang disinkronkan. Klik **Simpan Perubahan** di Studio untuk commit. Gunakan form biasa jika embedding diblokir atau SDK belum dipasang.

## CLI lokal

Dari folder Gitara, jalankan salah satu contoh berikut. Ganti folder tujuan sesuai proyek.

```sh
node gitara.mjs list
node gitara.mjs init ../website --preset landing --dry-run
node gitara.mjs init ../website --preset landing
node gitara.mjs init ../agenda --preset custom --collections "Agenda,Galeri,Sponsor"
```

| Preset | ID | Contoh isi |
|---|---|---|
| Portfolio | `portfolio` | Profil, proyek, keahlian, pengalaman, organisasi, pendidikan |
| Landing Page | `landing` | Hero, fitur, harga, testimoni, FAQ, CTA |
| Company Profile | `company` | Profil, layanan, tim, klien, kontak |
| Blog | `blog` | Artikel, kategori, tag, penulis |
| Product Catalog | `catalog` | Produk, kategori, harga, promo |
| Restaurant | `restaurant` | Menu, kategori, promo, lokasi |
| Documentation | `docs` | Panduan, tutorial, API, perubahan |
| Education | `education` | Profil, pengajar, program, prestasi, pengumuman |
| Custom | `custom` | Daftar koleksi sendiri, default Halaman |

Custom membuat koleksi daftar dengan judul, deskripsi dan gambar. Ubah field atau tipe koleksi di `data/schema.json`. CLI menulis JSON lokal tanpa push. Commit dan push berkas situs untuk membacanya di Studio. Skema yang sudah ada tetap menjadi sumber sidebar. Inisialisasi tidak membuat desain frontend atau mengubah skema lama.

## Mulai dengan Gitara

1. Jalankan `npm run dev` dan buka `http://localhost:3000` atau gunakan panel yang di-deploy melalui Pages.
2. Pilih **Tambah Website Pertama** lalu hubungkan repo dan branch situs. Gunakan token dengan akses hanya ke repo target.
3. Untuk repo tanpa skema, pilih salah satu dari sembilan preset di bawah. Periksa daftar file sebelum inisialisasi.
4. Untuk situs yang sudah ada, petakan data ke `data/schema.json`. Gunakan panduan migrasi agar tampilan dan animasi lama tetap utuh. Frontend harus membaca berkas JSON tersebut.

Preset di `core/starters.js` hanya membuat data awal. Untuk membuat jenis situs lain cukup definisikan koleksi sendiri. Skema ditulis terakhir setelah data. Setiap file dibuat dalam commit terpisah. Jika koneksi terputus, ulangi dengan preset yang sama. File lama yang bentuknya cocok akan dipakai kembali. Periksa kesesuaian field secara manual.

Jalankan `npm test` untuk menguji preset, kompatibilitas ekspor `GitCMS` dan perlindungan data lama. Impor baru juga dapat memakai `import { Gitara } from './core/git-cms.js'`.

## Tujuan

- **Menyediakan fondasi terstruktur** untuk membangun website di GitHub Pages: struktur folder baku, kontrak data (`data/schema.json`), dan mesin baca/tulis data (`core/git-cms.js`).
- **Memisahkan konten dari tampilan**: desain/UI website bebas dibuat sesuai keinginan, sementara konten dikelola lewat file JSON yang tervalidasi skema.
- **Satu panel untuk banyak website**: satu admin dapat mengelola beberapa repositori situs (mis. `nama.github.io`, `porto-desain.github.io`) hanya dengan berpindah *workspace*.
- **Tanpa server dan tanpa database**: seluruh operasi admin berjalan di browser menggunakan GitHub REST API dan Fine-Grained Personal Access Token (PAT).
- **Mengakomodasi konten yang berbeda-beda**: setiap koleksi boleh punya gambar atau tidak, boleh berisi PDF/dokumen, dan boleh berisi galeri banyak gambar. Semua field bersifat opsional.

---

## Arsitektur (One-to-Many)

```text
                    +--------------------------------------+
                    |        ADMIN CONTROL PANEL           |
                    |        Gitara Studio        |
                    |                                      |
                    |  - Workspace Manager (One-to-Many)   |
                    |  - Schema-Driven Dynamic Form UI     |
                    |  - Media (Gambar, Galeri, PDF)       |
                    |  - Workflow Trigger                  |
                    +------------------+-------------------+
                                       |
                    GitHub REST API (HTTPS + Fine-Grained PAT)
                                       |
              +------------------------+------------------------+
              v                                                 v
 +-------------------------------+             +-------------------------------+
 |      TARGET REPO (Porto A)    |             |      TARGET REPO (Porto B)    |
 |  nama.github.io               |             |  porto-baru.github.io         |
 |  ├── index.html               |             |  ├── index.html               |
 |  ├── core/git-cms.js          |             |  ├── core/git-cms.js          |
 |  ├── data/schema.json         |             |  ├── data/schema.json         |
 |  ├── data/profile.json        |             |  ├── data/profile.json        |
 |  ├── data/projects.json       |             |  └── data/...                 |
 |  └── assets/uploads/          |             |  └── assets/uploads/          |
 +-------------------------------+             +-------------------------------+
```

### Prinsip desain

1. **Zero-Coupling** — Panel admin tidak menyimpan tampilan atau data khusus portofolio mana pun. Form edit dirender otomatis dari `data/schema.json` milik repositori target.
2. **Schema-Driven** — Setiap repositori mendefinisikan koleksi kontennya sendiri (`single` atau `list`) beserta field-nya. Menambah koleksi baru cukup mengubah `schema.json` di repo target.
3. **Tidak Ada Autosave** — Semua perubahan konten (termasuk item daftar dan unggahan gambar/PDF) ditahan di layar sebagai draft dan hanya di-commit saat tombol **Simpan Perubahan** diklik. Ini mencegah commit dan build CI berulang kali (anti-spam GitHub Actions).
4. **Isolasi keamanan** — Setiap workspace memakai Fine-Grained PAT sendiri dengan izin minimal (`Contents` dan `Actions` Read & Write) yang dibatasi ke repositori target.
5. **Cross-Repo Preview** — Karena admin dan website berada di domain berbeda, setiap workspace menyimpan `liveUrl` untuk menampilkan gambar relatif dengan benar (fallback ke GitHub Raw jika belum ter-deploy).
6. **Git sebagai sumber kebenaran** - Simpan konten = commit ke repo target. Riwayat perubahan, rollback, dan deploy sepenuhnya mengikuti alur Git/GitHub.
7. **Tahan data kosong** - Semua field bersifat opsional. Panel tidak menghapus key yang tidak terdaftar di skema, dan website publik wajib menormalkan nilai kosong/salah tipe, melewati item daftar yang kosong, serta memakai fallback yang aman.

---

## Komponen di Repositori Ini

| Path | Peran |
| --- | --- |
| `index.html` | Aplikasi Admin Control Panel (single-page, Tailwind via CDN). Berisi workspace manager, form dinamis berbasis skema, editor koleksi `single`/`list`, upload media (gambar, galeri, PDF/dokumen), trigger workflow, activity log, export/import backup. |
| `core/git-cms.js` | Mesin inti `GitCMS` (ES module tanpa dependensi). Dipakai admin (dengan PAT) dan dapat disalin ke repo portofolio sebagai *public reader* (tanpa PAT). |
| `server.mjs` | Dev server statis sederhana (`node server.mjs`) untuk menjalankan panel secara lokal. |
| `.github/workflows/deploy-pages.yml` | Workflow GitHub Actions untuk men-deploy panel ini ke GitHub Pages. |
| `Panduan lengkap (Jangan dihapus)/` | Dokumen spesifikasi arsitektur, panduan membuat portofolio baru, dan panduan migrasi tanpa mengubah tampilan. |

---

## Contoh Struktur Repositori Target

Agar dapat dikelola oleh panel ini, setiap repositori situs mengikuti struktur baku berikut:

```text
repo-portofolio/
├── index.html               # Halaman publik, merender konten dari data/*.json
├── core/
│   └── git-cms.js           # Public reader (membaca JSON lokal, tanpa PAT)
├── data/
│   ├── schema.json          # Kontrak struktur konten (dibaca otomatis oleh admin)
│   ├── profile.json         # Contoh koleksi single
│   └── projects.json        # Contoh koleksi list
└── assets/
    └── uploads/             # Tujuan unggahan default dari panel admin
```

- `data/schema.json` adalah satu-satunya path yang dibaca panel untuk menemukan skema.
- Setiap koleksi boleh menunjuk file JSON di path lain, mis. `src/content/data/works.json` pada proyek Next.js/Astro (lihat bagian [Migrasi Website yang Sudah Ada](#migrasi-website-yang-sudah-ada)).
- Field `folder` pada field media dapat mengarahkan unggahan ke folder lain (mis. `images/works`).

### Kontrak `data/schema.json`

Contoh lengkap yang menunjukkan koleksi dengan gambar, PDF, galeri, dan koleksi tanpa gambar:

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
        { "key": "about", "label": "Tentang Saya", "type": "textarea" },
        { "key": "avatar", "label": "Foto Profil", "type": "image" },
        { "key": "resume", "label": "CV / Resume (PDF)", "type": "file", "accept": ".pdf,application/pdf", "folder": "assets/uploads" },
        { "key": "github", "label": "URL GitHub", "type": "url" }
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
        { "key": "description", "label": "Deskripsi", "type": "textarea" },
        { "key": "cover_image", "label": "Gambar Cover", "type": "image", "folder": "assets/uploads" },
        { "key": "gallery", "label": "Galeri Proyek", "type": "gallery", "folder": "assets/uploads" },
        { "key": "report", "label": "Laporan (PDF)", "type": "file", "accept": ".pdf,application/pdf" },
        { "key": "tags", "label": "Teknologi / Tags", "type": "tags" },
        { "key": "demo_url", "label": "Link Demo", "type": "url" }
      ]
    },
    {
      "id": "experience",
      "label": "Pengalaman",
      "file": "data/experience.json",
      "type": "list",
      "itemLabel": "role",
      "fields": [
        { "key": "role", "label": "Posisi", "type": "text" },
        { "key": "company", "label": "Perusahaan", "type": "text" },
        { "key": "period", "label": "Periode", "type": "text" },
        { "key": "description", "label": "Deskripsi", "type": "textarea" },
        { "key": "logo", "label": "Logo Perusahaan", "type": "image", "folder": "assets/uploads" }
      ]
    }
  ]
}
```

#### Properti koleksi

| Properti | Wajib | Keterangan |
| --- | --- | --- |
| `id` (atau `key`) | ya | ID unik koleksi, tampil di navigasi. |
| `label` | tidak | Nama koleksi di panel. |
| `file` | ya | Path file JSON di repo target, mis. `data/projects.json`. |
| `type` | ya | `single` (satu objek JSON) atau `list` (array objek, dengan tambah/edit/hapus/ubah urutan). |
| `itemLabel` | tidak | Key field yang dipakai sebagai judul item di daftar (mis. `title`, `role`). |
| `fields` | ya | Daftar field di bawah. |

#### Tipe field yang didukung

| Tipe | Disimpan sebagai | Kegunaan |
| --- | --- | --- |
| `text` | string | Teks satu baris. |
| `textarea` | string | Teks panjang. |
| `number` | number (atau string jika kosong) | Angka, mis. persentase keahlian. |
| `url` | string | Tautan; tampil tombol buka di daftar. |
| `tags` | array string | Dipisah koma di form, mis. teknologi proyek. |
| `image` | string (path/URL atau `""`) | Satu gambar: cover proyek, avatar, logo, foto pengalaman. |
| `gallery` | array string (path/URL) | Banyak gambar sekaligus: galeri proyek, halaman resume, foto editorial. |
| `file` | string (path/URL atau `""`) | Satu dokumen non-gambar, mis. PDF CV, proposal, laporan. |

#### Properti field

| Properti | Wajib | Keterangan |
| --- | --- | --- |
| `key` | ya | Nama properti di JSON. Harus sama dengan key yang dibaca website publik. |
| `label` | tidak | Label di form (default: `key`). |
| `type` | tidak | Salah satu tipe di atas (default: `text`). |
| `folder` | tidak | Hanya `image`, `gallery`, `file`. Folder tujuan unggahan di repo target (default `assets/uploads`). Path di JSON menjadi `<folder>/<nama-file>`. |
| `accept` | tidak | Hanya `file`. Atribut `accept` untuk pemilih file dan validasi di panel (default `.pdf,application/pdf`). Contoh lain: `.pdf,.doc,.docx,.ppt,.pptx`. |

#### Penting: gambar dan PDF bersifat opsional

- Semua field boleh kosong. Tidak ada field wajib.
- Jika `image` atau `file` dikosongkan, nilainya disimpan sebagai `""`. Jika `gallery` dikosongkan, nilainya `[]`.
- Koleksi `projects` boleh punya field `image`, boleh juga tidak. Koleksi `experience` boleh tanpa gambar sama sekali. Halaman root (`profile`) boleh tanpa avatar. Website publik cukup menangani nilai kosong (mis. sembunyikan elemen gambar atau pakai placeholder).
- Key yang ada di JSON tetapi tidak didaftarkan di `schema.json` **tidak dihapus**. Panel mempertahankan data asli objek/array tersebut saat menyimpan. Jadi struktur bersarang (mis. blok `body`, `coverVideo`, `socials`) tetap aman selama tidak diedit dari panel.

#### Judul item daftar & ketahanan data kosong

- `itemLabel` dipakai sebagai judul item di daftar admin. Jika field tersebut kosong, panel otomatis mencoba field pasangan bilingual (`_en`/`_id`), field umum (`title`, `name`, `judul`, `nama`), lalu field `text`/`textarea` lain yang terisi. Fallback `"Item N"` hanya muncul jika item benar-benar tidak punya teks.
- Subtitle item tidak menampilkan ulang field yang sudah dipakai sebagai judul.
- Website publik wajib memperlakukan semua field sebagai opsional: `""`, `[]`, `null`, atau key yang hilang harus aman. Normalisasi data di satu helper/modul batas konten sebelum dirender.
- Item daftar yang kosong (mis. hanya berisi `slug`/`id` tanpa konten) harus dilewati agar tidak menjadi kartu kosong. Field opsional yang kosong pada item valid disembunyikan.
- Jangan mengasumsikan array selalu punya panjang tertentu (galeri, fase, gambar, dsb.) dan jangan menampilkan section/elemen kosong.
- Website bilingual harus melakukan fallback `_en`/`_id` saat bahasa aktif kosong, termasuk ketika toggle bahasa.
- Validasi nilai khusus: angka di-clamp, boolean dibaca aman, serta email/URL/timezone kosong atau tidak valid tidak boleh membuat halaman crash.

---

## Alur Kerja

### 1. Manajemen Workspace

Pengguna menambahkan workspace (label, owner, repo, branch, `liveUrl`, PAT). Daftar workspace disimpan di `localStorage` browser (`gitcms_workspaces`) dan dapat dipindahkan antar perangkat lewat **Export / Import Backup JSON**. Saat workspace dipilih, panel memverifikasi koneksi dan hanya menampilkan owner/repo yang benar-benar dapat dibaca dan ditulis oleh PAT.

### 2. Schema Discovery & Auto-Bootstrap

- Admin membaca `data/schema.json` dari repo target.
- Jika belum ada (repo baru), panel menampilkan layar **Inisialisasi Repo Baru** yang menawarkan pilihan skema dan daftar file yang akan dibuat.
- Jika ada, navigasi koleksi dan form edit dibangun otomatis dari skema.

### 3. Operasi Konten (CRUD) & Media

- **Baca**: `getJSON(path)` mengambil file lewat GitHub Contents API dan menyimpan `sha` di memori (`shaCache`) untuk mencegah konflik update.
- **Tulis**: `saveJSON(path, data)` meng-encode Base64 (aman UTF-8) lalu melakukan commit via `PUT /contents/{path}`.
- **Draft & Simpan**: perubahan pada halaman `single` maupun `list` (tambah/edit/hapus/urutkan item, pilih gambar/PDF, tambah/hapus gambar galeri) hanya mengubah data di layar. Commit terjadi sekali saat **Simpan Perubahan**.
- **Media**: file yang dipilih ditahan di memori (`pendingUploads`) dengan pratinjau lokal. Saat **Simpan Perubahan**, `flushPendingUploads(data)` hanya mengunggah file yang path-nya masih dipakai di data final, ke `<folder>/<timestamp>-<nama-aman>`. Jadi file yang dibatalkan/dihapus sebelum simpan tidak pernah masuk repo.
- **Batas ukuran**: gambar dan item galeri maks. 5 MB per file; dokumen (`file`) maks. 20 MB.
- **Hapus file**: `deleteFile(path)` menghapus file dari repo target (dipanggil manual, bukan otomatis dari form).

### 4. Workflow Dispatch (Opsional)

Panel menampilkan workflow GitHub Actions di repo target yang memiliki trigger `workflow_dispatch` di branch aktif (`getWorkflows`) dan dapat memicunya secara manual (`triggerWorkflow`). Workflow yang hanya punya trigger `push` (seperti workflow deploy bawaan) tidak ditampilkan; deploy tetap berjalan otomatis saat commit hasil **Simpan Perubahan** di-push.

### 5. Website Publik

Website portofolio target mengimpor `core/git-cms.js` dan memanggil `getJSON('data/profile.json', true)` (mode public, membaca file lokal `./` tanpa PAT dan tanpa terkena rate limit API). Halaman merender konten secara dinamis dengan aman dari XSS. Untuk halaman statis murni, cukup `fetch('./data/...')` atau import JSON langsung saat build (Next.js/Astro).

---

## Mode Penggunaan `GitCMS`

| Mode | Lokasi | PAT | Sumber Data |
| --- | --- | --- | --- |
| Admin | `Gitara Studio` | Ya (Fine-Grained) | GitHub Contents API |
| Public Reader | Website portofolio target | Tidak | File JSON lokal (`./data/...`) |

Method utama:

- `setWorkspace(...)` — berpindah konfigurasi workspace
- `verifyConnection()`, `getOwners()`, `getRepos(owner)` — verifikasi & eksplorasi akses PAT
- `getJSON(path, isPublic)`, `saveJSON(path, data, message)` — baca/tulis konten
- `uploadMedia(file, folder, fileName)` — unggah gambar/PDF/dokumen apa pun ke folder target
- `deleteFile(path)` — hapus aset
- `resolveAssetUrl(path)` — URL absolut aset untuk preview lintas-repo
- `getWorkflows()`, `triggerWorkflow(id, inputs)` — integrasi GitHub Actions

---

## Keamanan

- PAT disimpan di `localStorage` browser pengguna dan **tidak pernah dikirim ke server mana pun selain GitHub API**.
- Gunakan **Fine-Grained PAT** yang dibatasi hanya ke repositori situs terkait dengan izin `Contents` dan `Actions` (Read & Write).
- Jangan membagikan file **Export Backup JSON** karena berisi PAT.
- Panel ini adalah aplikasi statis; keamanan akses bergantung pada kerahasiaan PAT dan izin repositori.

---

## Menjalankan Secara Lokal

Prasyarat: Node.js (tanpa dependensi eksternal).

```bash
npm run dev
# atau
npm start
```

Buka `http://localhost:3000` (ubah port lewat variabel lingkungan `PORT`). Panel juga dapat langsung dijalankan dengan membuka `index.html` melalui server statis apa pun.

---

## Membuat Portofolio Baru

1. Buat repositori baru (mis. `nama.github.io` atau `porto-baru`) dan aktifkan GitHub Pages.
2. Salin `core/git-cms.js` ke repo baru, lalu buat `data/schema.json` sesuai kebutuhan (gunakan contoh di atas).
3. Buat halaman `index.html` yang membaca file JSON koleksi (mode public `getJSON(path, true)` atau `fetch('./data/...')`) dan terapkan kontrak ketahanan data:
   - Normalisasi semua JSON di satu helper sebelum dirender (string, list, angka, boolean, record).
   - Lewati item daftar yang kosong; sembunyikan elemen/section kosong; jangan indeks array tanpa fallback.
   - Sediakan fallback judul/kategori dan fallback bilingual `_en`/`_id` jika mendukung dua bahasa.
   - Jangan hardcode jumlah item atau konten yang dikelola panel.
4. Ikuti langkah detail di `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md`.
5. Buat Fine-Grained PAT untuk repo tersebut (`Contents` & `Actions` Read & Write).
6. Tambahkan repo sebagai workspace di panel admin. Jika `data/schema.json` belum ada, panel menawarkan inisialisasi otomatis.
7. Jalankan checklist uji ketahanan data di bawah sebelum dianggap selesai.

### Checklist uji ketahanan data

- [ ] Tambah item list baru lewat admin lalu simpan tanpa mengisi field utama: item kosong tidak muncul sebagai kartu kosong di publik, dan daftar admin tidak menampilkan `"Item N"` jika masih ada field teks lain yang terisi.
- [ ] Kosongkan field opsional (gambar, file, galeri, tags, deskripsi): tidak ada `undefined`/`null` tampil, gambar rusak, atau error console.
- [ ] Hapus semua item pada salah satu koleksi list: section terkait hilang atau menampilkan empty state rapi, halaman tidak crash.
- [ ] Kurangi/kosongkan item galeri, fase, atau gambar: kode tidak mengasumsikan indeks array selalu ada.
- [ ] Jika bilingual: isi hanya salah satu bahasa (`_en` atau `_id`), toggle bahasa, lalu refresh; teks tetap tampil.
- [ ] Jalankan build/lint lokal dan cek console browser tanpa error.

---

## Migrasi Website yang Sudah Ada

Berlaku untuk website statis apa pun, termasuk proyek **Next.js (static export)** seperti `hann-personal-porto` yang JSON-nya berada di `src/content/data/` dan asetnya di `public/`.

### Langkah 1 — Inventarisasi konten ke koleksi

Petakan setiap file JSON yang sudah ada menjadi koleksi di `data/schema.json`. Panel boleh menunjuk file JSON di path mana pun, jadi file tidak perlu dipindah.

Contoh untuk `hann-personal-porto`:

| Koleksi | `file` | `type` | Field yang diedit panel |
| --- | --- | --- | --- |
| `site` | `src/content/data/site.json` | `single` | `name`, `shortName`, `role`, `tagline`, `location`, `email`, `resumeUrl` (`file`, folder `public`, accept `.pdf,application/pdf`), `githubUrl` (`url`) |
| `works` | `src/content/data/works.json` | `list`, `itemLabel: "title"` | `slug`, `title`, `category`, `date`, `year`, `client`, `duration`, `summary`, `cover` (`image`, folder `public/images/works`), `gallery` (`gallery`, folder `public/images/works`), `tags` (`tags`) |
| `experience` | `src/content/data/experience.json` | `list`, `itemLabel: "role"` | `role`, `company`, `period`, `description`, plus `logo` (`image`) jika suatu saat ada gambar |
| `clients` | `src/content/data/clients.json` | `list`, `itemLabel: "name"` | `name`, `sector` |
| `services` | `src/content/data/services.json` | `list`, `itemLabel: "title"` | `title`, `description` |
| `tools` | `src/content/data/tools.json` | `list`, `itemLabel: "name"` | `name`, `category`, `proficiency` (`number`), `description` |

Yang tidak ditangani panel tetap aman di file JSON:

- `works.json`: blok `body` (prose/image/demo), `coverVideo`, `links`, `livePreview`, dan properti lain yang tidak ada di `schema.json` dipertahankan karena panel menyalin objek asli sebelum menyimpan.
- `story.json`, `approach.json`: struktur bersarang (`quote`, `gallery` objek `{src, alt, ratio}`, `imageMarquee`, `phases`) tidak cocok untuk field datar. Biarkan di luar skema, atau ratakan menjadi koleksi `list`/`gallery` bila ingin dikelola panel.
- `home.ts`, `contact.ts`: teks UI statis, biarkan di kode.

Jika ingin gambar di dalam `body` atau `gallery` objek bisa diedit dari panel, ubah frontend agar membaca field datar dari skema, misalnya `gallery: string[]` (path gambar) atau koleksi `list` terpisah untuk setiap blok. Alternatif paling kecil: cukup daftarkan cover dan field teks; gambar isi artikel tetap dikelola langsung lewat repo.

### Langkah 2 — Sesuaikan field gambar dengan folder unggahan

- Untuk proyek dengan folder `public/` (Next.js), set `folder: "public/images/works"` pada field `image`/`gallery`. Panel menyimpan path di JSON sebagai `public/images/works/<nama-file>`.
- Website publik perlu memetakan path itu ke URL publik. Contoh helper Next.js:

```ts
export function asset(path: string): string {
  if (/^(?:https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  const clean = path.replace(/^\.?\//, "").replace(/^public\//, "");
  return `${basePath}/${clean}`;
}
```

- Jika memakai `liveUrl` di workspace, preview gambar di panel otomatis memakai URL tersebut.
- Path lama seperti `/images/works/foo.jpg` tetap valid dan ditampilkan di preview. Mengganti gambar dari panel akan menulis path baru sesuai `folder`.

### Langkah 3 — Buat/ubah `data/schema.json`

Salin contoh di bagian [Kontrak `data/schema.json`](#kontrak-dataschemajson), lalu daftarkan koleksi sesuai tabel Langkah 1. File `data/schema.json` wajib ada di root repo target (bukan di `src/`).

### Langkah 4 — Pastikan website membaca JSON yang sama

- Website harus membaca file JSON yang ditunjuk `file` pada skema (mis. `src/content/data/works.json`). Untuk Next.js, import JSON yang sudah ada (`import works from "./data/works.json"`) langsung memakai file tersebut saat `npm run build`.
- Pastikan frontend menormalkan dan menangani nilai kosong/salah tipe: `image`/`file` bisa `""`, `gallery` bisa `[]`, item list bisa kosong.
- Pastikan frontend tidak hardcode jumlah item; daftar mengikuti isi array, item kosong dilewati, dan section kosong disembunyikan.
- Jika bilingual, terapkan fallback `_en`/`_id` dan uji checklist ketahanan data di bagian [Membuat Portofolio Baru](#membuat-portofolio-baru).

### Langkah 5 — Uji dan hubungkan

1. Jalankan build lokal (`npm run build` / buka via Live Server) dan bandingkan tampilan dengan versi lama.
2. Tambahkan repo ke workspace panel, pilih koleksi, ubah satu teks, klik **Simpan Perubahan**.
3. Periksa commit masuk, lalu cek website (deploy `push` otomatis). Jika perlu, ubah gambar atau unggah PDF dan verifikasi path di JSON.
4. Jika tampilan berubah, perbaiki helper path/asset di website; skema dan panel tidak perlu diubah.

Untuk website HTML/CSS/JS murni, ikuti `Panduan lengkap (Jangan dihapus)/panduan-migrasi-zero-ui-change.md` agar tampilan, CSS, dan animasi tetap utuh.

---

## Deploy Panel ke GitHub Pages

Untuk alamat utama `https://<owner>.github.io/`, nama repo harus `<owner>.github.io`. Pada repo proyek, gunakan URL yang dilaporkan oleh job deploy. Aset panel menggunakan jalur relatif. Setelah pindah domain, workspace di localStorage lama tidak berpindah otomatis. Hubungkan kembali workspace di domain baru.

Sumber aktif adalah branch `main` pada folder root. Jika memakai workflow `.github/workflows/deploy-pages.yml`, pilih GitHub Actions sebagai sumber di Settings → Pages.

---

## Dokumen Referensi

- `Panduan lengkap (Jangan dihapus)/arsitektur-admin-portoupdater.md` — spesifikasi arsitektur dan alur panel admin.
- `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md` — langkah membuat portofolio baru yang kompatibel.
- `Panduan lengkap (Jangan dihapus)/panduan-migrasi-zero-ui-change.md` — migrasi website yang sudah ada tanpa mengubah tampilan.
