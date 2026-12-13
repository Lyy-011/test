// 所有展示和交互都在浏览器中完成。线上评价只读取同目录的 reviews.json。
(function () {
  'use strict';
  const one = (s, node = document) => node.querySelector(s);
  const all = (s, node = document) => Array.from(node.querySelectorAll(s));
  const val = (s, node) => (one(s,node)?.textContent || '').trim();
  const local = location.protocol === 'file:';
  const site = one('link[rel="canonical"]').href;
  const phone = one('.direct a').getAttribute('href').slice(4);
  const notice = one('#notice');
  let lastTimer, active, trigger;
  function tip(message) {
    clearTimeout(lastTimer);
    notice.textContent = message;
    notice.hidden = false;
    lastTimer = setTimeout(() => { notice.hidden = true; }, 2200);
  }
  async function copy(text, label) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok=true; } catch (_) {}
    if (!ok) {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      tmp.style.cssText='position:fixed;top:0;left:0;opacity:.01';
      document.body.appendChild(tmp);
      tmp.focus(); tmp.select(); tmp.setSelectionRange(0, text.length);
      try { ok = document.execCommand('copy'); } catch (_) {}
      tmp.remove();
    }
    if (ok) tip(label+'已复制');
    else window.prompt('长按复制'+label, text);
  }
  all('.number').forEach(button => { button.onclick = () => copy(phone,'电话'); });
  one('.foot button:not(.number)').onclick = () => copy(site,'简历链接');
  function show(node, button) {
    trigger = button;
    active = node;
    node.hidden=false;
    document.body.style.overflow='hidden';
    one('button',node).focus({preventScroll:true});
  }
  function close() {
    if (!active) return;
    active.hidden=true;
    active=null;
    document.body.style.overflow='';
    trigger?.focus({preventScroll:true});
  }
  const slides=all('#album .meal');
  const more=one('.more');
  const box=one('#lightbox');
  const modal=one('#poster');
  const large=one('#large');
  let pos=0, x=0, y=0;
  function paint(i) {
    pos=(i+slides.length)%slides.length;
    large.src=one('img', slides[pos]).src;
    large.alt=val('span',slides[pos]);
    one('#photo-text').textContent=large.alt+'　'+(pos+1)+' / '+slides.length;
  }
  function expand(on) {
    slides.forEach((b,i)=>{ b.hidden=!on && i>=6; });
    more.hidden=slides.length<=6;
    more.setAttribute('aria-expanded',String(on));
    more.setAttribute('aria-controls','album');
    more.textContent=on?'收起照片':'查看全部 '+slides.length+' 张照片';
  }
  expand(false);
  more.onclick=()=>{
    const open=more.getAttribute('aria-expanded')!=='true';
    expand(open);
    if(!open) one('#meals').scrollIntoView();
  };
  slides.forEach((b,i)=>{b.onclick=()=>{paint(i);show(box,b);};});
  one('#next').onclick=()=>paint(pos+1);
  one('#previous').onclick=()=>paint(pos-1);
  one('.close',box).onclick=close;
  box.onclick=e=>{if(e.target===box)close();};
  box.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;};
  box.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-x, dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))paint(pos+(dx<0?1:-1));
  };
  document.addEventListener('keydown',e=>{
    if(!active)return;
    if(e.key==='Escape')close();
    else if(active===box&&e.key==='ArrowLeft')paint(pos-1);
    else if(active===box&&e.key==='ArrowRight')paint(pos+1);
    else if(e.key==='Tab'){
      const controls=all('button, a[href]',active);
      const first=controls[0],last=controls[controls.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  // 姓名和正文为必填。可选字段沿用交接文档的 city、service、rating、date。
  function reviews(items) {
    const target=one('#feedback');
    const clean=items.filter(t=>t && !t['示例'] && typeof t.content==='string' && t.content.trim() && typeof t.name==='string' && t.name.trim())
      .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    target.textContent='';
    one('#review').hidden=!clean.length;
    one('nav a[href="#review"]').hidden=!clean.length;
    clean.forEach(t=>{
      const q=document.createElement('blockquote');
      function child(tag,txt){
        const el=document.createElement(tag);el.textContent=txt;q.appendChild(el);return el;
      }
      child('b','“').setAttribute('aria-hidden','true');
      if(Number.isInteger(t.rating)&&t.rating>=1&&t.rating<=5){
        const stars=child('div','★'.repeat(t.rating)+'☆'.repeat(5-t.rating));
        stars.className='rating';stars.setAttribute('aria-label',t.rating+' 星');
      }
      child('p',t.content.trim());
      child('small','—— '+[t.name,t.city,t.service,t.date].filter(Boolean).join(' · '));
      target.appendChild(q);
    });
  }
  if(!local){
    fetch('./reviews.json',{cache:'no-cache'}).then(r=>{
      if(!r.ok)throw Error('reviews.json '+r.status);return r.json();
    }).then(d=>{if(Array.isArray(d.items))reviews(d.items);})
      .catch(()=>{ /* 离线或静态文件暂时不可用时保留随首页发布的留言。 */ });
  }
  function profile(){
    const meta=all('.meta span').map(e=>e.textContent.trim());
    const stats=all('.facts b').map(e=>e.textContent.trim());
    const details=all('#history .line p').map(e=>e.textContent.trim());
    return {
      name:val('h1'),role:val('.heading span'),hometown:meta[0],education:meta[1],language:meta[2],
      years:stats[0],babies:stats[1],teaching:stats[2],avatar:one('.arch img').src,phone:phone,
      intro:val('.bio p'),availability:val('.availability'),journey:details[0],certs:details[1],
      quote:val('#feedback blockquote p'),
      meals:slides.map(b=>({src:one('img',b).src,caption:val('span',b)})),
      services:all('.services article').map(s=>({title:val('h3',s),text:val('p',s)}))
    };
  }
  const save=one('.save');
  one('button',modal).onclick=close;
  save.onclick=async()=>{
    save.disabled=true;
    save.setAttribute('aria-busy','true');
    const label=save.lastChild;
    label.nodeValue='生成中…';
    let url='resume-long.jpg';
    if(!local && typeof window.makePoster==='function') {
      try {url=await window.makePoster(profile());} catch (_) { /* 低内存设备使用预生成长图。 */ }
    }
    one('img',modal).src=url;
    one('a',modal).href=url;
    save.disabled=false;
    label.nodeValue='保存长图';
    save.removeAttribute('aria-busy');
    show(modal,save);
    one('.scroller',modal).scrollTop=0;
  };
})();
