// A self-contained share image. Only the public fields named below are drawn.
window.makePoster = async function (p) {
  const str = x => x == null ? '' : String(x).trim().replace(/\r\n?/g, '\n');
  const list = x => Array.isArray(x) ? x.filter(Boolean) : [];
  function load(src) {
    return new Promise(resolve => {
      if (!str(src)) return resolve(null);
      const img = new Image();
      function done(value) {
        clearTimeout(timer);
        img.onload = img.onerror = null;
        resolve(value);
      }
      const timer = setTimeout(() => done(null), 11000);
      if (!/^(data:|blob:)/i.test(src)) img.crossOrigin = 'anonymous';
      img.onerror = () => done(null);
      img.onload = () => done(img.naturalWidth && img.naturalHeight ? img : null);
      img.src = src;
    });
  }
  const shots = list(p.meals).filter(m => str(m.src)).slice(0, 3);
  const [portrait, ...photos] = await Promise.all([load(p.avatar), ...shots.map(m => load(m.src))]);
  const meals = shots.map((m,i) => ({img:photos[i], caption:str(m.caption)})).filter(m => m.img);
  const W = 1080, pad = 72, width = W - pad * 2;
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  if (!c) throw new Error('请在系统浏览器中生成长图');
  const brown = '#452e26', ink = '#533c33', red = '#ad4132', leaf = '#699070';
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const serif = '"Songti SC","STSong","Noto Serif CJK SC",SimSun,serif';
  const font = (size, bold, display) => (bold ? 'bold ' : '') + size + 'px ' + (display ? serif : sans);
  function txt(s, x, y, size, color, bold, center, display) {
    c.font = font(size, bold, display);
    c.fillStyle = color;
    c.textAlign = center ? 'center' : 'left';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  }
  function rounded(x,y,w,h,r,fill) {
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function oval(x,y,rx,ry,rotation,fill) {
    c.save(); c.translate(x,y); c.rotate(rotation); c.scale(rx,ry);
    c.beginPath(); c.arc(0,0,1,0,Math.PI*2);
    c.fillStyle = fill; c.fill(); c.restore();
  }
  function bloom(x,y,r) {
    c.save(); c.translate(x,y); c.scale(r/50,r/50);
    for (let i=0;i<6;i++) {
      c.rotate(Math.PI/3);
      oval(0,-26,18,26,.07,i%2 ? '#ffac8e' : '#f39378');
    }
    oval(0,0,16,16,0,'#ffda82');
    oval(-4,-3,6,6,0,'#fff1cb');
    c.restore();
  }
  function sprig(x,y,angle,scale) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale);
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(30,-36,100,-48);
    c.strokeStyle=leaf; c.lineWidth=4; c.stroke();
    oval(30,-42,13,26,.22,'#749875');
    oval(61,-47,13,29,.64,'#a6b794');
    oval(59,-17,28,12,.30,leaf);
    oval(103,-48,26,13,-.33,'#91ac85');
    c.restore();
  }
  function photo(img,x,y,w,h,r) {
    c.save(); rounded(x,y,w,h,r); c.clip();
    const scale = Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const sw=w/scale, sh=h/scale;
    c.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);
    c.restore();
  }
  function lines(value,max,size,bold,display) {
    c.font = font(size,bold,display);
    const result=[];
    for (const part of str(value).split(/\n+/)) {
      let row='';
      for (const ch of part.trim()) {
        if (row && c.measureText(row+ch).width > max) {
          let carry='';
          if (row.length>1 && (/^[、。，？：！；）】”’》]/.test(ch) || /[（【“‘《]$/.test(row))) {
            const chars=Array.from(row);
            carry=chars.pop(); row=chars.join('');
          }
          result.push(row.trim()); row=carry;
        }
        if (row || ch.trim()) row+=ch;
      }
      if (row) result.push(row);
    }
    return result;
  }
  // Measure and draw the same flow so hidden fields never reserve empty rows.
  let headerH=0;
  function draw(paint) {
    let y = 0;
    function paragraph(value, size=46, bold=false, color=ink, x=pad, max=width, center=false, display=false, leading=Math.round(size*1.55)) {
      const rows=lines(value,max,size,bold,display);
      for (const row of rows) {
        if (paint) txt(row,center?x+max/2:x,y+leading/2,size,color,bold,center,display);
        y+=leading;
      }
    }
    function heading(label) {
      y+=64;
      if (paint) {
        bloom(pad+25,y+37,26);
        txt(label,pad+74,y+37,56,brown,true,false,true);
        const end = pad+74+c.measureText(label).width+32;
        rounded(end,y+35,W-pad-end,3,1,'#f3dace');
      }
      y+=102;
    }
    const meta = [p.hometown,p.education,p.language].map(str).filter(Boolean).join(' · ');
    const stats = [
      [p.years,'年','月嫂经验'],[p.babies,'个','照顾宝宝'],[p.teaching,'年','小学任教']
    ].filter(a => str(a[0]));
    const infoW = portrait ? 541 : width;
    if (paint) {
      const grad=c.createLinearGradient(0,0,W,headerH);
      grad.addColorStop(0,'#ffe9d5'); grad.addColorStop(1,'#ffd7ca');
      c.fillStyle=grad; c.fillRect(0,0,W,headerH+(stats.length?100:0));
      oval(123,0,285,42,0,'#ffffff50');
      oval(W,70,165,184,0,'#ffffff4a');
      if (portrait) {
        const X=833, Y=headerH/2;
        oval(X,Y,178,178,0,'#fffaf4');
        photo(portrait,X-167,Y-167,334,334,167);
        sprig(X-101,Y+133,1.16,.87);
        sprig(X-124,Y+122,-1.34,.9);
        bloom(X-120,Y+127,49); bloom(X-54,Y+171,25);
      } else {
        sprig(W-70,24,3.4,.9); bloom(W-66,35,40);
      }
    }
    y=88;
    paragraph(p.role,44,true,red,pad,infoW);
    if (str(p.role)) y+=8;
    paragraph(p.name,100,true,brown,pad,infoW,false,true,132);
    if (meta) { y+=14; paragraph(meta,39,false,ink,pad,infoW); }
    y=Math.max(y+62,portrait?454:0);
    if (!paint) headerH=y;
    if (stats.length) {
      const cell=972/stats.length;
      const data=stats.map(([item,unit,label])=>{
        let value=str(item);
        if (/^\d+(?:\.\d+)?\+?$/.test(value)) value+=unit;
        return {rows:lines(value,cell-20,64,true),label};
      });
      const rows=Math.max(...data.map(m=>m.rows.length)), h=134+rows*80;
      if (paint) {
        rounded(54,y+8,972,h,49,'#f9e9de');
        rounded(54,y,972,h,49,'#fffefd');
        data.forEach((m,i)=>{
          const x=54+i*cell;
          if (i) rounded(x-1,y+46,3,h-92,1,'#f1dcd2');
          m.rows.forEach((row,j)=>txt(row,x+cell/2,y+79+(j+rows-m.rows.length)*80,64,red,true,true));
          txt(m.label,x+cell/2,y+h-59,40,ink,false,true);
        });
      }
      y+=h;
    }
    if (str(p.intro)) { heading('关于我'); paragraph(p.intro); }
    if (str(p.journey)) { heading('服务经历'); paragraph(p.journey); }
    if (str(p.certs)) { heading('证书与培训'); paragraph(p.certs,43); }
    const services=list(p.services).filter(s=>str(s.title)||str(s.text));
    if (services.length) {
      heading('服务内容');
      services.forEach((s,i)=>{
        if (i) y+=32;
        if (paint) oval(pad+12,y+34,11,16,.6,leaf);
        paragraph(s.title,47,true,'#48684b',pad+48,width-48);
        paragraph(s.text,46,false,ink,pad+48,width-48);
      });
    }
    if (meals.length) {
      heading('月子餐精选');
      const w=(width-18*(meals.length-1))/meals.length, h=Math.min(438,w);
      let depth=0;
      meals.forEach(({img,caption},i)=>{
        const x=pad+i*(w+18);
        if (paint) photo(img,x,y,w,h,32);
        const rows=lines(caption,w-4,36);
        depth=Math.max(depth,rows.length);
        if (paint) rows.forEach((row,n)=>txt(row,x+w/2,y+h+43+n*50,36,ink,false,true));
      });
      y+=h+(depth?depth*50+18:0);
    }
    if (str(p.quote)) {
      heading('客户评价');
      const h=lines(p.quote,width-108,45).length*70+102;
      if (paint) {
        rounded(pad,y,width,h,40,'#e8efe3');
        sprig(W-pad-84,y+38,.08,.58);
      }
      y+=51; paragraph(p.quote,45,false,'#364d39',pad+54,width-108); y+=51;
    }
    if (str(p.availability)) { heading('档期安排'); paragraph(p.availability); }
    y+=70;
    if (str(p.phone)) {
      const rows=lines(p.phone,width-48,78,true);
      const h=154+rows.length*98;
      if (paint) {
        rounded(pad,y,width,h,46,red);
        txt('联系我',W/2,y+68,42,'#fff0dd',false,true);
        rows.forEach((row,i)=>txt(row,W/2,y+157+i*98,78,'#fff',true,true));
        bloom(pad+63,y,34); bloom(pad+113,y-5,18);
      }
      y+=h+70;
    }
    return y;
  }
  const h=draw(false);
  if (h>14500) throw new Error('简历太长，建议精简文字后再生成长图');
  canvas.width=W; canvas.height=h;
  c.fillStyle='#fffaf4'; c.fillRect(0,0,W,h);
  c.imageSmoothingQuality='high';
  draw(true);
  const result=canvas.toDataURL('image/jpeg',.92);
  canvas.width=canvas.height=1;
  if (!result.startsWith('data:image/')) throw new Error('手机可用内存不足，请换浏览器重试');
  return result;
};
