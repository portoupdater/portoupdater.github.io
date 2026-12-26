  const DEFAULT_SCHEMA = {
    version: '1.0',
    collections: [
      {
        id: 'profile',
        label: 'Profil & Bio',
        file: 'data/profile.json',
        type: 'single',
        fields: [
          { key: 'name', label: 'Nama Lengkap', type: 'text' },
          { key: 'role', label: 'Jabatan / Role', type: 'text' },
          { key: 'tagline', label: 'Tagline Hero', type: 'text' },
          { key: 'about', label: 'Tentang Saya', type: 'textarea' },
          { key: 'avatar', label: 'Foto Profil', type: 'image' },
          { key: 'resume', label: 'CV / Resume (PDF)', type: 'file', accept: '.pdf,application/pdf' },
          { key: 'location', label: 'Lokasi', type: 'text' },
          { key: 'email', label: 'Email Kontak', type: 'text' },
          { key: 'github', label: 'URL GitHub', type: 'url' },
          { key: 'linkedin', label: 'URL LinkedIn', type: 'url' }
        ]
      },
      {
        id: 'projects',
        label: 'Daftar Proyek',
        file: 'data/projects.json',
        type: 'list',
        itemLabel: 'title',
        fields: [
          { key: 'title', label: 'Judul Proyek', type: 'text' },
          { key: 'category', label: 'Kategori', type: 'text' },
          { key: 'year', label: 'Tahun', type: 'text' },
          { key: 'description', label: 'Deskripsi Singkat', type: 'textarea' },
          { key: 'cover_image', label: 'Gambar Cover', type: 'image' },
          { key: 'tags', label: 'Teknologi / Tags', type: 'tags' },
          { key: 'demo_url', label: 'Link Demo / Repo', type: 'url' }
        ]
      }
    ]
  };

  const DEFAULT_PROFILE = {
    name: 'Nama Lengkap Anda',
    role: 'Web Developer & Designer',
    tagline: 'Membangun pengalaman web yang bersih, cepat, dan berkarakter.',
    about: 'Tulis deskripsi singkat tentang diri Anda di sini.',
    avatar: 'https://placehold.co/400x400/18181b/ffffff?text=Foto+Profil',
    resume: '',
    location: 'Jakarta, Indonesia',
    email: 'email@contoh.com',
    github: 'https://github.com/username',
    linkedin: 'https://linkedin.com/in/username'
  };

  const DEFAULT_PROJECTS = [
    {
      title: 'Proyek Pertama',
      category: 'Web Design',
      year: '2026',
      description: 'Deskripsi singkat proyek pertama Anda.',
      cover_image: 'https://placehold.co/800x600/18181b/ffffff?text=Project+Preview',
      tags: ['HTML', 'CSS', 'JavaScript'],
      demo_url: 'https://github.com/username'
    }
  ];


function starter(label, id, title, extra) {
  const fields = [
    {key:'title', label:'Judul', type:'text'},
    {key:'description', label:'Deskripsi', type:'textarea'},
    ...extra
  ];
  return {label, schema:{version:'1.0', collections:[
    {id:'site', label:'Informasi situs', type:'single', file:'data/site.json',
     fields:[{key:'name',label:'Nama situs',type:'text'}, {key:'summary',label:'Ringkasan',type:'textarea'},
       {key:'logo',label:'Logo',type:'image'}]},
    {id, label:title, type:'list', itemLabel:'title', file:`data/${id}.json`, fields}
  ]}, data:[{name:'',summary:'',logo:''}, []]};
}

const image = {key:'image',label:'Gambar',type:'image'};
const link = {key:'url',label:'Tautan',type:'url'};
const price = {key:'price',label:'Harga',type:'number'};
export const starters = [
  starter('Situs umum', 'pages', 'Halaman', [image, link]),
  starter('Profil perusahaan', 'services', 'Layanan', [image, link]),
  starter('Blog', 'articles', 'Artikel', [image, {key:'body',label:'Isi artikel',type:'textarea'}, {key:'tags',label:'Tag',type:'tags'}]),
  starter('Katalog produk', 'products', 'Produk', [price, {key:'photos',label:'Galeri',type:'gallery'}, link]),
  starter('Restoran', 'menu', 'Menu', [price, image, {key:'category',label:'Kategori',type:'text'}]),
  starter('Dokumentasi', 'guides', 'Panduan', [link, {key:'attachment',label:'Lampiran',type:'file'}]),
  {label:'Portofolio',schema:DEFAULT_SCHEMA,data:[DEFAULT_PROFILE,DEFAULT_PROJECTS]}
];

export const schemaPath = 'data/schema.json';
export async function initialize(cms, preset) {
  // Create only. GitHub rejects an existing path when the PUT omits its SHA.
  const pending = [];
  for (const [index, col] of preset.schema.collections.entries()) {
    const data = await cms.getJSON(col.file);
    if (data === null && !cms.shaCache.has(col.file)) pending.push([col.file,preset.data[index]]);
    else if (!data || typeof data !== 'object' || Array.isArray(data) !== (col.type === 'list'))
      throw new Error('Struktur tidak cocok. Periksa ' + col.file);
  }
  if (await cms.getJSON(schemaPath) !== null || cms.shaCache.has(schemaPath))
    throw new Error('Skema sudah ada. Muat ulang workspace.');
  for (const [path, data] of [...pending, [schemaPath,preset.schema]]) {
    await cms.saveJSON(path, data, 'feat(gitara): create ' + path, {createOnly:true});
  }
}
