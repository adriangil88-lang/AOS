# ORÁCULO 34 — PRUEBA VISUAL en navegador real (Chromium headless, tamaños de iPhone): ventanas emergentes dentro de la pantalla, legibles, desplazables, arrastrables
# y con el botón de continuar alcanzable; dados que terminan mostrando su valor; menú sin desbordes; sin errores de consola.
# Método: se sirve ui/ por HTTP, se arranca la app, se sustituye AOS.playHuman por una galería de peticiones con las FORMAS REALES del protocolo (note table/dice/table2/auto,
# yn, list, units, casualty, tap) en versión extrema (muchos dados, textos largos, listas largas) y se mide lo que pinta la app (showPop/doNote/step reales).
import sys,json,threading,http.server,socketserver,os,functools
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ui')
V=[];LIM=['No se mide en dispositivo real (iPhone 14 Pro): gestos táctiles, rendimiento 3D, teclado ni safe-area reales; solo Chromium headless con tamaño y toque emulados.',
 'Las peticiones son una galería sintética con las formas reales del protocolo (oráculo 30 valida el protocolo en partidas reales), no una partida jugada hasta el final.',
 'No se evalúa el dibujo 3D del mapa ni el contraste de color; solo geometría y legibilidad mínima (fuente ≥ 12 px, botones ≥ 32 px de alto).',
 'La petición «tap» (tocar el mapa) solo se comprueba que muestre el texto de ayuda dentro de pantalla.']
def viol(r,m):
    if len(V)<200:V.append(f'{r}: {m}')
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
    class Q(h.func):
        def log_message(s,*a):pass
    s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=s.serve_forever,daemon=True).start();return s
def dados(n,k,o=0):return [{'o':o,'k':k,'n':1,'v':1+(i*5+k.__len__())%6,'vals':None} for i in range(n)]
LARGO='Un nombre de unidad o habilidad especialmente largo que ocupa varias líneas en un móvil pequeño, con detalles'
def galeria():
    G=[]
    G.append(('table',{'type':'note','kind':'table','data':{'att':'Wildercorps Hunters '+LARGO[:40],'tgt':'Arkanaut Admiral','w':'Hunting Crossbow','models':10,'A':'2','hit':4,'hitMod':-1,'hitCov':{'n':3,'mod':-1},'wound':4,'woundMod':1,'save':3,'rend':2,'ward':5,'dmg':'D3+1'}}))
    G.append(('dice 60',{'type':'note','kind':'dice','data':{'att':'Atacantes '+LARGO[:30],'tgt':'Objetivo '+LARGO[:30],'w':'x','rec':dados(24,'hit')+dados(18,'wound')+dados(14,'save',1)+dados(6,'ward',1)}}))
    G.append(('dice 1',{'type':'note','kind':'dice','data':{'att':'Habilidad','tgt':'','w':'x','rec':dados(1,'Regeneración')}}))
    G.append(('table2',{'type':'note','kind':'table2','data':{'title':'Conjuro '+LARGO[:50],'rows':[[f'Resultado {i} '+LARGO[:25],'efecto '+LARGO[:35]] for i in range(14)]}}))
    G.append(('auto largo',{'type':'note','kind':'auto','data':{'text':'Efecto automático: '+LARGO*3}}))
    G.append(('yn largo',{'type':'yn','text':'¿Usar '+LARGO*2+'?'}))
    G.append(('list 16',{'type':'list','text':'Elige objetivo '+LARGO,'items':[f'{i}. '+LARGO for i in range(16)],'units':[None]*16}))
    G.append(('list 3',{'type':'list','text':'Elige','items':['A','B','C'],'units':[None]*3}))
    G.append(('units',{'type':'units','text':'Elige hasta 3 unidades','items':[f'Unidad {i} '+LARGO[:40] for i in range(12)],'units':[None]*12,'n':3,'optional':True}))
    return G
def medir(page,w,h,nombre,selftest):
    ctx=f'{w}x{h} «{nombre}»'
    r=page.evaluate("""()=>{const p=document.getElementById('pop');if(!p||getComputedStyle(p).display==='none')return null;const R=p.getBoundingClientRect(),b=p.querySelector('.bd');
      const bt=[...p.querySelectorAll('button')].map(x=>{const q=x.getBoundingClientRect();return{t:(x.textContent||'').slice(0,20),h:q.height,w:q.width,dis:x.disabled}});
      const fs=Math.min(...[...p.querySelectorAll('.bd, .bd *')].filter(e=>e.children.length===0&&e.textContent.trim()).map(e=>parseFloat(getComputedStyle(e).fontSize)),99);
      return{l:R.left,t:R.top,r:R.right,b:R.bottom,sh:p.scrollHeight,ch:p.clientHeight,ov:getComputedStyle(p).overflowY,bt,fs,W:innerWidth,H:innerHeight,dw:document.documentElement.scrollWidth}}""")
    if r is None:viol('POPUP AUSENTE',f'{ctx}: no se pintó ventana');return
    if r['l']<-0.5 or r['t']<-0.5 or r['r']>r['W']+0.5 or r['b']>r['H']+0.5:viol('FUERA DE PANTALLA',f"{ctx}: ventana ({r['l']:.0f},{r['t']:.0f})-({r['r']:.0f},{r['b']:.0f}) en {r['W']}x{r['H']}")
    if r['sh']>r['ch']+1 and r['ov'] not in('auto','scroll'):viol('SIN SCROLL',f"{ctx}: contenido {r['sh']}>{r['ch']} y overflow {r['ov']}")
    if r['fs']<12:viol('TEXTO PEQUEÑO',f"{ctx}: fuente {r['fs']}px")
    for b in r['bt']:
        if b['h']<32:viol('BOTÓN PEQUEÑO',f"{ctx}: «{b['t']}» alto {b['h']:.0f}px")
    if r['dw']>r['W']+1:viol('DESBORDE HORIZONTAL',f"{ctx}: scrollWidth {r['dw']}>{r['W']}")
    # botón de continuar alcanzable: desplazar al último botón y comprobar que queda dentro de la ventana y de la pantalla
    ok=page.evaluate("""()=>{const p=document.getElementById('pop');const bs=[...p.querySelectorAll('button')];if(!bs.length)return null;const x=bs[bs.length-1];x.scrollIntoView({block:'nearest'});const q=x.getBoundingClientRect(),P=p.getBoundingClientRect();return q.top>=P.top-1&&q.bottom<=P.bottom+1&&q.top>=0&&q.bottom<=innerHeight}""")
    if ok is False:viol('BOTÓN INALCANZABLE',f'{ctx}: el último botón no queda visible tras desplazar')
    # arrastre
    p0=page.evaluate("()=>{const r=document.querySelector('#pop .hd').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}")
    page.mouse.move(p0[0],p0[1]);page.mouse.down();page.mouse.move(p0[0]-30,p0[1]+25,steps=4);page.mouse.up()
    a=page.evaluate("()=>{const r=document.getElementById('pop').getBoundingClientRect();return[r.left,r.top]}")
    mov=abs(a[0]-r['l'])>5 or abs(a[1]-r['t'])>5
    if not mov:viol('NO ARRASTRABLE',f'{ctx}: la ventana no se movió al arrastrar la cabecera')
    # arrastre extremo: no debe poder perderse fuera de pantalla (la cabecera debe seguir al alcance)
    p1=page.evaluate("()=>{const r=document.querySelector('#pop .hd').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}")
    page.mouse.move(p1[0],p1[1]);page.mouse.down();page.mouse.move(p1[0]+2000,p1[1]+2000,steps=4);page.mouse.up()
    hd=page.evaluate("()=>{const r=document.querySelector('#pop .hd').getBoundingClientRect();return[r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]}")
    if hd[0]>=hd[4]-10 or hd[1]>=hd[5]-10 or hd[2]<=10 or hd[3]<=10:viol('VENTANA PERDIDA',f'{ctx}: tras arrastrar al extremo la cabecera queda fuera de pantalla {hd}')
    # dados: al acabar la animación muestran su valor
    page.wait_for_timeout(1400)
    d=page.evaluate("()=>[...document.querySelectorAll('#pop .die')].map(e=>[e.textContent,e.dataset.v,e.classList.contains('rolling')])")
    for t,v,rl in d:
        if rl or t!=v:viol('DADO SIN RESOLVER',f'{ctx}: dado muestra «{t}» (valor {v}, rolling={rl})');break
def main():
    selftest='--selftest' in sys.argv
    srv=serve();port=srv.server_address[1];errs=[]
    with sync_playwright() as p:
        br=p.chromium.launch()
        for (w,h) in [(390,844),(844,390),(320,568)]:
            c=br.new_context(viewport={'width':w,'height':h},has_touch=False,device_scale_factor=2);page=c.new_page()
            page.on('pageerror',lambda e:errs.append(('pageerror',str(e)[:200])));page.on('console',lambda m:errs.append(('console',m.text[:200])) if m.type=='error' else None)
            page.goto(f'http://127.0.0.1:{port}/index.html',wait_until='load');page.wait_for_timeout(1500)
            if selftest:
                page.add_style_tag(content=MUT)
            # menú
            m=page.evaluate("()=>{const s=document.getElementById('start');const r=s.getBoundingClientRect();return{ok:r.width>0,vis:r.bottom<=innerHeight+400,dw:document.documentElement.scrollWidth,W:innerWidth,cover:!!document.getElementById('cover'),h:r.height}}")
            if not m['ok']:viol('MENÚ',f'{w}x{h}: botón empezar sin tamaño')
            if m['dw']>m['W']+1:viol('MENÚ DESBORDE',f"{w}x{h}: scrollWidth {m['dw']}>{m['W']}")
            if m['h']<40:viol('MENÚ BOTÓN',f"{w}x{h}: botón empezar alto {m['h']}")
            # arranque real y luego sustitución de la API por la galería
            page.evaluate("""(G)=>{window.__real=AOS.playHuman;window.__G=G;window.__snap=null;AOS.playHuman=function(o,ans){const k=ans.length;if(!window.__snap){const r=window.__real(o,ans);if(r&&r.snap)window.__snap=r.snap;return r;}const g=window.__G[k];if(!g)return{done:true,vp:[0,0],winner:-1,frames:[],log:[]};return{need:Object.assign({slot:k},g[1]),snap:window.__snap,log:[]};};}""",[[g[0],g[1]] for g in galeria()])
            try:
                page.evaluate("document.getElementById('start').click()")
                page.wait_for_function("window.__snap!=null",timeout=120000)
            except Exception as e:
                viol('ARRANQUE',f'{w}x{h}: no se obtuvo la primera petición real ({str(e)[:80]})');c.close();continue
            # se responde la primera real con un no-op: la galería arranca cuando answers.length>=1 -> forzamos indice 0 reiniciando H
            page.evaluate("()=>{try{H.answers.length=0;}catch(e){}}")
            for i,(nombre,_) in enumerate(galeria()):
                page.evaluate("()=>{try{H.answers.length=%d;}catch(e){}step();}"%i)
                page.wait_for_timeout(400)
                medir(page,w,h,nombre,selftest)
            c.close()
        br.close()
    for k,t in errs:
        if 'favicon' in t or 'Failed to load resource' in t and '404' in t:continue
        viol('CONSOLA',f'{k}: {t}')
    print(f'Oráculo 34: galería de {len(galeria())} ventanas × 3 tamaños (390x844, 844x390, 320x568); {len(V)} violaciones')
    print('Límites:');[print(f' {i+1}. {l}') for i,l in enumerate(LIM)]
    if selftest:return
    if V:
        print('VIOLACIONES:');[print('  '+v) for v in V[:60]];sys.exit(1)
    print('Sin violaciones.')
MUT=''
if __name__=='__main__':
    if '--selftest' in sys.argv:
        res=[]
        for nombre,css,cls in [('ventana más alta que la pantalla','#pop{max-height:300vh!important;overflow:visible!important}','FUERA DE PANTALLA|SIN SCROLL'),('cabecera sin arrastre','#pop .hd{pointer-events:none!important}','NO ARRASTRABLE'),('fuente diminuta','#pop .bd{font-size:8px!important}#pop .bd *{font-size:8px!important}','TEXTO PEQUEÑO'),('botones minúsculos','#pop button{height:10px!important;padding:0!important;min-height:0!important}','BOTÓN PEQUEÑO')]:
            V.clear();MUT=css
            try:main()
            except SystemExit:pass
            hit=any(re.search(cls,v) for v in V) if (re:=__import__('re')) else False
            res.append((nombre,hit))
        V.clear();MUT=''
        ok=True
        for n,d in res:
            print(('✔ ' if d else '✘ ')+n+' detectado')
            ok&=d
        print('Autoprueba OK' if ok else 'Autoprueba FALLA');sys.exit(0 if ok else 1)
    main()
