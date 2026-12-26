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
          { key: 'about', label: 'Tentang Saya', type: 'richtext' },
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
          { key: 'description', label: 'Deskripsi Singkat', type: 'richtext' },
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


const fields = {
  title:['Judul'], description:['Deskripsi','richtext'], image:['Gambar','image'],
  link:['Tautan','url'], price:['Harga','number'], photos:['Galeri','gallery'],
  category:['Kategori'], author:['Penulis'], tags:['Tag','tags'], body:['Isi','richtext'],
  attachment:['Lampiran','file'], name:['Nama'], email:['Email'], phone:['Telepon'],
  role:['Peran'], period:['Periode'], address:['Alamat','textarea'], date:['Tanggal'],
  question:['Pertanyaan'], answer:['Jawaban','richtext'], button:['Teks tombol']
};

function section(id,label,keys='title description image',type='list') {
  const columns = keys.split(' ').map(key=>{
    const [label,type='text'] = fields[key];
    return {key,label,type};
  });
  return {id,label,type,file:`data/${id}.json`,itemLabel:columns[0].key,fields:columns};
}
const single = (id,label,keys) => section(id,label,keys,'single');
function preset(id,label,...collections) {
  return {id,label,schema:{version:'1.0',collections},data:collections.map(c=>c.type==='list'?[]:{})};
}
const category = section('categories','Kategori','title description');
const pricing = section('pricing','Harga','title price description link');
const profile = single('site','Profil','name description image link');
const contacts = single('contact','Kontak','email phone address link');
const portfolio = preset('portfolio','Portfolio',
  {...DEFAULT_SCHEMA.collections[0],label:'Profil, Hero & Kontak'}, DEFAULT_SCHEMA.collections[1],
  section('skills','Keahlian / Skills','name category image'),
  section('experience','Pengalaman Kerja','name role period description'),
  section('organization','Organisasi','name role period description'),
  section('education','Pendidikan','name period description'));
portfolio.data[0]=DEFAULT_PROFILE;
portfolio.data[1]=DEFAULT_PROJECTS;

export function customPreset(names) {
  if (!Array.isArray(names) || !names.length) throw Error('Masukkan minimal satu nama koleksi.');
  const ids=new Set();
  return preset('custom','Custom',...names.map(value=>{
    const label=value.trim();
    const id=label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    if (!id || id.length>64 || id==='schema' || ids.has(id))
      throw Error('Gunakan nama koleksi unik, maksimal 64 karakter. Nama schema dicadangkan.');
    ids.add(id);
    return section(id,label);
  }));
}

export const starters = [
  portfolio,
  preset('landing','Landing Page',single('hero','Hero','title description image button link'),
    section('features','Fitur'),pricing,section('testimonials','Testimoni','name description image'),
    section('faq','FAQ','question answer'),single('cta','Ajakan bertindak','title button link')),
  preset('company','Company Profile',profile,section('services','Layanan'),
    section('team','Tim','name role image'),section('clients','Klien','name image link'),contacts),
  preset('blog','Blog',section('articles','Artikel','title date author category tags image body'),
    category,section('tags','Tag','name'),section('authors','Penulis','name image description')),
  preset('catalog','Product Catalog',section('products','Produk','title category price description photos link'),
    category,pricing,section('promos','Promo','title description image link')),
  preset('restaurant','Restaurant',section('menu','Menu','title category price description image'),
    category,section('promos','Promo'),section('locations','Lokasi','name address phone link')),
  preset('docs','Documentation',section('guides','Panduan','title body attachment'),
    section('tutorials','Tutorial','title body link'),section('api','Referensi API','title body link'),
    section('changelog','Riwayat perubahan','title date body')),
  preset('education','Education',profile,section('teachers','Pengajar','name role image'),
    section('programs','Program'),section('awards','Prestasi'),section('announcements','Pengumuman','title date body attachment')),
  customPreset(['Halaman'])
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
