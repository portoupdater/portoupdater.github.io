/**
 * GitCMS - Universal Static Site Git-Based Micro-Framework
 * One-to-Many Cross-Repo Edition
 *
 * Dipakai sebagai Admin Engine (dengan PAT) di portoupdater.github.io
 * maupun sebagai Public Reader (tanpa PAT) di website portofolio target.
 */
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
