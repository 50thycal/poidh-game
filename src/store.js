// localStorage wrapper (safe when storage is blocked)
const K = 'porug.best';
export const getBest = () => { try { return +localStorage.getItem(K) || 0; } catch (e) { return 0; } };
export const setBest = (v) => { try { localStorage.setItem(K, String(v)); } catch (e) { /* ignore */ } };
export const getMute = () => { try { return localStorage.getItem('porug.mute') === '1'; } catch (e) { return false; } };
export const setMute = (m) => { try { localStorage.setItem('porug.mute', m ? '1' : '0'); } catch (e) { /* ignore */ } };
export const getTutSeen = () => { try { return localStorage.getItem('porug.tut') === '1'; } catch (e) { return false; } };
export const setTutSeen = () => { try { localStorage.setItem('porug.tut', '1'); } catch (e) { /* ignore */ } };
