const initial = { trials:{}, pieces:[], items:[], coins:0, hints:0 };
export const keyFor = uid=>'vietverse.expedition.1.'+(uid || 'guest');
export function loadSave(key){
  try {return {...initial,...JSON.parse(localStorage.getItem(key))};}catch{return {...initial};}
}
// Serialize read-modify-write across tabs where Web Locks is available.
export async function commit(key, change){
  const write=()=>{
    const next=change(loadSave(key));
    localStorage.setItem(key,JSON.stringify(next));return next;
  };
  return navigator.locks ? navigator.locks.request(key,write) : write();
}

