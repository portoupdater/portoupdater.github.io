/**
 * GitCMS - Universal Static Site Git-Based Micro-Framework
 * One-to-Many Cross-Repo Edition
 *
 * Dipakai sebagai Admin Engine (dengan PAT) di gitaracms.github.io
 * maupun sebagai Public Reader (tanpa PAT) di website portofolio target.
 */
const writeRepoCache = new Map();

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
   * Mengambil daftar owner yang dapat diakses oleh PAT (akun pribadi + organisasi)
   */
  async getOwners() {
    const headers = this._headers(false);
    const res = await fetch(`${this.apiBase}/user`, { headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Gagal memverifikasi PAT (${res.status})`);
    }
    const user = await res.json();
    const owners = [];
    if (user && user.login) {
      owners.push({ login: user.login, type: 'User', avatar: user.avatar_url || '' });
    }
    const orgRes = await fetch(`${this.apiBase}/user/orgs?per_page=100`, { headers });
    if (orgRes.ok) {
      const orgs = await orgRes.json();
      if (Array.isArray(orgs)) {
        for (const org of orgs) {
          if (org && org.login) {
            owners.push({ login: org.login, type: 'Org', avatar: org.avatar_url || '' });
          }
        }
      }
    }
    return owners;
  }

  /**
   * Mengambil daftar repo milik owner yang benar-benar bisa dibaca & ditulis oleh PAT
   */
  async getRepos(owner) {
    const headers = this._headers(false);
    const target = String(owner || '').toLowerCase();
    const cacheKey = `${this.pat}|${target}`;
    if (writeRepoCache.has(cacheKey)) return writeRepoCache.get(cacheKey);

    const found = new Map();
    const collect = (list) => {
      if (!Array.isArray(list)) return;
      for (const r of list) {
        if (!r || !r.name) continue;
        const rOwner = r.owner && r.owner.login ? String(r.owner.login).toLowerCase() : '';
        if (rOwner && rOwner !== target) continue;
        if (!found.has(r.name)) {
          found.set(r.name, {
            name: r.name,
            default_branch: r.default_branch || 'main',
            private: Boolean(r.private)
          });
        }
      }
    };
    const fetchPages = async (url, maxPages = 5) => {
      for (let page = 1; page <= maxPages; page += 1) {
        const sep = url.includes('?') ? '&' : '?';
        const res = await fetch(`${url}${sep}per_page=100&page=${page}`, { headers });
        if (!res.ok) break;
        const data = await res.json().catch(() => null);
        if (!Array.isArray(data) || !data.length) break;
        collect(data);
        if (data.length < 100) break;
      }
    };
    await fetchPages(`${this.apiBase}/user/repos?sort=updated&affiliation=owner,collaborator,organization_member`);
    if (!found.size) {
      await fetchPages(`${this.apiBase}/orgs/${encodeURIComponent(owner)}/repos?sort=updated`);
    }
    if (!found.size) {
      await fetchPages(`${this.apiBase}/users/${encodeURIComponent(owner)}/repos?sort=updated`);
    }

    // Deteksi tipe token: classic punya header X-OAuth-Scopes, fine-grained tidak.
    let classicScopes = null;
    try {
      const meRes = await fetch(`${this.apiBase}/user`, { headers });
      if (meRes.ok) {
        const scopeHeader = meRes.headers.get('x-oauth-scopes');
        if (scopeHeader !== null) {
          classicScopes = scopeHeader.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
        }
      }
    } catch { /* diabaikan */ }

    // Cek nyata izin tulis per repo.
    const checkRepo = async (r) => {
      const fullName = `${owner}/${r.name}`;
      if (classicScopes) {
        const scopeAllows = classicScopes.includes('repo') ||
          (classicScopes.includes('public_repo') && !r.private);
        if (!scopeAllows) return false;
        const res = await fetch(`${this.apiBase}/repos/${fullName}`, { headers });
        if (!res.ok) return false;
        const data = await res.json().catch(() => null);
        return Boolean(data && data.permissions && data.permissions.push);
      }
      // Fine-grained: buat blob kecil (tanpa commit/ref) yang butuh izin Contents: write.
      const probe = await fetch(`${this.apiBase}/repos/${fullName}/git/blobs`, {
        method: 'POST',
        headers: this._headers(true),
        body: JSON.stringify({ content: 'gitcms-write-check', encoding: 'utf-8' })
      });
      return probe.ok;
    };

    const candidates = [...found.values()].map((r, idx) => ({ r, idx }));
    const verified = [];
    let cursor = 0;
    const worker = async () => {
      while (cursor < candidates.length) {
        const item = candidates[cursor];
        cursor += 1;
        try {
          if (await checkRepo(item.r)) verified.push(item);
        } catch { /* lewati repo yang gagal dicek */ }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    verified.sort((a, b) => a.idx - b.idx);
    const repos = verified.map((item) => item.r);

    if (writeRepoCache.size >= 50) writeRepoCache.clear();
    writeRepoCache.set(cacheKey, repos);
    return repos;
  }

  /**
   * Mengambil & mem-parsing file JSON.
   * Gunakan isPublic = true pada website portofolio agar tidak butuh PAT & melewati limit API.
   */
  async getJSON(path, isPublic = false) {
    const raw = await this.getText(path, isPublic);
    return raw === null ? null : JSON.parse(raw);
  }

  async getText(path, isPublic = false) {
    if (isPublic) {
      const cacheBuster = `?t=${Date.now()}`;
      const res = await fetch(`./${path}${cacheBuster}`);
      if (!res.ok) return null;
      return await res.text();
    }

    const url = `${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}?ref=${this.branch}&t=${Date.now()}`;
    const res = await fetch(url, { headers: this._headers(false) });

    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Gagal membaca ${path} (${res.status})`);

    const data = await res.json();
    this.shaCache.set(path, data.sha);
    if (data.encoding !== 'base64' || typeof data.content !== 'string') throw new Error('File tidak tersedia atau terlalu besar.');
    return this._decodeBase64(data.content);
  }

  /**
   * Menyimpan objek JS sebagai file JSON ke repositori target (Create / Update otomatis)
   */
  async saveJSON(path, jsonData, commitMessage = `chore(cms): update ${path}`, {createOnly = false} = {}) {
    return this.saveText(path, JSON.stringify(jsonData, null, 2), commitMessage, {createOnly});
  }

  async saveText(path, text, commitMessage = `chore(cms): update ${path}`, {createOnly = false} = {}) {
    const content = this._encodeBase64(text);
    const body = {
      message: commitMessage,
      content,
      branch: this.branch
    };

    if (!createOnly && this.shaCache.has(path)) {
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
  async uploadMedia(file, folder = 'assets/uploads', fileName = '') {
    const rawName = String(fileName || '').replace(/[^a-zA-Z0-9.-]/g, '_') || `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const safeName = rawName;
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
    const list = Array.isArray(data.workflows) ? data.workflows : [];
    const ref = this.branch || 'main';
    const checks = await Promise.all(list.map(async (wf) => {
      const path = String(wf.path || '');
      // Workflow bawaan GitHub (mis. pages-build-deployment) tidak bisa di-dispatch
      if (!path || path.startsWith('dynamic/')) return null;
      try {
        const fileRes = await fetch(
          `${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`,
          { headers: this._headers(false) }
        );
        if (!fileRes.ok) return null;
        const file = await fileRes.json();
        if (!file || typeof file.content !== 'string') return null;
        const text = this._decodeBase64(file.content).replace(/^\s*#.*$/gm, '');
        return /\bworkflow_dispatch\b/.test(text) ? wf : null;
      } catch {
        return null;
      }
    }));
    return checks.filter(Boolean);
  }

  /**
   * Memicu workflow_dispatch secara manual
   */
  async triggerWorkflow(workflowId, inputs = {}) {
    const ref = this.branch || 'main';
    const payload = { ref };
    const hasInputs = inputs && typeof inputs === 'object' && Object.keys(inputs).length > 0;
    if (hasInputs) payload.inputs = inputs;
    const res = await fetch(
      `${this.apiBase}/repos/${this.owner}/${this.repo}/actions/workflows/${workflowId}/dispatches`,
      {
        method: 'POST',
        headers: this._headers(true),
        body: JSON.stringify(payload)
      }
    );
    if (!res.ok) {
      let detail = '';
      try {
        const data = await res.json();
        if (data && data.message) detail = data.message;
        if (data && Array.isArray(data.errors) && data.errors.length) {
          const extra = data.errors
            .map((e) => (typeof e === 'string' ? e : (e && (e.message || e.code)) || ''))
            .filter(Boolean);
          if (extra.length) detail += `${detail ? ': ' : ''}${extra.join(', ')}`;
        }
      } catch { /* body kosong / bukan JSON */ }
      throw new Error(`Gagal memicu workflow (${res.status}, ref ${ref})${detail ? `: ${detail}` : ''}`);
    }
    return true;
  }
}

export { GitCMS as Gitara };
