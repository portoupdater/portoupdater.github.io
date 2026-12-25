# Arsitektur & Universal Framework `GitCMS` (One-to-Many Cross-Repo Edition)

Dokumen ini adalah spesifikasi standar untuk **Admin Page (`portoupdater.github.io`)** yang bertindak sebagai *Control Panel* terpusat (**One-to-Many**) untuk mengelola banyak repositori website portofolio statis (seperti `hhhaaaannnnn.github.io` dan proyek-proyek baru di masa mendatang) melalui GitHub REST API dan Personal Access Token (PAT).

---

## 1. Topologi Arsitektur (One-to-Many)

```text
+-------------------------------------------------------------------+
|               ADMIN CONTROL PANEL (One)                           |
|               [ portoupdater.github.io ]                          |
|  - Multi-Site Workspace Switcher (Simpan profil repo di browser)  |
|  - Dynamic Form Generator (Membaca schema.json tiap target repo)  |
|  - Media Uploader & GitHub Actions Workflow Trigger               |
+---------------------------------+---------------------------------+
                                  |
         GitHub REST API (HTTPS + Fine-Grained PAT)
                                  |
        +-------------------------+-------------------------+
        v                                                   v
+-------------------------------+   +-------------------------------+
|  TARGET REPO 1 (Many)         |   |  TARGET REPO 2 (Many)         |
|  [ hhhaaaannnnn.github.io ]   |   |  [ porto-baru.github.io ]     |
|  ├── core/git-cms.js          |   |  ├── core/git-cms.js          |
|  ├── data/schema.json         |   |  ├── data/schema.json         |
|  ├── data/profile.json        |   |  ├── data/profile.json        |
|  ├── data/projects.json       |   |  └── data/gallery.json        |
|  └── assets/uploads/          |   |  └── assets/uploads/          |
+-------------------------------+   +-------------------------------+
```

### Prinsip Desain Utama:
1. **Zero-Coupling:** `portoupdater.github.io` tidak menyimpan kode tampilan atau struktur data hardcode milik portofolio mana pun. Semua form dirender secara dinamis dari `data/schema.json` milik repositori target yang sedang aktif.
2. **Isolasi Keamanan:** Setiap repositori portofolio menggunakan **Fine-Grained PAT** masing-masing yang hanya memiliki akses *Read & Write* ke repositori tersebut (`Contents` & `Actions`).
3. **Cross-Domain Preview:** Karena admin berada di domain berbeda dari website target, setiap profil *workspace* menyimpan `liveUrl` (contoh: `https://hhhaaaannnnn.github.io`) untuk merender preview gambar secara akurat.

---

## 2. Alur Kerja End-to-End (`portoupdater.github.io`)

### Fase A: Multi-Site Workspace Management
1. Pengguna membuka `portoupdater.github.io`.
2. Sistem memuat daftar profil *workspace* dari `localStorage` (`gitcms_workspaces`).
3. Pengguna dapat **Menambah Workspace Baru**, **Memilih Workspace Aktif** lewat dropdown di header, atau **Menghapus Workspace**:
   ```json
   {
     "id": "ws-1735100001",
     "label": "Porto Utama (Farhan)",
     "owner": "hhhaaaannnnn",
     "repo": "hhhaaaannnnn.github.io",
     "branch": "main",
     "liveUrl": "https://hhhaaaannnnn.github.io",
     "pat": "github_pat_xxxxxxxxxxxx"
   }
   ```
4. Saat workspace dipilih, instansiasi ulang `cms = new GitCMS(activeWorkspace)` dan panggil `cms.verifyConnection()`.

### Fase B: Schema Discovery & Auto-Bootstrap
1. Panggil `const schema = await cms.getJSON('data/schema.json')`.
2. **Jika `schema === null` (Repo Baru / Belum Dimigrasi):**
   - Tampilkan layar **"Inisialisasi Struktur Data CMS"**.
   - Tombol inisialisasi akan membuatkan kerangka dasar `data/schema.json`, `data/profile.json`, dan `data/projects.json` ke repo target dalam satu klik.
3. **Jika `schema` ditemukan:**
   - Render navigasi tab/sidebar secara dinamis berdasarkan array `schema.collections`.

### Fase C: Operasi CRUD & Media Lintas-Repo
* **Read (`single` / `list`):** Mengambil file JSON sesuai `collection.file` dan menyimpan `sha` file tersebut di memori (`shaCache`) untuk mencegah konflik versi saat update.
* **Upload Media (`type: "image"`):**
  - Saat gambar dipilih di form admin, unggah ke `assets/uploads/{timestamp}-{nama-file}` menggunakan `cms.uploadMedia(file)`.
  - Simpan path relatifnya (`assets/uploads/...`) ke dalam JSON.
  - Untuk menampilkan preview gambar di halaman admin, gabungkan `${activeWorkspace.liveUrl}/${imagePath}` (atau fallback ke GitHub Raw URL jika web belum ter-deploy).
* **Write & Commit:** Mengubah objek JSON di memori, melakukan *encode* Base64 (aman UTF-8), dan mengirim `PUT /repos/{owner}/{repo}/contents/{path}` dengan menyertakan `sha` terakhir.

### Fase D: Workflow Dispatch (Optional Rebuild)
- Memanggil `GET /repos/{owner}/{repo}/actions/workflows` untuk menampilkan daftar workflow di repo target.
- Memanggil `POST /repos/{owner}/{repo}/actions/workflows/{id}/dispatches` jika pengguna ingin memicu proses *build* / *deploy* secara manual.

---

## 3. Universal Core Engine (`core/git-cms.js`)

Modul JavaScript ES6 murni tanpa dependensi eksternal. Dapat dipakai di **`portoupdater.github.io`** (mode Admin dengan PAT) maupun di **website portofolio target** (mode Public Read tanpa PAT).

```javascript
export class GitCMS {
  constructor({ owner, repo, branch = 'main', pat = '', liveUrl = '' } = {}) {
    this.owner = owner;
    this.repo = repo;
    this.branch = branch;
    this.pat = pat;
    this.liveUrl = liveUrl.replace(/\/$/, '');
    this.apiBase = 'https://api.github.com';
    this.shaCache = new Map();
  }

  /**
   * Memperbarui konfigurasi saat berpindah workspace (One-to-Many)
   */
  setWorkspace({ owner, repo, branch = 'main', pat = '', liveUrl = '' }) {
    this.owner = owner;
    this.repo = repo;
    this.branch = branch;
    this.pat = pat;
    this.liveUrl = liveUrl.replace(/\/$/, '');
    this.shaCache.clear();
  }

  _headers(isJson = true) {
    const headers = {
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (this.pat) headers['Authorization'] = `Bearer ${this.pat}`;
    if (isJson) headers['Content-Type'] = 'application/json';
    return headers;
  }

  _encodeBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  }

  _decodeBase64(base64) {
    const binary = atob(base64.replace(/\s/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /**
   * Menyelesaikan URL gambar relatif menjadi URL absolut yang valid untuk preview cross-repo
   */
  resolveAssetUrl(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    const cleanPath = path.replace(/^\.?\//, '');
    if (this.liveUrl) {
      return `${this.liveUrl}/${cleanPath}`;
    }
    return `https://raw.githubusercontent.com/${this.owner}/${this.repo}/${this.branch}/${cleanPath}`;
  }

  /**
   * Memverifikasi validitas PAT dan akses ke repositori target
   */
  async verifyConnection() {
    const res = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}`, {
      headers: this._headers(false)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Gagal terhubung ke ${this.owner}/${this.repo} (${res.status})`);
    }
    return await res.json();
  }

  /**
   * Mengambil & mem-parsing file JSON.
   * Gunakan isPublic = true pada website portofolio agar tidak butuh PAT & melewati limit API.
   */
  async getJSON(path, isPublic = false) {
    if (isPublic) {
      const cacheBuster = `?t=${Date.now()}`;
      const res = await fetch(`./${path}${cacheBuster}`);
      if (!res.ok) return null;
      return await res.json();
    }

    const url = `${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}?ref=${this.branch}&t=${Date.now()}`;
    const res = await fetch(url, { headers: this._headers(false) });

    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Gagal membaca ${path} (${res.status})`);

    const data = await res.json();
    this.shaCache.set(path, data.sha);
    return JSON.parse(this._decodeBase64(data.content));
  }

  /**
   * Menyimpan objek JS sebagai file JSON ke repositori target (Create / Update otomatis)
   */
  async saveJSON(path, jsonData, commitMessage = `chore(cms): update ${path}`) {
    const content = this._encodeBase64(JSON.stringify(jsonData, null, 2));
    const body = {
      message: commitMessage,
      content,
      branch: this.branch
    };

    if (this.shaCache.has(path)) {
      body.sha = this.shaCache.get(path);
    }

    const res = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}`, {
      method: 'PUT',
      headers: this._headers(true),
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Gagal menyimpan ${path}`);
    }

    const result = await res.json();
    if (result.content && result.content.sha) {
      this.shaCache.set(path, result.content.sha);
    }
    return result;
  }

  /**
   * Mengunggah file gambar/aset ke repo target dan mengembalikan path relatifnya
   */
  async uploadMedia(file, folder = 'assets/uploads') {
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const targetPath = `${folder}/${safeName}`;

    const base64Content = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const res = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${targetPath}`, {
      method: 'PUT',
      headers: this._headers(true),
      body: JSON.stringify({
        message: `chore(media): upload ${safeName}`,
        content: base64Content,
        branch: this.branch
      })
    });

    if (!res.ok) throw new Error(`Gagal mengunggah media (${res.status})`);
    return targetPath;
  }

  /**
   * Menghapus file dari repositori target
   */
  async deleteFile(path, commitMessage = `chore(cms): delete ${path}`) {
    let sha = this.shaCache.get(path);
    if (!sha) {
      const check = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}?ref=${this.branch}`, {
        headers: this._headers(false)
      });
      if (!check.ok) return false;
      const data = await check.json();
      sha = data.sha;
    }

    const res = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}`, {
      method: 'DELETE',
      headers: this._headers(true),
      body: JSON.stringify({
        message: commitMessage,
        sha,
        branch: this.branch
      })
    });

    if (res.ok) this.shaCache.delete(path);
    return res.ok;
  }

  /**
   * Mengambil daftar GitHub Actions Workflow di repositori target
   */
  async getWorkflows() {
    const res = await fetch(`${this.apiBase}/repos/${this.owner}/${this.repo}/actions/workflows`, {
      headers: this._headers(false)
    });
    if (!res.ok) throw new Error('Gagal memuat daftar workflow');
    const data = await res.json();
    return data.workflows || [];
  }

  /**
   * Memicu workflow_dispatch secara manual
   */
  async triggerWorkflow(workflowId, inputs = {}) {
    const res = await fetch(
      `${this.apiBase}/repos/${this.owner}/${this.repo}/actions/workflows/${workflowId}/dispatches`,
      {
        method: 'POST',
        headers: this._headers(true),
        body: JSON.stringify({ ref: this.branch, inputs })
      }
    );
    if (!res.ok) throw new Error(`Gagal memicu workflow (${res.status})`);
    return true;
  }
}
```

---

## 4. Prompt Generator untuk AI Agent (`portoupdater.github.io`)

Salin dan tempelkan prompt ini ke AI Agent di dalam *workspace* proyek **`portoupdater.github.io`** untuk membangun aplikasi Admin Page-nya:

```text
Baca dokumen referensi `@arsitektur-admin-portoupdater.md`. Saya ingin membangun aplikasi Admin Control Panel statis (`index.html` dan `core/git-cms.js`) di workspace `portoupdater.github.io` dengan arsitektur One-to-Many (1 admin untuk mengelola banyak repositori portofolio berbeda).

Spesifikasi & Fitur Lengkap:

1. Core Engine (`core/git-cms.js`):
   - Salin dan gunakan class `GitCMS` persis seperti pada dokumen referensi (termasuk method `setWorkspace()` dan `resolveAssetUrl()`).

2. Multi-Site Workspace Manager (One-to-Many):
   - Simpan daftar workspace repositori di `localStorage` dengan key `gitcms_workspaces`.
   - Sediakan modal / panel **"Tambah / Kelola Website"** dengan input:
     - Nama Label Website (contoh: `Porto Utama - Farhan`)
     - Target GitHub Owner (contoh: `hhhaaaannnnn`)
     - Target Nama Repo (contoh: `hhhaaaannnnn.github.io`)
     - Branch (default: `main`)
     - Live Website URL (contoh: `https://hhhaaaannnnn.github.io` — digunakan untuk preview gambar)
     - Fine-Grained PAT (tipe password + tombol show/hide)
   - Di bagian Top Header, tampilkan **Dropdown Workspace Switcher** agar saya bisa berpindah antar-website portofolio dalam 1 klik, serta tombol **"Export / Import Backup JSON"** untuk memindahkan konfigurasi workspace antar browser/perangkat.

3. Schema-Driven Dynamic UI:
   - Setiap kali workspace dipilih/berubah, jalankan `cms.verifyConnection()` lalu `cms.getJSON('data/schema.json')`.
   - Jika `schema.json` tidak ditemukan (404), tampilkan layar **"Inisialisasi Repo Baru"** yang dapat membuatkan `data/schema.json`, `data/profile.json`, dan `data/projects.json` standar ke repo target.
   - Jika `schema.json` ditemukan, bangun menu navigasi koleksi secara dinamis (`single` maupun `list` dengan fitur Tambah, Edit, Hapus, dan Ubah Urutan / Reorder item).
   - Untuk field bertipe `image`: gunakan `cms.resolveAssetUrl(value)` untuk menampilkan thumbnail preview gambar dari repo target, dan sediakan input file yang otomatis memanggil `cms.uploadMedia(file)` saat gambar baru dipilih.
   - Untuk field bertipe `tags`: konversi input teks dipisahkan koma menjadi array string.

4. Panel GitHub Actions Workflow Trigger:
   - Tab khusus untuk melihat daftar workflow dari repo target aktif (`cms.getWorkflows()`), mengisi JSON `inputs` opsional, dan menekan tombol **"Trigger Build / Deploy"** (`cms.triggerWorkflow()`).

5. UX & Real-Time Activity Log:
   - Desain modern, bersih, responsif, menggunakan Tailwind CSS via CDN.
   - Indikator loading pada setiap tombol aksi dan panel Activity Log di bagian bawah untuk memantau status fetch, commit, upload media, atau pesan error API.
```
