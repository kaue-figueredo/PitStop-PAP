
const CART_KEY = 'pitstop_cart';
function getCart(){ try {return JSON.parse(localStorage.getItem(CART_KEY)||'[]');} catch {return [];} }
function saveCart(items){ localStorage.setItem(CART_KEY, JSON.stringify(items)); updateCartCount(); }
function addToCart(item){ const items=getCart(); const i=items.findIndex(x=>x.slug===item.slug); if(i>=0){items[i].qty+=(item.qty||1);} else {items.push({slug:item.slug,title:item.title,price:item.price||0,qty:item.qty||1});} saveCart(items); }
function removeFromCart(slug){ saveCart(getCart().filter(i=>i.slug!==slug)); }
function setQty(slug, qty){ const items=getCart(); const i=items.findIndex(x=>x.slug===slug); if(i>=0){ items[i].qty=Math.max(1, qty|0); saveCart(items);} }
function updateCartCount(){ const el=document.getElementById('cartCount'); if(!el) return; const total=getCart().reduce((a,b)=>a+(b.qty||1),0); el.textContent=total; }
document.addEventListener('DOMContentLoaded', updateCartCount);
