// RNG determinista (mulberry32) para partidas reproducibles y auditoría
class RNG{constructor(seed=1){this.s=seed>>>0;}
 next(){let t=this.s+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
 d6(){return 1+Math.floor(this.next()*6);}
 d3(){return Math.ceil(this.d6()/2);}
 nd6(n){let s=0;for(let i=0;i<n;i++)s+=this.d6();return s;}
 // evalúa expresiones de dados: "D6","2D6","D3","D6+4","3D6","D3+3","5","-"
 expr(e){if(typeof e==='number')return e;e=String(e).trim();if(e==='-'||e==='')return 0;
  let m=e.match(/^(\d*)D(6|3)(?:\+(\d+))?$/i);
  if(m){const n=m[1]?+m[1]:1;let s=0;for(let i=0;i<n;i++)s+=m[2]==='6'?this.d6():this.d3();return s+(m[3]?+m[3]:0);}
  return parseInt(e,10)||0;}}
module.exports={RNG};
