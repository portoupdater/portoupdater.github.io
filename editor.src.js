import {marked} from 'marked';
import DOMPurify from 'dompurify';
import Turndown from 'turndown';
const converter = new Turndown({headingStyle:'atx',codeBlockStyle:'fenced',bulletListMarker:'-'});
const clean = html => DOMPurify.sanitize(html,{
  ALLOWED_TAGS:'p br h1 h2 h3 h4 h5 h6 strong b em i s del ul ol li pre code blockquote hr a table thead tbody tr th td'.split(' '),
  ALLOWED_ATTR:['href','title','start'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
});
export function mount(root) {
  if(!root?.isConnected) return;
  for(const source of root.querySelectorAll('textarea[data-format]')) {
    if(source.dataset.ready) continue;
    source.dataset.ready='true';
    const md=source.dataset.format==='markdown';
    const toolbar=document.createElement('div');
    toolbar.className='flex flex-wrap gap-1 mb-2';
    const page=document.createElement('div');
    page.className='gitara-page input';
    page.role='textbox';
    page.setAttribute('aria-multiline','true');
    page.setAttribute('aria-label','Editor visual '+source.id);
    const render=()=>{
      if (!md && !/<[a-z][^>]*>/i.test(source.value)) {
        page.replaceChildren();
        source.value.split(/\r?\n/).forEach((line,i)=>{
          if(i)page.append(document.createElement('br'));
          page.append(document.createTextNode(line));
        });
      } else page.innerHTML=clean(md?marked.parse(source.value,{async:false}):source.value);
    };
    const button=(label,handler)=>{
      const b=document.createElement('button');
      b.type='button'; b.className='btn btn-secondary'; b.textContent=label;
      b.onmousedown=e=>e.preventDefault();
      b.onclick=handler; toolbar.append(b); return b;
    };
    source.before(toolbar);source.after(page);
    const modes=[],commands=[];
    let current;
    function switchTo(mode) {
      current=mode;
      source.hidden=mode==='Visual';
      page.hidden=mode==='Sumber';
      page.contentEditable=String(mode==='Visual');
      commands.forEach(b=>b.hidden=mode!=='Visual');
      modes.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===mode)));
      if(!page.hidden)render();
    }
    for(const mode of ['Visual','Sumber']) modes.push(button(mode,()=>switchTo(mode)));
    for(const [label,cmd,arg] of [['Tebal','bold'],['Miring','italic'],['H2','formatBlock','h2'],['Paragraf','formatBlock','p'],['Daftar','insertUnorderedList'],['Nomor','insertOrderedList'],['Urungkan','undo'],['Ulangi','redo']]){
      commands.push(button(label,()=>{page.focus();document.execCommand(cmd,false,arg)}));
    }
    page.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
    page.ondrop=e=>e.preventDefault();
    page.onclick=e=>{if(e.target.closest('a'))e.preventDefault()};
    page.oninput=()=>{
      if(current!=='Visual')return;
      // Chromium wraps lines created with Enter in divs. Keep the paragraph boundaries.
      const html=clean(page.innerHTML.replace(/<div(?:\s[^>]*)?>/gi,'<p>').replace(/<\/div>/gi,'</p>'));
      source.value=md?converter.turndown(html):html;
      source.dispatchEvent(new Event('input',{bubbles:true}));
    };
    switchTo('Visual');
  }
}
