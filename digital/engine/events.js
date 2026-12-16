'use strict';
const {Game}=require('./game.js');const P=Game.prototype;
// Bus de eventos para habilidades manuales: g.on('destroyed',fn) ; g.emit('destroyed',{unit,src})
P.on=function(ev,fn){(this._h=this._h||{})[ev]=(this._h[ev]||[]).concat([fn]);};
P.emit=function(ev,data){for(const fn of (this._h&&this._h[ev])||[])fn(this,data);};
const od=P.destroy;P.destroy=function(u,src){od.call(this,u,src);this.emit('destroyed',{unit:u,src});};
module.exports={};
