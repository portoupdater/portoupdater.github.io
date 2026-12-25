# portoupdater

**Framework & Control Panel statis untuk membangun website portofolio di GitHub Pages secara terstruktur.**

`portoupdater.github.io` adalah panel admin berbasis web (tanpa backend) yang berfungsi sebagai *One-to-Many CMS*: satu panel admin dapat mengelola banyak repositori website portofolio statis melalui GitHub REST API. Konten website tidak disimpan di database, melainkan sebagai file JSON di repositori GitHub target, sehingga setiap perubahan langsung menjadi commit dan dapat di-deploy oleh GitHub Pages.

---

## Tujuan

- **Menyediakan fondasi terstruktur** untuk membangun website portofolio di GitHub Pages: struktur folder baku, kontrak data (`data/schema.json`), dan mesin baca/tulis data (`core/git-cms.js`).
- **Memisahkan konten dari tampilan**: desain/UI website bebas dibuat sesuai keinginan, sementara konten dikelola lewat file JSON yang tervalidasi skema.
- **Satu panel untuk banyak website**: satu admin dapat mengelola beberapa repositori portofolio (mis. `nama.github.io`, `porto-desain.github.io`) hanya dengan berpindah *workspace*.
- **Tanpa server dan tanpa database**: seluruh operasi admin berjalan di browser menggunakan GitHub REST API dan Fine-Grained Personal Access Token (PAT).
- **Tetap ringan dan portabel**: target website cukup HTML/CSS/JS statis yang membaca file JSON lokal, sehingga langsung cocok dengan GitHub Pages.

---

## Arsitektur (One-to-Many)

```text
                    +--------------------------------------+
                    |        ADMIN CONTROL PANEL           |
                    |        portoupdater.github.io        |
                    |                                      |
                    |  - Workspace Manager (One-to-Many)   |
                    |  - Schema-Driven Dynamic Form UI     |
                    |  - Media Upload & Workflow Trigger   |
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
3. **Isolasi keamanan** — Setiap workspace memakai Fine-Grained PAT sendiri dengan izin minimal (`Contents` dan `Actions` Read & Write) yang dibatasi ke repositori target.
4. **Cross-Repo Preview** — Karena admin dan website berada di domain berbeda, setiap workspace menyimpan `liveUrl` untuk menampilkan gambar relatif dengan benar (fallback ke GitHub Raw jika belum ter-deploy).
5. **Git sebagai sumber kebenaran** — Simpan konten = commit ke repo target. Riwayat perubahan, rollback, dan deploy sepenuhnya mengikuti alur Git/GitHub.

---

## Komponen di Repositori Ini

| Path | Peran |
| --- | --- |
| `index.html` | Aplikasi Admin Control Panel (single-page, Tailwind via CDN). Berisi workspace manager, form dinamis berbasis skema, editor koleksi `single`/`list`, upload media, trigger workflow, activity log, export/import backup. |
| `core/git-cms.js` | Mesin inti `GitCMS` (ES module tanpa dependensi). Dipakai admin (dengan PAT) dan dapat disalin ke repo portofolio sebagai *public reader* (tanpa PAT). |
| `server.mjs` | Dev server statis sederhana (`node server.mjs`) untuk menjalankan panel secara lokal. |
| `.github/workflows/deploy-pages.yml` | Workflow GitHub Actions untuk men-deploy panel ini ke GitHub Pages. |
| `Panduan lengkap (Jangan dihapus)/` | Dokumen spesifikasi arsitektur, panduan membuat portofolio baru, dan panduan migrasi tanpa mengubah tampilan. |

---

## Struktur Wajib Repositori Portofolio Target

Agar dapat dikelola oleh panel ini, setiap repositori portofolio mengikuti struktur baku berikut:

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
    └── uploads/             # Tujuan unggahan gambar dari panel admin
```

### Kontrak `data/schema.json`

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
        { "key": "cover_image", "label": "Gambar Cover", "type": "image" },
        { "key": "tags", "label": "Teknologi / Tags", "type": "tags" },
        { "key": "demo_url", "label": "Link Demo", "type": "url" }
      ]
    }
  ]
}
```

- `type: "single"` — satu objek JSON (mis. profil, kontak, pengaturan situs).
- `type: "list"` — array objek (mis. proyek, layanan, pengalaman, skills) dengan dukungan tambah, edit, hapus, dan ubah urutan.
- Tipe field yang didukung: `text`, `textarea`, `image`, `tags`, `url`, `number`.

---

## Alur Kerja

### 1. Manajemen Workspace

Pengguna menambahkan workspace (label, owner, repo, branch, `liveUrl`, PAT). Daftar workspace disimpan di `localStorage` browser (`gitcms_workspaces`) dan dapat dipindahkan antar perangkat lewat **Export / Import Backup JSON**. Saat workspace dipilih, panel memverifikasi koneksi (`verifyConnection`) dan mengambil owner/repo yang dapat diakses oleh PAT.

### 2. Schema Discovery & Auto-Bootstrap

- Admin membaca `data/schema.json` dari repo target.
- Jika belum ada (repo baru), panel menampilkan layar **Inisialisasi Repo Baru** yang membuat `data/schema.json`, `data/profile.json`, dan `data/projects.json` standar dalam satu klik.
- Jika ada, navigasi koleksi dan form edit dibangun otomatis dari skema.

### 3. Operasi Konten (CRUD) & Media

- **Baca**: `getJSON(path)` mengambil file lewat GitHub Contents API dan menyimpan `sha` di memori (`shaCache`) untuk mencegah konflik update.
- **Tulis**: `saveJSON(path, data)` meng-encode Base64 (aman UTF-8) lalu melakukan commit via `PUT /contents/{path}`.
- **Media**: `uploadMedia(file)` mengunggah gambar ke `assets/uploads/{timestamp}-{nama}` dan menyimpan path relatifnya ke JSON.
- **Hapus file**: `deleteFile(path)` menghapus file dari repo target.

### 4. Workflow Dispatch (Opsional)

Panel dapat menampilkan daftar GitHub Actions workflow di repo target (`getWorkflows`) dan memicunya secara manual (`triggerWorkflow`) untuk rebuild/deploy, misalnya setelah konten berubah.

### 5. Website Publik

Website portofolio target mengimpor `core/git-cms.js` dan memanggil `getJSON('data/profile.json', true)` (mode public, membaca file lokal `./` tanpa PAT dan tanpa terkena rate limit API). Halaman merender konten secara dinamis dengan aman dari XSS.

---

## Mode Penggunaan `GitCMS`

| Mode | Lokasi | PAT | Sumber Data |
| --- | --- | --- | --- |
| Admin | `portoupdater.github.io` | Ya (Fine-Grained) | GitHub Contents API |
| Public Reader | Website portofolio target | Tidak | File JSON lokal (`./data/...`) |

Method utama:

- `setWorkspace(...)` — berpindah konfigurasi workspace
- `verifyConnection()`, `getOwners()`, `getRepos(owner)` — verifikasi & eksplorasi akses PAT
- `getJSON(path, isPublic)`, `saveJSON(path, data, message)` — baca/tulis konten
- `uploadMedia(file)`, `deleteFile(path)` — kelola aset
- `resolveAssetUrl(path)` — URL absolut gambar untuk preview lintas-repo
- `getWorkflows()`, `triggerWorkflow(id, inputs)` — integrasi GitHub Actions

---

## Keamanan

- PAT disimpan di `localStorage` browser pengguna dan **tidak pernah dikirim ke server mana pun selain GitHub API**.
- Gunakan **Fine-Grained PAT** yang dibatasi hanya ke repositori portofolio terkait dengan izin `Contents` dan `Actions` (Read & Write).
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
2. Ikuti panduan di `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md` untuk membuat `index.html`, `core/git-cms.js`, `data/schema.json`, dan data awal.
3. Untuk website yang sudah ada, gunakan `panduan-migrasi-zero-ui-change.md` agar tampilan tidak berubah saat konten dipindahkan ke JSON.
4. Buat Fine-Grained PAT untuk repo tersebut (`Contents` & `Actions` Read & Write).
5. Tambahkan repo sebagai workspace di panel admin, lalu kelola kontennya dari `portoupdater.github.io`.

---

## Deploy Panel ke GitHub Pages

Push ke branch `main` (atau jalankan workflow secara manual) akan memicu `.github/workflows/deploy-pages.yml` yang meng-upload isi repositori dan men-deploy-nya ke GitHub Pages. Pastikan Pages pada repositori ini diatur menggunakan **GitHub Actions** sebagai sumber deploy.

---

## Dokumen Referensi

- `Panduan lengkap (Jangan dihapus)/arsitektur-admin-portoupdater.md` — spesifikasi arsitektur dan alur panel admin.
- `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md` — langkah membuat portofolio baru yang kompatibel.
- `Panduan lengkap (Jangan dihapus)/panduan-migrasi-zero-ui-change.md` — migrasi website yang sudah ada tanpa mengubah tampilan.
