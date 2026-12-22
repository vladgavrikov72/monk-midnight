/* Atlas • Midnight S2. Order matches encounterKeys.
   Direct author links for Keystone.guru. MDT imports are a separate set from Tactyks. */
(() => {
 'use strict';
 const catalog = [
  {name:"Алтарь Клыков", slug:"altar-of-fangs", key:"qak6G3Uvs", version:"1.0.1",
   pulls:19, forces:100.2, sha256:"42a194a1bfe5d270aa8ed05a308d4d761bcfef73080f6fcf31640784834f1b89",
   maps:[
    ["+2–+14","Для сборной группы","Neflyn","ZJoHIh2/nefs-simple-pug-route-v1"],
    ["+12–+20","Для сыгранной группы","Supers","AZqt8I5/supers-12-20"],
    ["+20–+23","Высокий ключ","firinn","TeoEAHz/altar-20-23-double-writhe-lust"]
   ]},
  {name:"Закоулок душегубов", slug:"murder-row", key:"mWO70E5hA", version:"1.0.0",
   pulls:18, forces:100.5, sha256:"1297ef76e783751ea4356309beff48bd25652c17bb572d0c08a1606ade6e24a1",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","BNzZ8p6/nefs-simple-pug-route"],
    ["+12–+20","Для сыгранной группы","Supers","ufA3HPI/supers-12-20"],
    ["+19–+25","В обход големов","Gerkin","oT3mHtH/mr-s2-golem-skips"]
   ]},
  {name:"Берлога Налоракка", slug:"den-of-nalorakk", key:"b69_rKkRL", version:"1.0.2",
   pulls:17, forces:100.1, sha256:"6ebf080aa0c39212bd8575a6517f74ab2c11c4f7d8cc9c239ebf4a5cb3bc4229",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","YTzmeiV/nefs-simple-pug-route-v1"],
    ["+12–+18","Для сыгранной группы","titankuo","cAp5rSh/tk-den-of-nalorakk"],
    ["+18–+25","Высокий ключ","Ogast#2605","f5whRRN/den-of-nalorakk"]
   ]},
  {name:"Слепящая долина", slug:"the-blinding-vale", key:"HLI3Wq7sA", version:"1.0.1",
   pulls:15, forces:100.3, sha256:"43d41b3142828a904226985259bf0d9ff1e9353469f78208da885510374ada1a",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","zjJF4vG/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","kjqaehu/tk-the-blinding-vale"],
    ["+20–+22","С разбойником","firinn","KRBVKiW/vale-20-22-rogue-tech"]
   ]},
  {name:"Арена Шрама Бездны", slug:"voidscar-arena", key:"1s56kmJ_N", version:"1.0.0",
   pulls:16, forces:100.7, sha256:"5cc8733a9034f1a26cb8ce6deae8bc8a67d2eaed4271fecfefe4371cc58f8d1b",
   maps:[
    ["+2–+15","Базовый маршрут","xWolfey","KS5YPtz/primal-arena-wolf"],
    ["+12–+20","Для сыгранной группы","Supers","QSVb0lI/supers-12-20"],
    ["+22","Высокий ключ","lazarus114","HfZx1SG/main"]
   ]},
  {name:"Гробница королей", slug:"kings-rest", key:"U22_Bys16", version:"1.0.0",
   pulls:18, forces:101.5, sha256:"dab4abeb1a1e8c8124a9a59853afce8c34f75aa96c14bcc1d29ce17e36353a29",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","zeuy01S/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","mi2LtXU/tk-kings-rest"],
    ["+20–+22","Два пропуска","firinn","rmqKg5d/kr-20-double-skip"]
   ]},
  {name:"Храм Сетралисс", slug:"temple-of-sethraliss", key:"1pqM1h0ez", version:"1.0.1",
   pulls:19, forces:100.4, sha256:"c516a7e5277c29d218fb2a2e69a4538e851c5e6cff704d0884fb10dede4f2ef3",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","jIfDwJh/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","xfXGMu5/tk-temple-of-sethraliss"],
    ["+20–+25","Высокий ключ","lazarus114","gGC760J/main"]
   ]},
  {name:"Рубиновые Омуты Жизни", slug:"ruby-life-pools", key:"IEtQSuWgA", version:"1.0.2",
   pulls:14, forces:100.2, sha256:"d67ecce90b29248ec1272a41631c194dfb7441642687b320bf77f80540aa0509",
   maps:[
    ["+2–+14","Для сборной группы","Neflyn","o8vsoU3/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","nVXvDXZ/tk-ruby-life-pools"],
    ["+20–+22","Высокий ключ","firinn","KjGJ0CN/rlp-20-22-final"]
   ]}
 ];
 const icons={
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  arrow:'<path d="M6 18 18 6M6 6h12v12"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
  link:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-3 3-2 2a5 5 0 0 1-7-7l2-2"/>'
 };
 const icon=id=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>';
 const ext=' target="_blank" rel="noopener noreferrer"';
 const outbound=(href,label)=>'<a href="'+href+'"'+ext+'>'+label+icon('arrow')+'</a>';
 const mapURL=(row,n)=>'https://keystone.guru/route/'+row.slug+'/'+row.maps[n][3];
 const feedback='<div class="kr-feedback" role="status" aria-live="polite"></div>';
 const routeRow=(row,[level,desc,author],n)=>{
  const label='Скопировать ссылку на маршрут '+author+' для ключей '+level;
  return '<li class="kr-item"><div class="kr-actions"><span class="kr-level">'+level+'</span>'+
   '<div class="kr-meta"><strong>'+desc+'</strong><span>'+author+'</span></div>'+
   outbound(mapURL(row,n),'Карта')+'<button type="button" class="kr-link" data-kr-copy="'+n+'" aria-label="'+label+'" title="'+label+'">'+icon('link')+'</button></div>'+feedback+'</li>';
 };
 function render(i){
  if(!/^[0-7]$/.test(String(i)))return '';
  const row=catalog[+i];
  return '<section class="kr" data-atlas-route="'+i+'" aria-label="Маршруты · '+row.name+'">'+
   '<h3 class="kr-heading">'+icon('map')+'Маршруты <span>'+row.name+'</span></h3>'+
   '<div class="kr-feature"><div class="kr-actions"><div class="kr-info"><strong>Маршрут Tactyks для сборной группы</strong>'+
    '<span>'+row.pulls+' пулов <i>·</i> '+row.forces.toLocaleString('ru-RU')+'% сил противника</span></div>'+
    '<button type="button" data-kr-copy="mdt" class="kr-mdt">'+icon('copy')+'Скопировать MDT</button></div>'+feedback+
    (row.slug==='temple-of-sethraliss'?'<p class="kr-hint" style="color:#ffdc99"><strong>Проверь пулы 3 и 10.</strong> Два противника из этого импорта отсутствуют на карте MDT. Без них маршрут даёт 690 из 687 очков.</p>':'')+
    '<div class="kr-credit">'+outbound('https://www.method.gg/guides/dungeons/'+row.slug,'Tactyks · Method')+outbound('https://wago.io/'+row.key,'Wago '+row.version)+
     '<details><summary>Как импортировать</summary><p>Скопируйте строку MDT. В игре введите <code>/mdt</code>, выберите «Импорт» (Import) в Mythic Dungeon Tools и вставьте строку. Перед стартом проверьте маршрут с группой.</p></details></div></div>'+
   '<div class="kr-source"><strong>Другие маршруты</strong>'+outbound('https://keystone.guru/routes/expansion/midnight/season/2','Keystone.guru')+'</div>'+
   '<ul class="kr-list">'+row.maps.map((entry,j)=>routeRow(row,entry,j)).join('')+'</ul>'+
   '<p class="kr-hint">Для импорта одного из этих маршрутов откройте карту и нажмите «Copy MDT string».</p></section>';
 }
 // Public Tactyks / Method PUG routes for in-game MDT import (Midnight S2).
 // Every string was compared byte for byte with the version linked in the
 // catalog, matched against its SHA-256 and decoded to validate the dungeon.
 // Look up by content digest to avoid sharing a stale build on catalog updates.
 // Keep copy synchronous with the click, including in browsers requiring a
 // recent user activation for clipboard access.
 const imports=Object.freeze({
  "42a194a1bfe5d270aa8ed05a308d4d761bcfef73080f6fcf31640784834f1b89":"!~MDT2~XZLPbtNAEMa1tmMn/ps2TdVKHHwECSTaiENuQIGoUoUi2qKKUzf2OLjd7BZ7XRKJQ3abVnDmDVIHcYUrl4rXQOIZuORUDihtCA3H/b75ZmZ/ms9BFoeHW2/3dtf37tx+9XQ95NDlfAcHvHeY+s3dhv8siYGGpAfHmGQwgqOMkPTjSB8UdFUzpG6YAlnvl6oVz7IdFwJGWBJFUQ2iKEdC0UXJGDh21Zo6E70OORJIP1FQ0ZDF0o1MDUZIaLp0XGOwVFlcMPuzWB2i6BMSqtLXpW0Z0nNnZhRFrRoMTamoN6bUYOgKdKN5HUbKadlzFaQKZPbtmTmpjqJcGRi6VlCFZgtlFqu3apArJ45tqdK0bPFvwtUPPYEWJFKqEv2N4LXJrHNVerZzgmYbXRM5V6XrOFIrzNEYlub2rEFeOEOKVlD1okCOtMw5CHnhrLyw6LheUSjOwCiW9DkMuS7Lnik0Z+C5i5U5HjmSeqEoNEcuVee45Ga/LFDlPyBxCgQCHjMq0GGQJQlQ3swIQWz62M5aBI6BoDdT4UlG28DoZthdydusdQABT+UQh6eXD8Mf5W/Lt35eXmSN0a/G8iM07q7u4Ixyv/Hgvs+ZP7krP+Z+ygjDdHyd2v963Bx+/3B5sV/+/e75iy9o3L23laX8unrtrr9OQ7/F0tSPKYekE6dpzOhdfwun/ErHdBwHCWAO4ePeeUhxB9rT64YEMOnE25wlnQS34XVAcJpuhl3rIIyjKA4ywnvLBIchoy8hmTReXdk4uiLUxAQ4h00asSHBGWcbEzWm7TGb88Ou9gc=",
  "6ebf080aa0c39212bd8575a6517f74ab2c11c4f7d8cc9c239ebf4a5cb3bc4229":"!~MDT2~hVbLb9xEGJcf63222/SRbimguVCKlIw8fo3NgVZNRSkqEKmPu7MeJ24ce+tHuxES2nGC4IBUuIDggETbhMKdA7f+AT1yQZw5gXgc9pQLmvE2Wi/qdg+7388z8/t93+/7bO/jfh54m++vfnDjcnJHv2Hc9DIyzLIbbj/b3kzB6s0r4O0kIJEXbpO7bpiTPTLIwzD94rFAJZFK0q4s1RR51B0tULHXowLpx2Gc+L6vE9/fF2lDol25kOvd3Xbr2MLCaLLOVh3yvUBrIm1K9JhMpe5uo6nUez1an+LQyb5YKDVpt9WsN2Ta6BbHTyzsNFuNQx6H+P6DY1PC/ppOfhCLdkcqTi3KRaupjOqjxqi7e/LU4umFot2ZSkEnj+Sie1TZFcSF471XRlPKDnksjqSRslOT5PqOUm83CkluUaFSgu8/UnYaSr1RKLVmUZMPzztrOtmvUUEpjnTqtNak9RYVDw+yoz9KI27b6DgVTlDhJBV6L496rz5jdxFLYq9NhU4hiEeosDjj7V67kMQOlY7uCKJ0mn1VrN1rF3KtQ+WjVD5N5Yqjjzq0dqSQxMVCEis2PjxFhWkTmJP7LMneGSr0XqJC7+xhEqV7QUpC0s+COKLKZj9PEhJlq3kYKvEEXM/XQnKXhMKdyYXLebRO4uiqN+x9tx6v3Sb9LL3/wPU+qR9c+Pdr9vlGGPvl5/WxG37qYR06/rJu6RB7WIUmizFEldiyIWKxA+3ncJ0bu+HnHtvA9mlQZec1FpvQqMaojG1oV2ON62ENas+JzTl1fEaQrUPdXzZsByKCbAQtf9lwNGjMAMxrMRwTmrMAs+wNx3qu0rlDJc6HoUaQrTL/DEeH9gzAdsmnTmSnAGZ1GzaG6vyasAUNf9nAKsQEYZ0ni3VOMQ0shyeELVb6LNBLMK9zTEmFqr9sWDa0CMKoPKVBdRZoEDNQGlYBJuuTge0X9ElDOm86siAmGlL5xGgqVGeAikvACvwfYNOomRDNrYkpsdHRDGgTDaESIEZRAarD+ZDNZSsA823IhNb8Puk2dwKpzHMdcyuZ+iwweTuRxcZjFvBt+EWzp5fdmChNTvHBrgKbdwPx1lQBL5DJavOeC7x47C/rps36pBpsqNidjWaB9uz5MX/CNJXfG4yvpNDZKXVCPgVKWcY3C2xWoG4ZPPOPDy6Gi+ivvz+8ePAk2//n9z9euyCMh8bKhhtEIIiyGOSDAUnAwO1vgnsbJAKDhNwN4jwFGYk8kqTATQjwiOu50bgk/Ej6c+mXS7cOnpDf3r3/5re/CuOh816QpkG0DjKSJC5I8q21kCQgiMAVw1wCCRmEbp944F6QbYArpg78OAH9OI+yQ9Z39J/Pt1a+PHiS/iQ5Z796KoyHb13L0wywVz1AS+WvDeIEIHWCkAnOc8oSGW+w1WtumoG1OE3daBz0E+JmxLu0/dCL3C2yPvlPQRLihlvB9SxOthJ3nWz0QzdNr3rD9m0v8P2gn4fZ9mLoel4c3SJJGsTRmd7KgL91Vt2QZBm5Gvnxg9DNs3iFXQ2i9XFcWfeG8n8=",
  "1297ef76e783751ea4356309beff48bd25652c17bb572d0c08a1606ade6e24a1":"!~MDT2~XZLLbtNAFIY1vl8Tp4XigpAMCy5SNyWCElZciyp1EVRAYoM0sY9TtxM7tcdtskGeoSld8wSobUJXPANbdrwCD9FVNyhpFNVdzv+f/5wzn86pn0fBNv3Ujd48Xnmx2uwEFHqUvsc+7W9nXvPDW281jSAOSB92MclhCN2ckOz7CHFJFrgii1yUJCbJDIGfkCQNw7AOYThE+05tripyXVOY7N6f2WOzAUPEFIGrmshkbV8RhcvhOgzRARI0XVQFLokiR4J0Kd6AMByhgWVXDFPYN3TLFLmiqgxpXJZmbcJWHU6uM3SDIfdeaXgdjvUDRRCRJBu8NLgBJwsMuTcHE9O9VYqF4cjk7or71GZqhWu6U9SYMgs3WnUYWkWFG2aVIedQ1XRFRoI0azBu8VMpbG5YlaJaOIembViVmlOtMXVahJfHS4wsXnUmJcXcFabH1xhyb18hOTIPFFGSVWQVdlHhSJhnUhmmOdAMSzctjkSboQqXxBLLE+urJCtVJteYXMZncVWzuSjMz1a84HeqFFbhFK7LkLvIkHuHIfcuK5OMMiDg0yiJmbnt52kKMW3mhJjJ9LGRtwjsAkE7U+F1HrchideCnvujnbS2wKcZO8LB4Pz5t3d/dv7ufT7//eXJL+df4aKz3rP1PKPe+Ba95SXvURx4rSTLvAd7Ed28kFe8KPT6Se7t4Zg+XPLWcUYnRTg+i/wUMIXgZf84iHEH2tODhxQw6UQbNEk7KW7Dpk9wlq0FPXMriMIw8nNC+wsEB0ESf4Q0i5J4Ueh2Jx9vYgKUwlocJkcE5zR5NVajuH2WlPygJ/0H",
  "d67ecce90b29248ec1272a41631c194dfb7441642687b320bf77f80540aa0509":"!~MDT2~XVLLbtNAFNWMHSd+0DzaQth5CVUXpBai2SGKQJGyiEhhwYqJ5zpxM/Gk9rhJdh6nZYPER4SkQnwFa9Z8A3xBFqgblIdCwmrmnnPPPTNn5qsb+7RLm4NO//x9f1B/SgUMhTgnrhh1I7vx9rX9KvQhoGwEV4TFMIN+zFj0eYYkwtc6UrCS5pAqEbic8dDzPAc8b4YkxqlqKOOMpqpSWZMLqgq3WGpKospcZlw+KT8pV7QdtQOT7AZwoAqeNzXSrGFK1Uo1fdPptRyYGhKZUrGkuuXgwC1OlMSQ2JK5vZ3ZVZgaqZoxJbZSxdjSLD0UzZTISvE/RbXlwCS/dZpF77RwjZGiFj8irKgZrbShSWVpbkjdktnCWDcyxZv7pb0H+ZLEO/FMC2k2V/x0aFr39gsH2Zxu7G95rDJKlERNDiQ6/C8cPwIGrvB5IHHXjcMQAtGIGcN8XTTjFoMrYOhyDbyMgzbwoEaH5aM2b12AKyI5IfTm7vmHNz/1o9/f7r4nRvfPj+QXmg9P63Ek7MUj25Xj1XpqPxr4orMqnj22eWifBNRu8Sg6tuskEsstCea+GwIRQF+MvtCA9KC9/kcQAmE9vyl42AtJGzouI1FUo0Pzgvqe57sxE6M8I5Ty4B2Ekc+Dh+Wz/vLaDcJACKgFHp8wEgt+tkD9oD3nOzwdqn8B",
  "43d41b3142828a904226985259bf0d9ff1e9353469f78208da885510374ada1a":"!~MDT2~VVI7b9NgFJU/vx9J2zQtrgDJP4ClZEDZeKlQqUOlUkC8JMe+Dm6/2MX+XJLtXlctAwO/oAyhjUAIBAM7vwR29k5dkNsoSrbvcc8595x7PwdFHO4+zR4GT2693YZBEQroC/HID8RgN/c2tx94a1kMScgHsO/zAkawV3CefxjpZBglk80DJslWyWSbVAhSnmZRFLUgin5IyFBGBVVSNNTJNEgyS9uySHGwhgu4jK6LY0gFaMOpTnWjVDWLVJu0KbYWnDC0St2wSZ8g2hBFI4YqaTrNGWSYB+4196p7fYKLOi0YNkia0mjBV4ncFXbovnSfu6/cZ+4LuXRshVSVrKrLeYNMEy2cEm/DSY2kOklzM1RRNNJpwSDLPFxsNJeWLTIdUia4dqcFpwyN0rEtspxJOJWZKDo1cJ6kJklLE05/tRL7IpWmwd4ZpmU7tbqM+oHCZBsdkht4ZVJ7mfA3mZhKso4GVi3bJDvEaljHOVycDfandMQUVdZ0dsRkRdX0y7kwrZSZjdU4KtA8NnARm7iEM9EPF6Z8V6HHOXAIRJwmVNsNiiyDRGwWnNfS8WWr6HDYBy7tQQK9wZ08j7tJDxKR45txyf0i6UKarId9d9hNOzsQiJyGfnh4fnvt1+rxx+bx+e/su/r33/s/0lnf2yhy4VWL563e8G4moddJ8/yGt+Hn4uLoJ2dxkIEvILw7+BQmfg+64x2GDHzei7dEmvUyvwuvA+7n+XrYt3fCOIrioOBisMz9MEyTx5DlcZqssGLvwvCmz0EIWE+idMj9QqT3qtc46Z6lM/9hX/kP",
  "c516a7e5277c29d218fb2a2e69a4538e851c5e6cff704d0884fb10dede4f2ef3":"!~MDT2~rZRPaBxVHMf7m7+b3SSbpo19Na3ZpNpWTYQapKQgxj8oiQVTklYoKMzO/N7sNLNv0pk3cbcizG+SgF5ECPQST8k2iVS8WFEvUj14qHjwpFK9FyketBEhoDLbmOx69ja8z3vf7/f3fcP7wK463lqFh4iVwHfAK6Mbe74nXBD/Lk4GnkDnnh17zuzLF0+705fPl89dOelIrEk5Y9myPhuVps6/VHox9FA4fh3nLT/GTZyLfT9aXgfKKZRTSdEop6eKinbgByHnfBQ5X4f0EGMK7VfJ1EjV0878Ds/oGK4D9SlpV7dKhpbopLccHsU19hABGyDYPTKGnG8AdamkGwQmQY6ADe1u4JyXR/GakuY7OgjyBD1Ji9sobgD1qolBiklqjlQ2REqL4RhuGGSaZObIKBB0NqW1FgHONyExyDBJy6WaXkg6SWdDtDfxWHk0m+iAmepGjsxCapidZOwqZBqbXQQHCfpSUB4gOETASgTs8d0RrFNZlPXuVINiqkFPmtcPELD+tqScN7pJKaaG3rOoKSq0VdpghwnYEQI22FLM/T77Cdij/+mzwRgBO0rARlJQ2prMkMKOksJGUk1tq7Kxnwx2bBEUTWWPva0bZq4zX+hoa/MjSJRES/SkI8knvQTsYQL2CAE7noLCThCwk4sqKBobJmhr2ZWIVU+497wIfbSlFwgyZu04DFHIqdj3jdnQ4/IVziOUUcNIco0H9ymxc82qbY8nU08MfL7ylVXfvvnmUnHfqwv9lSgu+ziPvjJrB0LcF4xojUdBHNoIXFqhi1IJ9uiEcLAGfiWo4vTOYcgsflzNLOTwma3Tr9/NLKzaU+9f/eN6xm432fxVPDOjLWcs+ivsPX5jJWM/NVny3dK3H1//ImNXbnS89dkvR/JJoTX63J0VefeHZvS/n37Ge+/C/x998MQnt+8sZhb2u6/92je/sBf9jWMDy9+Mf92M/v07Mx8O3mqJ/rt367efeTP6gkyTPyeDnfvYNZlDgdX6s1HkuaKKQkbJ5Z0tL8TCxUBMOLWDblC+hLaMaNVylrbHF/3VysVzk9s3k0+/jMaKRdiqjZyNI1nK3pbSqeHSk8IplYMoGi6dtSLZ/Cx5QmJY9aLIC4Qltjw7REui81x9zRFWFd2dNwtDtPyqNy2DsBpaLlZs34qiCadWuOR4nHt27Mt6j285TiAuYJipHVbm5po/4pTlo5Q4IXiw6luxDJ7PVj3hbgVt3Klp/wA=",
  "dab4abeb1a1e8c8124a9a59853afce8c34f75aa96c14bcc1d29ce17e36353a29":"!~MDT2~XZTNbxtFGMY767XznearzSZNy/ARpRIR0FqkBKkkUFqUKqKRCi1HZndm1hOPZ5zd2WRd9ZCxUpHAAdETHMLBdqnUMxIS9JBTQvMHJIrggIRUBBekEAcVC4R2k7Z2b6v3N8/7PO+rmb3n5DArZ6hHSEZyDJhN3IBxJlwgHhcvSyYI3nMChrMYT+fHPspmx1+fxoqESn2AHFXI+nDmw/fgJY8RgXmBzCMekLskH3Du3y6DYsI0llNNwDCbkwniSC49SmmaUFpJaNPUILnU1JwChySqj5OKcauzpbW9zdRGspg061RpUkrpp4fHCaXlTg2OPqlRSu00+aZFg9YlYJiJtsX2xY7Fuu5pUmnToF2DjjpN1KncpEGzrg9Caamr7tC4nSaVbg2swZVUNE5LMtFkDReB8UQST9WtDWtwubOru7WtveOoNVw0H4+NzkRO5R4NrFMN5pTe6S0Co69omMeKSdMa0Y37uNOrE8eKRqq/mExZI9poWEilT4PjGvTXB4n2ctc6oYE1pIF1UgPrBQ2sFzWwXnpmUxWwaFkaWM83WKZJxRrQwHpOAws+sydXEZJjwq0yn3DiKCaF7sk6gecRoWYCznuyHqPqCqU+Uf7KfmnwiBHslFBYm1xonR2eeTSHCrW1QqXv9Nrn30Xs55jN76/f8JYmI5ZfXt8d/1vslyOKD5TN1rlfVp2Y7vDRzcpnEfspZje3ht7fvX8uYjc+dkN1bfNp14XU+mv9N1djx8zGr2tdEw153mT/TFSNmC71jc1/caouz1/Hy5tXVmLHH873ZieCA+VBnrDrjVe+Xz0SUfdE8uGlxIM6z/OP/nzw+0bEwn9rL580X6237Ju9aAzFgfKXe99+eH2vTti6/tXeRhALv/3xdG37tjxc69XA5mSecDB3WHg3EC6RYgqH3a60Z4mj/GIJ4Vu1yU9GdrczW/dra3NbOxe//PotUA3hdOArGD1IeHYUnhUY2tL3RyFHvoo/kageiJfGtn8b2MrX1haI/V/4x6egGl6/gATEHnIPGpyBTCgJVYZAT8ocRAJDR+ZsJghcYCoTEz+PFgTBUHnIz0AqPYigTZQiHrS5lJgHvkKiyhyPIEXwO4UyFihH3MP/CfEI4jl2VUkv5yGXZByOfH8Kh22zmFHKnICrQudsDrOLAtmc4D2OMJbiGvF8JsWAkc/HF3YG8ch0SlBZ4ihQ8kJUja6ubOA4NP8H",
  "5cc8733a9034f1a26cb8ce6deae8bc8a67d2eaed4271fecfefe4371cc58f8d1b":"!~MDT2~XVNNT1NBFHXeR2mhLW0hcEEjoyAq4gewatwYMRgiCyJodGOcvnenPDq8gffmQXHFTGNMiAv/gnwU3foDDIn/xn1XbEyxIZTV3HvunHNmTmZ+eEng12be70RLW++C2torX2FdqVXmqd1aTJffvKQLUYChL3Zxm4kEj3EzESL+9pM0srm8ZbI5Z89t5Av9KZ3r2UtrUtxDTwoZcc7nkPODjCYdoN2W8Zg0iGVbDWJbdrtyGjaxLlHmsGkZx3WM4/ZpktUkd0mgjJw3iXFc2zhuXpN+TQoXY855ZQ4PYUQTuNnlOofNlHaKbbuSJgOaDF4xLeNRydjWgHGtwUa2t+8Sl/NmWjtF47gl47gD2hlsZHrSF9zyueWoJnDDXEi2b8F50zK9Gduke4qmUBzSNoBJuZ0dbKZte0J02tapou4v6fyQJgDGIl3xnRDdY+mU2z5BLlvS6eF9mIBJoHAPbsFtGIe7cAfGuhJuurovpbNFnS/p3PA+3IdpeAhTMAsP4Ak8ghl43JX3MTGZ3pLuH9IWgLGdrrSP4LomMKYJ0CtBBzEK9FQgQ12oeUkUYaiWEyEKstOsJBWB2yjIVgd4kYRVlOGiX4fDqqyso6dic8D8z2fPPv5Zff2bXzs7/ZT7uzLx6ztp1Z/Oz1NGKxHbERjRgNMQ0UefKkkj9BMPqVpD6q2x0EPKaC3warQqMaaScxa2/usGs6Nfv0yenp3ufRg5WshMkFZ9aimJFW2/Yjoz/X8tUxnR2dCnFRnH03SJxeq8ZGEr8CJkCv3nu4d+yDaw2vkaGCETG8GKktFGxKq45gkWx4t+vW/dDzgPvESoXRgXzPdl+BajOJDhiLW5eZ7gMhOoFC6GXB4Ilig530aDsNqSXXO/7vwD"
 });
 // A slower request cannot overwrite a more recent selection.
 let request=0;
 document.addEventListener('click',async event=>{
  const button=event.target.closest?.('[data-kr-copy]');
  const container=button?.closest('[data-atlas-route]');
  if(!container)return;
  const row=catalog[+container.dataset.atlasRoute];
  const type=button.dataset.krCopy, mdt=type==='mdt';
  if(!row||(!mdt&&!row.maps[+type]))return;
  const id=++request;
  const active=()=>id===request&&button.isConnected;
  const feedback=button.closest('.kr-item,.kr-feature').querySelector('.kr-feedback');
  container.querySelectorAll('.kr-feedback').forEach(el=>{el.textContent=''});
  let text;
  button.disabled=true;
  try{
   text=mdt?imports[row.sha256]:mapURL(row,+type);
   if(!text)throw Error('Missing MDT version');
   if(!active())return;
   await navigator.clipboard.writeText(text);
   if(active())feedback.textContent=mdt?'Строка скопирована. Вставьте её в Mythic Dungeon Tools → Импорт.':'Ссылка на карту скопирована.';
  }catch{
   if(!active())return;
   if(!text){
    feedback.textContent='Не удалось проверить строку MDT. Откройте Wago по ссылке ниже и нажмите «Copy Import String».';
    return;
   }
   feedback.textContent=mdt?'Скопируйте выделенную строку вручную.':'Скопируйте выделенную ссылку вручную.';
   const field=document.createElement('textarea');
   field.value=text;field.readOnly=true;field.rows=2;
   field.setAttribute('aria-label',mdt?'Строка импорта MDT':'Ссылка на карту');
   feedback.appendChild(field);field.focus();field.select();
  }finally{button.disabled=false}
 });
 window.AtlasRoutes=Object.freeze({render,catalog});
})();
