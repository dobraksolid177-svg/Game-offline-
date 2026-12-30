const KEY='skybound-v1';
export const fresh=()=>({x:-40,z:6,coins:0,xp:0,crystals:0,got:[],step:0,side:false,ach:[],skin:0,music:.3,sfx:.6,quality:'low',fps:30});
export function load(){try{const d=JSON.parse(localStorage.getItem(KEY));return d&&{...fresh(),...d}}catch{return null}}
export function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
