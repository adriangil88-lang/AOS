'use strict';
const {Game}=require('./game.js');const P=Game.prototype;
// Bus de eventos para habilidades manuales: g.on('destroyed',fn) ; g.emit('destroyed',{unit,src})
// prio: menor = antes (por defecto 0; a igual prioridad, por orden de registro). El inicio de ronda del reglamento exige: twist (−2) → robo de tácticas (−1) → habilidades «Start of Battle Round» (0).
P.on=function(ev,fn,prio){fn._p=prio||0;if(this._curOwner!==undefined)fn._o=this._curOwner;const a=((this._h=this._h||{})[ev]||[]).slice();let i=a.length;while(i>0&&a[i-1]._p>fn._p)i--;a.splice(i,0,fn);this._h[ev]=a;};
P.emit=function(ev,data){let hs=(this._h&&this._h[ev])||[];
 // Core 12.0, paso 3: las habilidades de inicio de ronda las usa primero el jugador activo (el del primer turno) y después su rival.
 if(ev==='startRound'&&this.firstPlayer!==null&&this.firstPlayer!==undefined&&hs.some(f=>f._o!==undefined)){const r=f=>f._p*10+(f._o===undefined?0:(f._o===this.firstPlayer?0:1));hs=hs.map((f,i)=>[f,i]).sort((x,y)=>r(x[0])-r(y[0])||x[1]-y[1]).map(x=>x[0]);}
 this._inH=(this._inH||0)+1;try{for(const fn of hs)fn(this,data);}finally{this._inH--;}};
const od=P.destroy;P.destroy=function(u,src){od.call(this,u,src);this.emit('destroyed',{unit:u,src});};
module.exports={};
