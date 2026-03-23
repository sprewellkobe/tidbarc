// App initialization & tab switching
function switchTab(idx){
  document.querySelectorAll('.tab-btn').forEach((b,i)=>b.classList.toggle('active',i===idx));
  document.querySelectorAll('.tab-content').forEach((c,i)=>c.classList.toggle('active',i===idx));
}

// Initialize all tabs
document.addEventListener('DOMContentLoaded',()=>{
  initTab1();
  initTab2();
  initTab3();
});
