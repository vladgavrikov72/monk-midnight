window.FieldBook=(()=>{
 const marks={
 tank:'M12 2 3.8 5v6.2C3.8 16 7 19 12 22c5-3 8.2-6 8.2-10.8V5L12 2Zm0 4v11.4',
 heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
 melee:'m3 3 4 1 11 11-3 3L4 7 3 3Zm10 17 7-7m-3 4 4 4M14 8l5-5h2v3l-5 5M4 13l7 7m-4-4-4 5',
 ranged:'M12 3a9 9 0 1 0 .1 0M12 1v6m0 10v6M1 12h6m10 0h6M10 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 support:'m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z',
 all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 arrow:'m9 5 7 7-7 7',
 builds:'M12 3v6M4 16v-4h16v4m-8-4v4M2 16h4v4H2zm8 0h4v4h-4zm8 0h4v4h-4zM10 3h4v4h-4z',
 play:'M6 4v16l13-8Z',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z',
 share:'M8.8 13a5 5 0 0 1 1-5.8l3.6-3.6a5 5 0 0 1 7 7l-3.8 3.8m-1.4-3.5a5 5 0 0 1-1 5.9l-3.6 3.6a5 5 0 0 1-7-7l3.8-3.8'
 };
 const badge=k=>`<svg class="fb-mark role-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[k]}"/></svg>`;
 function card(c,filter,query){
   const q=query.toLowerCase().replaceAll('ё','е').trim();
   const ss=specsFor(c.id).filter(s=>(filter==='all'||s.role===filter)&&(!q||[c.name,c.id,s.id,s.name,roles[s.role]].join(' ').toLowerCase().replaceAll('ё','е').includes(q)));
   const main=ss.find(v=>v===signature(c))||ss[0];if(!main)return '';
   const path=artPath(main);
   return `<article class="class-card fb-card localized-explicit" data-class="${c.id}" style="--accent:${c.color}">
   <a href="#class/${c.id}" class="card-image" aria-label="${c.name}">
    <img class="card-paint" data-default="${path}" src="${path}" decoding="async" loading="${CLASSES.indexOf(c)<6?'eager':'lazy'}" alt="">
    <div class="fb-ribbon"><span class="fb-crest"><img src="assets/creation/class-${c.id}.webp" width="50" height="50" alt=""></span><h3>${c.name}</h3></div>
   </a>
   <div class="class-card-body">
    <nav class="spec-mini" aria-label="Специализации · ${c.name}">
    ${ss.map(s=>`<a href="#spec/${c.id}/${s.id}" data-paint="${artPath(s)}" aria-label="${s.name} · ${roles[s.role]}">${icon(s)}<span class="fb-spec">${s.name}</span><span class="fb-role">${badge(s.role)}${roles[s.role]}</span>${badge('arrow')}</a>`).join('')}
    </nav>
    <div class="fb-act"><button class="ld-open" type="button" data-ld-open="${c.id}" data-first="${ss[0].id}" aria-label="Билды · ${c.name}" aria-haspopup="dialog">${badge('builds')}Билды · рейд и М+</button>
    <a class="fb-to" href="#create/${c.id}/${main.id}" aria-label="Создать героя · ${c.name}" title="Выбрать расу и создать героя"><svg class="fb-mark" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 12-4m4-3v8m-4-4h8"/></svg></a></div>
   </div>
   </article>`
 }
 return {card,badge}
})();
