
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-requires-login="true"]').forEach(el => {
    el.addEventListener('click', (e) => {
      if(!isLoggedIn()){
        e.preventDefault();
        const target = el.getAttribute('href') || window.location.pathname.split('/').pop();
        requireLogin(target);
      }
    });
  });
});
