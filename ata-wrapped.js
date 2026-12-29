(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const en = new URLSearchParams(location.search).get('lang') === 'en';
  const lang = en ? 'en' : 'tr';
  const t = (tr, english) => en ? english : tr;
  document.documentElement.lang=lang;
  const {gun,nobet,etkinlik,yurtDisi,ilDisi,yayin,sosyalMedyaIzlenme,yeniProje}=window.ataWrapped;
  const fmt = n => n.toLocaleString(lang);
  const events = n => n===1 ? 'event' : 'events';
  const shortViews=sosyalMedyaIzlenme>=1000000 && sosyalMedyaIzlenme%1000===0;
  const views=shortViews?fmt(sosyalMedyaIzlenme/1000000)+t(' milyon',' million'):fmt(sosyalMedyaIzlenme);
  const steps = [
    [t(fmt(gun)+' günde','In '+fmt(gun)+' days, you worked'),nobet,t('nöbet tuttunuz.','on-call '+(nobet===1?'shift.':'shifts.')),t('Nöbet','On-call shifts')],
    [t('Bu yıl','This year, you attended'),etkinlik,t('etkinliğe katıldınız.',events(etkinlik)+'.'),t('Etkinlik katılımı','Events attended')],
    [t('Yurt dışında','You attended'),yurtDisi,t('etkinliğe katıldınız.',events(yurtDisi)+' abroad.'),t('Yurt dışında etkinlik','Events abroad')],
    [t('İl dışında','You attended'),ilDisi,t('etkinliğe katıldınız.',events(ilDisi)+' outside your province.'),t('İl dışında etkinlik','Out-of-province events')],
    [t('Bu yıl','This year, you had'),yayin,t('çalışmanız yayımlandı.',yayin===1?'publication.':'publications.'),t('Yayın','Publications')],
    [t('Sosyal medyada','Your social posts got'),views,t('kez izlendiniz.','views.'),t('Sosyal medyada izlenme','Social media views')],
    [t('Bu yıl','You started'),yeniProje,t('yeni projeye başladınız.',yeniProje===1?'new project.':'new projects.'),t('Yeni proje','New projects')]
  ];
  const rows = [[fmt(gun),t('Gün','Days')],...steps.map(([,n,,label])=>[fmt(n),label])];
  const names = [t('Kapak','Cover'),...steps.map(s=>s[3]),t('Özet','Recap')];
  const end=names.length-1, duration=2000;
  const player=$('#player'), cover=$('#cover'), overview=$('#overview'),stat=$('#stat'),summary=$('#summary');
  const prev=$('#prev'),next=$('#next'),toggle=$('#toggle'),art=window.wrappedArt;
  const pad=i=>String(i).padStart(2,'0');
  let page=0, playing=false, elapsed=0, frame, lastTick=0, notice;
  const labels={
    tracks:t('Bölümler','Chapters'),share:t('Paylaş','Share'),close:t('Ana sayfaya dön','Back home'),
    prev:t('Önceki','Previous'),next:t('Sonraki','Next'),restart:t('Yeniden oynat','Replay')
  };
  for(const [key,label] of Object.entries(labels)){
    const el=$('#'+key);
    el.setAttribute('aria-label',label);
    if(el.tagName!=='NAV')el.title=label;
  }
  for(const el of document.querySelectorAll('.home'))el.href='/?lang='+lang;
  const other=$('#lang');
  if(en){
    other.textContent='TR';other.href='?lang=tr';other.lang=other.hreflang='tr';
    other.setAttribute('aria-label','Türkçe');
    $('#start span').textContent='Play recap';
    $('#overview span').textContent='See all';
    $('#save span').textContent='Save recap';
  }
  for(const [value,label] of rows){
    const item=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;item.append(dt,dd);$('dl').append(item);
  }
  $('#total').textContent=pad(names.length);
  const tracks=names.map((name,i)=>{
    const b=document.createElement('button');b.title=name;
    b.setAttribute('aria-label',(i+1)+' / '+names.length+' · '+name);
    b.onclick=()=>go(i,false);$('#tracks').append(b);return b;
  });
  function tick(now){
    if(!playing||document.hidden)return;
    elapsed+=now-lastTick;lastTick=now;
    if(elapsed>=duration){go(page+1,true);return}
    tracks[page].style.setProperty('--progress',elapsed/duration);
    frame=requestAnimationFrame(tick);
  }
  function play(want){
    cancelAnimationFrame(frame);playing=want&&page>0&&page<end;
    const label=playing?t('Duraklat','Pause'):t('Oynat','Play');
    toggle.title=label;toggle.setAttribute('aria-label',label);
    $('#toggle use').setAttribute('href',playing?'#pause':'#play');
    if(playing&&!document.hidden){lastTick=performance.now();frame=requestAnimationFrame(tick)}
    art?.motion(playing||page===0||page===end);
    player.classList.toggle('paused',!playing&&page>0&&page<end);
  }
  function enter(el,css){
    el.classList.remove(css);void el.offsetWidth;el.classList.add(css);
  }
  function go(i,auto=false){
    if(i<0||i>end)return;
    const from=document.activeElement;
    page=i;elapsed=0;
    player.dataset.slide=i;
    player.classList.toggle('final',i===end);
    cover.hidden=i!==0;summary.hidden=i!==end;stat.hidden=!cover.hidden||!summary.hidden;
    prev.disabled=i===0;next.disabled=i===end;toggle.hidden=stat.hidden;overview.hidden=!summary.hidden;
    $('#index').textContent=pad(i+1);
    let description=names[i];
    if(!stat.hidden){
      const [lead,n,after]=steps[i-1];
      const num=$('.number'), [digits,unit]=fmt(n).split(' ');
      $('.before').textContent=lead;num.textContent=digits;$('.after').textContent=after;
      if(unit){
        const suffix=document.createElement('small');suffix.textContent=' '+unit;num.append(suffix);
      }
      const length=digits.length+(unit?2.1:0);
      num.style.setProperty('--fit',Math.min(1,2.85/length));
      description=[lead,fmt(n),after].join(' ');
    }else if(!summary.hidden)description=rows.map(r=>r.join(' ')).join(', ');
    tracks.forEach((b,k)=>{
      if(i===k)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      b.style.setProperty('--progress',Number(k<i||(i===k&&stat.hidden)));
    });
    $('#announce').textContent=description;
    art?.show(i===end?0:i);
    enter($('.copy'),'enter');enter($('.art'),'pop');
    play(auto);
    if(from?.matches('button')&&(from.closest('[hidden]')||from.disabled)){
      (i===0?$('#start'):i===end?$('#save'):toggle).focus({preventScroll:true});
    }
  }
  const restart=()=>go(1,true);
  $('#start').onclick=$('#restart').onclick=restart;
  prev.onclick=()=>go(page-1,playing);next.onclick=()=>go(page+1,playing);
  toggle.onclick=()=>play(!playing);overview.onclick=()=>go(end);
  document.addEventListener('visibilitychange',()=>play(playing));
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    switch(e.key){
      case 'ArrowLeft':go(page-1,playing);break;
      case 'ArrowRight':go(page+1,playing);break;
      case 'Home':go(0);break;
      case 'End':go(end);break;
      case ' ':if(e.target.closest('button,a'))return;stat.hidden?restart():play(!playing);break;
      default:return;
    }
    e.preventDefault();
  });
  let origin;
  const stage=$('#stage');
  stage.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!origin)return;
    const touch=e.changedTouches[0],x=touch.clientX-origin.clientX,y=touch.clientY-origin.clientY;origin=null;
    if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5)go(page+(x<0?1:-1),playing);
  },{passive:true});
  function toast(message){
    const el=$('#toast');el.textContent=message;el.hidden=false;
    clearTimeout(notice);notice=setTimeout(()=>el.hidden=true,2400);
  }
  $('#share').onclick=async()=>{
    const url=location.origin+location.pathname+(en?'?lang=en':'');
    play(false);
    if(navigator.share){
      try{await navigator.share({title:'Ata Wrapped 2026',url});return}
      catch(err){if(err.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);toast(t('Bağlantı kopyalandı','Link copied'))}
    catch{window.prompt(t('Bağlantıyı kopyalayın','Copy link'),url)}
  };
  // Generate a vertical PNG from the same figures, with no uploads or tracking.
  $('#save').onclick=()=>{
    const poster=document.createElement('canvas');poster.width=1080;poster.height=1920;
    const ctx=poster.getContext('2d'),paper='#faf9f7',acid='#cbff38',black='#0b0b0d';
    function text(str,x,y,size,color,weight=700,space=-2,align='left',limit=940){
      ctx.font=weight+' '+size+'px "Helvetica Neue", Arial, sans-serif';
      ctx.letterSpacing=space+'px';ctx.fillStyle=color;ctx.textAlign=align;
      ctx.fillText(str,x,y,limit);
    }
    ctx.fillStyle=black;ctx.fillRect(0,0,1080,1920);
    text('Atakan Özkan',76,100,40,paper);text('2026',1004,100,40,acid,800,-1,'right');
    art?.copy(ctx,245,115,590);
    text('Ata Wrapped',540,820,152,paper,900,-7,'center');
    rows.forEach(([value,label],i)=>{
      const y=957+i*111;
      text(value,77,y,value.length>4?63:78,acid,900,-2,'left',332);text(label,1003,y,46,paper,600,-1.2,'right',575);
      ctx.fillStyle='#ffffff46';ctx.fillRect(77,y+27,926,2);
    });
    text('drataozkan.info',540,1854,38,paper,600,-1,'center');
    poster.toBlob(blob=>{
      if(!blob){toast(t('Görsel oluşturulamadı','Could not create image'));return}
      const link=document.createElement('a');
      link.download='Ata-Wrapped-2026.png';link.href=URL.createObjectURL(blob);
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    },'image/png');
  };
  go(0);
})();
