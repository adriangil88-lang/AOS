#!/usr/bin/env python3
"""Analizador INDEPENDIENTE de los PDF oficiales de Spearhead (Warhammer Community).
No usa nada del motor ni de data/*.json. Entrada: PDF. Salida (parse_pdf): composicion, reglas de ejercito
(battle traits, regimiento, mejoras) y warscrolls (stats, keywords, armas, habilidades con su tiempo).
La GEOMETRIA decide a que habilidad pertenece cada tiempo: la cabecera de tiempo es una linea Minion-Bold
situada justo encima del nombre de la habilidad y casi en la misma columna. Todos los umbrales son
RELATIVOS al tamano de letra del nombre (los PDF antiguos y los nuevos usan fuentes y escalas distintas)."""
import fitz, json, re, sys, os, unicodedata

NAME_RE = re.compile(r"^([A-ZÀ-Ý0-9'’\-,!?\.&/ ]{3,}):\s*(.*)$")
SECTION = ('MELEE', 'RANGED', 'ENHANCEMENTS', 'REGIMENT', 'BATTLE', 'KEYWORDS')

def page_lines(p):
    out = []
    for b in p.get_text('dict')['blocks']:
        if b['type'] != 0: continue
        for l in b['lines']:
            t = ''.join(s['text'] for s in l['spans']).replace('\t', ' ').replace('\xa0', ' ').replace('ﬀ','ff').replace('ﬁ','fi').replace('ﬂ','fl').replace('ﬃ','ffi').replace('ﬄ','ffl').strip()
            if not t: continue
            sp = l['spans'][0]
            out.append(dict(t=t, x0=l['bbox'][0], y0=l['bbox'][1], x1=l['bbox'][2], y1=l['bbox'][3],
                            size=round(sp['size'], 1), font=sp['font']))
    # lineas duplicadas (sombras/capas): misma cadena casi en la misma posicion
    ded = []
    for l in out:
        if any(d['t'] == l['t'] and abs(d['x0'] - l['x0']) < 1.5 and abs(d['y0'] - l['y0']) < 1.5 for d in ded): continue
        ded.append(l)
    return ded

def is_body(l): return 'Minion' in l['font']
def is_head(l): return not is_body(l) and 'Wingdings' not in l['font'] and 'Symbol' not in l['font']
def is_bold(l): return 'Bold' in l['font']
def is_ital(l): return re.search(r'(It|Italic)$', l['font'].split('-')[-1]) is not None
TIME_RE = re.compile(r'^(Passive|Once Per (Turn|Battle)|Any |Start of|End of|Your |Enemy |Reaction|Deployment|Before |After |Once )')
def is_timing(l): return is_body(l) and is_bold(l) and TIME_RE.match(l['t']) is not None and not re.match(r'^(Effect|Declare)', l['t'])

def collect_abilities(lines, name_min=5.2, name_max=10.8):
    starts = []
    for i, l in enumerate(lines):
        if is_head(l) and name_min <= l['size'] <= name_max:
            m = NAME_RE.match(l['t'])
            if m and not l['t'].startswith(SECTION) and 'WARSCROLL' not in l['t']:
                starts.append(i)
    abil = []
    for i in starts:
        l = lines[i]; s = l['size']
        name = NAME_RE.match(l['t']).group(1).strip()
        top = l
        for pv in lines:
            if is_head(pv) and pv is not l and abs(pv['x0'] - l['x0']) <= 2.5 and 0.5 * s <= l['y0'] - pv['y0'] <= 1.7 * s and ':' not in pv['t'] \
               and re.match(r"^[A-ZÀ-Ý0-9'’\-,!?\.&/ ]{3,}$", pv['t']) and abs(pv['size'] - s) < .35 and not pv['t'].startswith(SECTION) and pv['t'] not in ('SAVE', 'CONTROL', 'MOVE', 'HEALTH', 'KEYWORDS'):
                name = pv['t'].strip() + ' ' + name; top = pv; break
        best = None
        cands = []
        for t in lines:
            if not is_timing(t): continue
            dy = top['y0'] - t['y0']
            if 0.6 * s <= dy <= 2.8 * s and abs(t['x0'] - l['x0']) <= 1.7 * s:
                cands.append(t)
        timing, alts = None, []
        if cands:
            nearest = min(top['y0'] - t['y0'] for t in cands)
            near = [t for t in cands if abs((top['y0'] - t['y0']) - nearest) < 1.0 and abs(t['x0'] - min(c['x0'] for c in cands if abs((top['y0'] - c['y0']) - nearest) < 1.0)) < 40]
            # texto de cada candidata + lineas de continuacion justo debajo (cabeceras partidas en dos lineas)
            def full(t0):
                txt, last = t0['t'], t0
                for t2 in sorted([m for m in lines if is_body(m) and is_bold(m) and abs(m['x0'] - t0['x0']) < 3 and 0.8 * t0['size'] <= m['y0'] - last['y0'] <= 1.7 * t0['size'] and abs(m['size'] - t0['size']) < .3 and m['y0'] < top['y0'] - 0.3 * s and not re.match(r'^(Effect|Declare)', m['t']) and not NAME_RE.match(m['t'])], key=lambda m: m['y0']):
                    txt += ' ' + t2['t']; last = t2
                return txt
            alts = []
            for t in sorted(near, key=lambda t: t['x0']):
                tx = full(t)
                if tx not in alts: alts.append(tx)
            timing = alts[0] if alts else None
        body = []
        prev = l
        col = sorted([m for m in lines if m['y0'] > l['y0'] + 1 and l['x0'] - 0.5 * s <= m['x0'] <= l['x0'] + 2.6 * s and m is not l], key=lambda m: (m['y0'], m['x0']))
        for m in col:
            ind = m['x0'] > l['x0'] + 0.5 * s     # sangrado: vineta de una lista
            if is_head(m) and m['size'] >= name_min and not ind: break
            if not (is_body(m) or (is_head(m) and ind)): break
            if m['t'] in ('Keywords', 'KEYWORDS'): break
            if m['y0'] - prev['y1'] > 1.6 * s: break
            if is_timing(m) and abs(m['x0'] - l['x0']) > 0.2 * s: break
            if not is_ital(m): body.append(m['t'])
            prev = m
        abil.append(dict(name=name, timing=timing, timing_alts=alts, text=' '.join(body), x=l['x0'], y=l['y0'], size=s))
    return abil

def parse_stats(seg):
    labs = {}
    for l in seg:
        if is_head(l) and l['t'] in ('SAVE', 'CONTROL', 'MOVE', 'HEALTH'):
            labs[l['t']] = l
    if not labs: return {}
    ls = next(iter(labs.values()))['size']
    big = [l for l in seg if is_body(l) and l['size'] >= 1.5 * ls and re.match(r'^(\d+"?|\d\+|-)$', l['t'])]
    st = {}
    for k, lab in labs.items():
        cx, cy = (lab['x0'] + lab['x1']) / 2, (lab['y0'] + lab['y1']) / 2
        c = sorted(big, key=lambda v: ((v['x0'] + v['x1']) / 2 - cx) ** 2 + ((v['y0'] + v['y1']) / 2 - cy) ** 2)
        if c: st[k] = c[0]['t']
    return st

def parse_weapons(seg):
    weapons = []
    hdrs = sorted([l for l in seg if is_head(l) and re.match(r'^[A-Z ]{3,}WEAPONS$', l['t']) and ('MELEE' in l['t'] or re.match(r'^R', l['t']))], key=lambda l: l['y0'])
    for hi, h in enumerate(hdrs):
        kind = 'melee' if 'MELEE' in h['t'] else 'ranged'
        ylim = hdrs[hi + 1]['y0'] - 2 if hi + 1 < len(hdrs) else 1e9
        cols = {}
        for l in sorted([l for l in seg if is_head(l) and abs(l['y0'] - h['y0']) < 0.5 * h['size'] + 1 and l['x0'] > h['x1'] - 5], key=lambda l: l['x0']):
            k = l['t'].replace(' ', '')
            if k == 'RangeAttacks':
                w_ = l['x1'] - l['x0']
                cols['Range'] = l
                cols['Attacks'] = dict(l, x0=l['x0'] + 0.45 * w_)
                continue
            if re.match(r'^R.{1,4}e$', k) and k != 'Rend' and 'Range' not in cols: cols['Range'] = l
            elif k.startswith('A') and k[:2] in ('At', 'Ac') and 'Attacks' not in cols: cols['Attacks'] = l
            elif k == 'Hit': cols['Hit'] = l
            elif k == 'Wound' or k == 'Woun': cols['Wound'] = l
            elif k == 'Rend': cols['Rend'] = l
            elif k.startswith('Dam'): cols['Damage'] = cols.get('Damage') or l
            elif k.startswith('Ab') and 'Ability' not in cols: cols['Ability'] = l
        if 'Attacks' not in cols or 'Hit' not in cols: continue
        ax, hx = cols['Attacks']['x0'], cols['Hit']['x0']
        rx = cols['Range']['x0'] if 'Range' in cols else None
        ab_x = (cols['Ability']['x0'] - 10) if 'Ability' in cols else 1e9
        cand = [l for l in seg if is_body(l) and is_bold(l) and h['y0'] + 0.4 * h['size'] < l['y0'] < ylim]
        anch = [c for c in cand if ax - 0.6 * h['size'] <= c['x0'] < hx - 0.6 * h['size'] and re.match(r'^[\dD+]+$', c['t'])]
        if not anch: continue
        sizes = sorted(a['size'] for a in anch)
        csz = sizes[len(sizes) // 2]
        cells = [c for c in cand if abs(c['size'] - csz) < 0.35]
        anchors = sorted([c for c in cells if c in anch], key=lambda c: c['y0'])
        name_lim = (rx - 0.5 * h['size']) if rx is not None else (ax - 0.4 * h['size'])
        for i, an in enumerate(anchors):
            lo = an['y0'] - 1.1 * csz
            hi_ = anchors[i + 1]['y0'] - 1.1 * csz if i + 1 < len(anchors) else ylim
            band = [c for c in cells if lo <= c['y0'] < hi_]
            name = ' '.join(c['t'] for c in sorted([c for c in band if c['x1'] < name_lim], key=lambda c: (round(c['y0']), c['x0'])))
            rng = None
            if rx is not None:
                rr = sorted([c for c in band if rx - 0.6 * h['size'] <= c['x0'] < ax - 0.6 * h['size']], key=lambda c: c['x0'])
                rng = ''.join(c['t'] for c in rr) or None
            right = sorted([c for c in band if c['x0'] >= ax - 0.6 * h['size']], key=lambda c: (round(c['y0'] / (0.7 * csz)), c['x0']))
            nums = [c for c in right if re.match(r'^(\d*D?\d+\+?|-)$', c['t'])][:5]
            vals = [c['t'] for c in sorted(nums, key=lambda c: c['x0'])]
            ab = ' '.join(c['t'] for c in right if c not in nums)
            if all(k in cols for k in ('Wound', 'Rend', 'Damage')):
                # maqueta con cabeceras separadas: cada cifra va a la columna mas cercana; si dos cifras distintas
                # caen en la misma casilla (texto superpuesto en el PDF) se guardan ambas como «a|b»
                hx_ = [('a', cols['Attacks']['x0']), ('h', cols['Hit']['x0']), ('w', cols['Wound']['x0']), ('r', cols['Rend']['x0']), ('d', cols['Damage']['x0'])]
                slot = {k: [] for k, _ in hx_}
                for c in [c for c in right if re.match(r'^(\d*D?\d+\+?|-)$', c['t'])]:
                    k = min(hx_, key=lambda kv: abs(kv[1] - c['x0']))
                    if abs(k[1] - c['x0']) <= 2.2 * h['size'] and c['t'] not in slot[k[0]]: slot[k[0]].append(c['t'])
                if all(slot[k] for k in slot):
                    vals = ['|'.join(slot[k]) for k in ('a', 'h', 'w', 'r', 'd')]
                    ab = ' '.join(c['t'] for c in right if not re.match(r'^(\d*D?\d+\+?|-)$', c['t']))
            weapons.append(dict(kind=kind, name=name, range=rng, vals=vals, ability='' if ab.strip() == '-' else ab))
    return weapons

def parse_composition(lines):
    comp, general, mode = [], None, None
    cur = None
    for l in sorted(lines, key=lambda l: (l['x0'] > 150, l['y0'])):
        if l['x0'] > 150: continue
        if l['t'] == 'GENERAL': mode = 'g'; cur = None; continue
        if l['t'] == 'UNITS': mode = 'u'; cur = None; continue
        bullet = 'Wingdings' in l['font'] or l['t'][0] in '♦♢◆•\u2666\uf0a7\uf076'
        if mode and bullet:
            txt = re.sub(r'^[^A-Za-z0-9]+', '', l['t']).strip()
            m = re.match(r'^(\d+)\s+(.+)$', txt)
            cur = dict(n=(m.group(2) if m else txt).strip(), models=int(m.group(1)) if m else 1, general=(mode == 'g'), _y=l['y1'], _x=l['x0'])
            comp.append(cur)
            if mode == 'g': general = cur['n']
        elif mode and cur is not None and is_body(l) and l['y0'] - cur['_y'] < 1.0 * l['size'] and abs(l['x0'] - cur['_x']) < 25 and l['t'][0] not in '0123456789':
            cur['n'] = (cur['n'] + ' ' + l['t']).strip(); cur['_y'] = l['y1']
        elif mode and cur is not None and is_body(l) and l['y0'] - cur['_y'] < 1.0 * l['size'] and abs(l['x0'] - cur['_x']) < 25:
            cur['n'] = (cur['n'] + ' ' + l['t']).strip(); cur['_y'] = l['y1']
        else:
            cur = None
    for c in comp: c.pop('_y', None); c.pop('_x', None)
    return comp, general

def parse_pdf(path):
    d = fitz.open(path)
    res = dict(pages=len(d), composition=[], general=None, army_abilities=[], units=[])
    for pn, p in enumerate(d):
        lines = page_lines(p)
        heads = [l for l in lines if 'SPEARHEAD WARSCROLL' in l['t']]
        if not heads:
            if pn == 0:
                res['composition'], res['general'] = parse_composition(lines)
            else:
                for a in collect_abilities(lines):
                    a['page'] = pn
                    res['army_abilities'].append(a)
            continue
        for h in sorted(heads, key=lambda h: (h['y0'], h['x0'])):
            same = [x for x in heads if x is not h]
            y_lo = h['y0'] - 4.2 * h['size']
            below = [x['y0'] for x in same if x['y0'] > h['y0'] + 100 and abs(x['x0'] - h['x0']) < 200]
            y_hi = (min(below) - 4.2 * h['size']) if below else 1e9
            seg = [l for l in lines if y_lo <= l['y0'] < y_hi]
            nm = sorted([l for l in seg if is_head(l) and l['size'] >= 1.4 * h['size'] and l['y0'] > h['y0']], key=lambda l: l['y0'])
            name = None
            if nm:
                first = nm[0]
                name = ' '.join(l['t'] for l in nm if abs(l['y0'] - first['y0']) < 2.2 * first['size'] and l['size'] == first['size'])
            kw = None
            lab = [l for l in seg if is_head(l) and l['t'] == 'KEYWORDS']
            if lab:
                lb = lab[0]
                row = sorted([l for l in seg if is_body(l) and is_bold(l) and abs(l['y0'] - lb['y0']) < 0.9 * lb['size'] + 1.5 and l['x0'] > lb['x1'] - 2], key=lambda l: l['x0'])
                if row:
                    parts = [r['t'] for r in row]; last = row[0]
                    for l in sorted([l for l in seg if is_body(l) and is_bold(l) and abs(l['size'] - row[0]['size']) < .3 and l['y0'] > row[0]['y1'] - 1 and abs(l['x0'] - row[0]['x0']) < 25], key=lambda l: l['y0']):
                        if l['y0'] - last['y1'] > 0.5 * l['size'] or is_timing(l) or re.match(r'^(Effect|Declare)', l['t']): break
                        parts.append(l['t']); last = l
                    kw = ' '.join(parts)
            res['units'].append(dict(page=pn, name=name, kw=kw, stats=parse_stats(seg), weapons=parse_weapons(seg),
                                     abilities=collect_abilities(seg)))
    return res

if __name__ == '__main__':
    print(json.dumps(parse_pdf(sys.argv[1]), ensure_ascii=False, indent=1)[:4000])
