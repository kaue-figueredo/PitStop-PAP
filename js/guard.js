
function getStoredUser(){
  try{
    const raw = localStorage.getItem('pitstop_user');
    return raw ? JSON.parse(raw) : null;
  }catch{
    return null;
  }
}

function getAuthToken(){
  try{
    return localStorage.getItem('pitstop_token') || null;
  }catch{
    return null;
  }
}

function isLoggedIn(){
  return !!getStoredUser();
}

function requireLogin(redirectTo){
  if(!isLoggedIn()){
    const url = new URL('login.html', window.location.href);
    if(redirectTo) url.searchParams.set('redirect', redirectTo);
    window.location.href = url.toString();
    return false;
  }
  return true;
}

function requireLoginAnd(fn, redirectTo){
  return function(...args){
    if(!requireLogin(redirectTo)) return;
    fn.apply(null, args);
  };
}
