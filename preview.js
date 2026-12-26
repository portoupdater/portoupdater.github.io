// Include on the public site. No access token or storage required.
export function enableGitaraPreview(studio='https://gitaracms.github.io') {
  if(window.parent===window)return;
  const origin=new URL(studio).origin;
  const send=data=>window.parent.postMessage({gitara:1,...data},origin);
  const bound=new Map();
  addEventListener('message',e=>{
    if(e.source!==window.parent || e.origin!==origin || e.data?.gitara!==1)return;
    const {name,text,action}=e.data;
    if(action==='hello'){
      send({action:'ready',names:Array.from(document.querySelectorAll('[data-gitara]'),n=>n.dataset.gitara)});
      return;
    }
    if(action!=='set'||typeof text!=='string')return;
    for(const node of document.querySelectorAll('[data-gitara]')){
      if(node.dataset.gitara!==name || !/^(H[1-6]|P|SPAN|DIV|LI|STRONG|SMALL|BLOCKQUOTE)$/.test(node.tagName))continue;
      if(!bound.has(node)){
        if(node.children.length)continue;
        node.contentEditable='plaintext-only';
        node.style.outline='1px dashed #6366f1';
        bound.set(node,name);
        node.addEventListener('input',()=>send({action:'edit',name,text:node.innerText}));
      }
      if(document.activeElement!==node)node.textContent=text;
    }
  });
}

export function attachPreview(form,collection,liveUrl) {
  if(!collection.preview || !liveUrl)return;
  const url=new URL(liveUrl);
  if(url.protocol!=='https:'||url.origin===location.origin)return;
  const fields=new Map();
  for(const control of form.querySelectorAll('[data-field]')){
    const key=control.dataset.field;
    if(collection.fields.some(f=>f.key===key&&['text','textarea'].includes(f.type)))
      fields.set(collection.key+'.'+key,control);
  }
  if(!fields.size)return;
  const host=document.createElement('section');
  const toggle=document.createElement('button');
  toggle.className='btn btn-secondary mb-3';toggle.type='button';
  toggle.textContent='Edit di situs · '+url.origin;
  host.append(toggle);form.prepend(host);
  toggle.onclick=()=>{
    if(!confirm('Kirim teks yang ditandai untuk pratinjau ke '+url.origin+'?'))return;
    toggle.remove();
    const note=document.createElement('p');
    note.textContent='Jika situs tidak mendukung preview, gunakan formulir di bawah.';
    const frame=document.createElement('iframe');
    frame.title='Pratinjau situs';
    frame.sandbox='allow-scripts allow-same-origin';
    frame.style.cssText='width:100%;height:420px;border:1px solid #ddd;margin:10px 0';
    const send=data=>frame.contentWindow?.postMessage({gitara:1,...data},url.origin);
    const active=new Set();
    frame.onload=()=>{active.clear();send({action:'hello'})};
    const listener=e=>{
      if(!frame.isConnected||e.origin!==url.origin||e.source!==frame.contentWindow||e.data?.gitara!==1)return;
      const {action,name,text,names}=e.data;
      if(action==='ready'&&Array.isArray(names)){
        for(const [key,control] of fields)if(names.includes(key)){
          active.add(key);send({action:'set',name:key,text:control.value});
        }
        if(active.size)note.textContent='Edit teks bergaris putus-putus, lalu simpan dari Studio.';
      }else if(action==='edit'&&active.has(name)&&typeof text==='string'){
        const input=fields.get(name);input.value=text;
        input.dispatchEvent(new Event('input',{bubbles:true}));
      }
    };
    window.addEventListener('message',listener);
    const observer=new MutationObserver(()=>{
      if(!form.isConnected){window.removeEventListener('message',listener);observer.disconnect()}
    });
    observer.observe(document.body,{childList:true,subtree:true});
    for(const [name,control] of fields)control.addEventListener('input',()=>{
      if(active.has(name))send({action:'set',name,text:control.value});
    });
    frame.src=url.href;host.append(note,frame);
  };
}
