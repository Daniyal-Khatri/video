// Interactive preview only. This never runs commands or connects an account.
(() => {
  let feedbackTimer;
  function feedback(button,label) {
    clearTimeout(feedbackTimer);
    const message=button.querySelector('span');
    message.textContent=label;
    button.classList.toggle('is-copied',label==='Copied');
    feedbackTimer=setTimeout(()=>{
      message.textContent='Copy';
      button.classList.remove('is-copied');
    },2000);
  }

  async function copyText(text,button){
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const field=document.createElement('textarea');
      field.value=text;
      field.setAttribute('aria-label','Setup prompt');
      field.style.cssText='position:fixed;inset:0;opacity:0;pointer-events:none';
      document.body.append(field);
      field.select();
      let ok=false;
      try {ok=document.execCommand('copy')}catch {}
      field.remove();
      button.focus({preventScroll:true});
      return ok;
    }
  }

  document.addEventListener('click',async event=>{
    const button=event.target.closest('#install-skills button');
    if(!button)return;
    const section=button.closest('#install-skills');
    const find=selector=>section.querySelector(selector);
    const agent=button.dataset.agent;
    if(agent){
      section.querySelectorAll('[data-agent]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      const target=find('.install-target');
      const generic=agent==='Any agent';
      target.firstElementChild.replaceWith(button.firstElementChild.cloneNode(true));
      target.querySelector('span').textContent='Paste into '+(generic?'your agent':agent);
      find('.install-request').textContent='Install this skill for '+(generic?'my coding agent':agent);
      feedback(find('.install-copy'),'Copy');
      return;
    }
    if(!button.classList.contains('install-copy'))return;
    const text=[find('.install-request').textContent,find('select').value,find('.install-instructions').textContent].join('\n\n');
    const ok=await copyText(text,button);
    if(!ok)window.prompt('Select and copy the setup prompt',text);
    feedback(button,ok?'Copied':'Copy');
  });
  document.addEventListener('change',event=>{
    if(event.target.matches('#install-skills select'))feedback(document.querySelector('#install-skills .install-copy'),'Copy');
  });
})();
