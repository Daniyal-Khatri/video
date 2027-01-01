// Bind the existing motion studies and local video files to the same controls.
window.setupMotionGallery = function(studies) {
  const settings = window.motionLibrary;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const formats = ['All', 'Landscape', 'Portrait', 'Square'];
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const icon = paths => '<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>';
  const shapes = [
    '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    '<rect x="2" y="5" width="20" height="14" rx="2"/>',
    '<rect x="5" y="2" width="14" height="20" rx="2"/>',
    '<rect x="3" y="3" width="18" height="18" rx="2"/>'
  ];
  const copyIcon=icon('<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>');
  function mount(){
    const main=document.querySelector('#showcase');
    if(!main || main.querySelectorAll('.track').length!==3 || !main.querySelector('article .lift'))return false;
    if(main.dataset.ready)return true;
    main.dataset.ready='true';
    const header=document.querySelector('#motion-heading');
    const count=header.querySelector('span');
    const rows=[...main.querySelectorAll('.slider')];
    const filters=document.createElement('div');
    filters.className='motion-filters';
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Filter videos by format');
    let active=0;
    let paused=reduced.matches;
    const motionToggle=document.createElement('button');
    const filterButtons=formats.map((name,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.innerHTML=icon(shapes[i])+name;
      button.onclick=()=>selectFormat(i);
      filters.append(button);
      return button;
    });
    header.append(filters,motionToggle);
    count.setAttribute('aria-live','polite');
    motionToggle.className='motion-toggle';
    motionToggle.type='button';
    function toggle(off){
      paused=off;
      main.classList.toggle('freeze',off);
      const label=off?'Play motion previews':'Pause motion previews';
      motionToggle.title=label;
      motionToggle.setAttribute('aria-label',label);
      motionToggle.innerHTML=icon(off?'<path d="M6 4v16l13-8Z" fill="currentColor"/>':'<path d="M8 5v14m8-14v14" stroke-width="3"/>');
      if(off)main.querySelectorAll('video').forEach(v=>v.pause());
    }
    motionToggle.onclick=()=>toggle(!paused);
    reduced.addEventListener('change',()=>toggle(reduced.matches));
    toggle(paused);

    function refresh(){
      let total=0;
      rows.forEach((row,i)=>{
        const track=row.querySelector('.track');
        const size=track.querySelectorAll('article:not([hidden])').length;
        const visible=size>0 && (!active||i===active-1);
        row.hidden=!visible;
        filterButtons[i+1].disabled=!size;
        if(visible)total+=size;
        else row.querySelectorAll('video').forEach(v=>v.pause());
        row.classList.toggle('no-scroll',track.scrollWidth<=track.clientWidth+1);
      });
      count.textContent=total+' '+(total===1?'clip':'clips');
    }
    function selectFormat(i){
      active=i;
      main.dataset.format=formats[i];
      filterButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      refresh();
    }
    const observer=new ResizeObserver(refresh);
    rows.forEach((row,i)=>{
      row.setAttribute('role','region');
      row.setAttribute('aria-label',formats[i+1]+' clips');
      const track=row.querySelector('.track');
      observer.observe(track);
      row.querySelectorAll('.sl-btn').forEach(button=>{
        const next=button.dataset.slide==='next';
        button.setAttribute('aria-label',(next?'Next ':'Previous ')+formats[i+1].toLowerCase()+' clips');
        button.onclick=e=>{
          e.stopPropagation();
          const end=track.scrollWidth-track.clientWidth;
          const left=next ? (track.scrollLeft>=end-2?0:track.scrollLeft+track.clientWidth*.82)
                          : (track.scrollLeft<=2?end:track.scrollLeft-track.clientWidth*.82);
          track.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
        };
      });
    });

    function prepare(article,info){
      const art=article.querySelector('.lift');
      const frame=art.parentElement;
      const ratio=info.width/info.height;
      const unit=gcd(info.width,info.height);
      info.format=ratio===1.6?'16:10':info.width/unit+':'+info.height/unit;
      art.motion=info;
      art.dataset.note=info.prompt;
      art.setAttribute('aria-label',info.title);
      art.setAttribute('aria-haspopup','dialog');
      article.style.setProperty('--ratio',ratio);
      art.style.aspectRatio=String(ratio);
      if(!info.src)info.prompt+=' Use a '+info.format+' frame. Keep the motion seamless so the last frame cuts cleanly back to the first.';
      const caption=frame.lastElementChild;
      caption.className='clip-caption';
      caption.removeAttribute('style');
      const labels=document.createElement('div');
      const name=document.createElement('strong');
      name.textContent=info.title;
      const meta=document.createElement('small');
      meta.textContent=[info.format,info.duration,info.tool].filter(Boolean).join('  ·  ');
      labels.append(name,meta);
      const copy=document.createElement('button');
      copy.type='button';
      copy.className='clip-copy';
      copy.innerHTML=copyIcon+'<span>Copy prompt</span>';
      copy.setAttribute('aria-label','Copy prompt for '+info.title);
      copy.title='Copy prompt';
      const label=copy.querySelector('span');
      label.setAttribute('aria-live','polite');
      let timer;
      copy.onclick=async event=>{
        event.stopPropagation();
        try{
          await navigator.clipboard.writeText(info.prompt);
        }catch{
          const field=document.createElement('textarea');
          field.style.cssText='position:fixed;opacity:0;inset:0;pointer-events:none';
          field.value=info.prompt;
          document.body.append(field);
          field.select();
          let ok=false;
          try{ok=document.execCommand('copy')}catch{}
          field.remove();
          copy.focus({preventScroll:true});
          if(!ok){art.click();document.querySelector('#qv .qv-text').select();return}
        }
        copy.classList.add('copied');
        label.textContent='Copied';
        clearTimeout(timer);
        timer=setTimeout(()=>{label.textContent='Copy prompt';copy.classList.remove('copied')},1600);
      };
      caption.replaceChildren(labels,copy);
    }

    main.querySelectorAll('article').forEach(article=>{
      if(settings.includeMotionStudies===false){article.hidden=true;return}
      const art=article.querySelector('.lift');
      const title=art.getAttribute('aria-label');
      const [width,height]=(art.dataset.ratio || art.style.aspectRatio).split('/').map(Number);
      const tool=art.nextElementSibling.lastElementChild.textContent.split('·')[0].trim();
      const [category,,,prompt]=studies[title];
      prepare(article,{width,height,title,tool,category,prompt});
    });
    selectFormat(0);
    settings.videos.forEach((entry,index)=>{
      const video=document.createElement('video');
      video.muted=true;
      video.playsInline=true;
      video.loop=true;
      video.preload='metadata';
      video.setAttribute('aria-hidden','true');
      if(entry.poster)video.poster=entry.poster;
      video.addEventListener('loadedmetadata',()=>{
        const width=video.videoWidth,height=video.videoHeight;
        if(!width||!height)return;
        const row=rows[width===height?2:width>height?0:1];
        const track=row.querySelector('.track');
        const article=document.createElement('article');
        article.dataset.order=String(index);
        article.innerHTML='<div><div class="lift clip-film"></div><div></div></div>';
        const art=article.querySelector('.lift');
        art.append(video);
        const seconds=Math.round(video.duration);
        const duration=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        prepare(article,{...entry,width,height,duration});
        const atStart=track.scrollLeft<2;
        const before=[...track.children].find(c=>!c.hasAttribute('data-order')||Number(c.dataset.order)>index);
        track.insertBefore(article,before||null);
        if(atStart)track.scrollTo({left:0,behavior:'instant'});
        if(!entry.poster)video.currentTime=Math.min(.1,video.duration/2);
        art.onpointerenter=e=>{
          if(!paused && e.pointerType==='mouse'&&!document.querySelector('dialog[open]'))video.play().catch(()=>{});
        };
        art.onpointerleave=()=>video.pause();
        refresh();
      },{once:true});
      video.onerror=()=>console.warn('Could not load gallery clip',entry.src);
      video.src=entry.src;
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)main.querySelectorAll('video').forEach(v=>v.pause());
    });
    return true;
  }
  if(!mount()){
    const ready=new MutationObserver(()=>{if(mount())ready.disconnect()});
    ready.observe(document.body,{childList:true,subtree:true});
  }
};

