import json,glob,re
def load(p):
    f=glob.glob(p+'_*.json')[0]; return f,json.load(open(f))
def save(f,d): json.dump(d,open(f,'w'),ensure_ascii=False,indent=1)
def unit(d,n): return next(u for u in d['units'] if u['n'].startswith(n))
def ab(d,n):
    for sec in ('traits','regiment','enh'):
        for a in d[sec]:
            if a['n']==n: return a
    for u in d['units']:
        for a in u.get('abil',[]):
            if a['n']==n: return a
    raise KeyError(n)
def reinf(u,on):
    kw=[k for k in u['kw'] if k not in('REINFORCEMENT','REINFORCEMENTS')]
    if on: kw.append('REINFORCEMENTS')
    u['kw']=kw
    if on: u['reinforcement']=True
    else: u.pop('reinforcement',None)
log=[]
def P(p,fn):
    f,d=load(p); fn(d); d['errata']='Abril 2026 aplicada'; save(f,d); log.append(f)
def p03(d): reinf(unit(d,'Bloodreavers'),False)
def p05(d):
    ab(d,"The Officar's Order")['t']="Once Per Battle Round, Start of Battle Round"
    s=unit(d,'Freeguild Steelhelms'); s['models']=5; s['count_units']=2
    reinf(unit(d,'Freeguild Cavaliers'),True); reinf(unit(d,'Ironweld Great Cannon'),True)
    a=ab(d,'For Sigmar, Charge!'); a['t']='Passive'; a['text']='Effect: Friendly CAVALRY units have STRIKE-FIRST if they charged in the same turn.'
    a=ab(d,'Ironweld Discipline'); a['t']='Once Per Turn, Enemy Shooting Phase'
    a['text']="Declare: Pick your Ironweld Great Cannon to use this ability. Effect: Roll a dice. On a 3+, it can use the 'Shoot' ability as if it were your shooting phase."
def p06(d):
    a=ab(d,'Adept Tactician'); a['text']=a['text'].replace(' That unit cannot be replaced and does not have a Blackpowder Squire token.','')
    a=ab(d,'Well Provisioned'); a['t']='Once Per Turn (Army), Your Shooting Phase'
    a['text']="Declare: Pick a friendly non-HERO unit to be the target. Effect: Roll a dice. On a 3+, add 1 to wound rolls for that unit's shooting attacks for the rest of the phase."
    ab(d,'Brace!')['text']='Effect: Your general has WARD (5+).'
def p07(d):
    a=ab(d,'All-out Slaughter'); a['text']=re.sub(r'Effect:.*',"Effect: Add 1 to the Attacks characteristic of the target's melee weapons for the rest of the turn.",a['text'])
    reinf(unit(d,'Doomfire Warlocks'),False)
def p08(d): reinf(unit(d,'Kairic Acolytes'),True); reinf(unit(d,'Tzaangors'),True)
def p10(d): reinf(unit(d,'Cryptguard'),True)
def p13(d):
    reinf(unit(d,'Moonclan Stabbas'),False)
    ab(d,'The Hand of Gork')['t']='Once Per Battle (Army), Your Movement Phase'
def p15(d): reinf(unit(d,'Slaangor Fiendbloods'),True); reinf(unit(d,'Slickblade Seekers'),True)
def p18(d):
    ab(d,'Ethersea Predators')['t']='Once Per Turn (Army), End of Any Turn'
    reinf(unit(d,'Akhelian Allopex'),True)
def p20(d): reinf(unit(d,'Arkanaut Company'),True); reinf(unit(d,'Skywardens'),True)
def p21(d):
    a=ab(d,'Lightning Reactions'); a.pop('kw',None)
    a=ab(d,'Shining Company'); a['t']='Passive'; a['kw']=['FACET OF WAR']
    a['text']='Effect: Subtract 1 from hit rolls for attacks that target friendly units.'
def p23(d):
    a=ab(d,"Nurgle's Embrace"); a['text']=a['text'].replace('On a 4+, inflict 1 mortal damage on that unit','On a 5+, inflict 1 mortal damage on that unit')
def p28(d): pass
def p35(d):
    reinf(unit(d,'Terrawings'),True)
    d['composition_errata']=['5 Saurus Warriors','5 Saurus Warriors','5 Hunters of Huanchi','5 Hunters of Huanchi','3 Terrawings','1 Spawn of Chotec']
def p37(d): ab(d,'Warpstone-laced Armour')['text']='Reaction: Opponent declared an ATTACK ability and targeted your Stormfiends unit. Used By: Your Stormfiends unit. Effect: Your Stormfiends unit has WARD (5+) for the rest of the turn.'
def p38(d): ab(d,'The Dread Banner')['text']='Declare: Pick a friendly Chaos Warriors unit. Effect: You can immediately roll on the Eye of the Gods table for that unit.'
def p41(d):
    a=ab(d,'Skeleton Legion'); a['t']='Your Combat Phase'; a['text']='Effect: For each slain model from this unit, make a legion roll of D6. For each 6, return 1 slain model to this unit.'
    a=ab(d,'Endless Legions'); a['text']='Declare: Pick a friendly Deathrattle Skeletons unit that has been destroyed. Effect: You can set up a replacement unit with D6 models in friendly territory more than 6" from enemy units.'
def p45(d):
    a=ab(d,'Seed of Rebirth')
    if 'cannot use this ability again' not in a['text']: a['text']+=' This unit cannot use this ability again for the rest of the battle.'
for k,fn in [('03',p03),('05',p05),('06',p06),('07',p07),('08',p08),('10',p10),('13',p13),('15',p15),('18',p18),('20',p20),('21',p21),('23',p23),('35',p35),('37',p37),('38',p38),('41',p41),('45',p45)]: P(k,fn)
print(len(log),'archivos parcheados')
