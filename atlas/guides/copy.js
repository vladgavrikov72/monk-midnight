document.addEventListener('click',async e=>{
 const button=e.target.closest('.copy-code')
 if(!button)return
 const field=button.previousElementSibling
 try{await navigator.clipboard.writeText(field.value);button.textContent='Скопировано';window.atlasGoal?.('build_copy')}
 catch{field.select();button.textContent='Код выделен · скопируй вручную'}
})