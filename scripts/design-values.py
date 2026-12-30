#!/usr/bin/env python3
"""Counts the distinct sizes, weights, radii, spacings and colours in the web stylesheets."""
import re,glob,collections
files=sorted(glob.glob('apps/web/src/**/*.css',recursive=True))
kinds={'radius':r'border(-[a-z]+)*-radius','font-size':r'font-size','weight':r'font-weight','line-height':r'line-height','space':r'(padding|margin|gap|row-gap|column-gap)(-[a-z]+)?','shadow':r'box-shadow','color':r'(color|background|background-color|border-color|fill|stroke|outline-color)'}
vals={k:collections.Counter() for k in kinds}; per={k:collections.Counter() for k in kinds}
for f in files:
    s=re.sub(r'/\*.*?\*/','',open(f,encoding='utf-8').read(),flags=re.S)
    for prop,v in re.findall(r'(?<![\w-])([a-z-]+)\s*:\s*([^;{}]+)(?=;|\})',s):
        for k,p in kinds.items():
            if re.fullmatch(p,prop):
                v=' '.join(v.split())
                items=re.findall(r'-?\d*\.?\d+(?:px|rem|em)',v) if k=='space' else [v]
                for i in items: vals[k][i]+=1; per[k][f.split('src')[1]]+=1
        m=re.match(r'font$',prop)
        if m:
            w=re.match(r'(\d{3}|bold)\s+',v.strip()); 
            if w: vals['weight'][w.group(1)]+=1
            z=re.search(r'(\d*\.?\d+(?:px|rem))(?:/([\d.]+(?:px|rem)?))?',v)
            if z: vals['font-size'][z.group(1)]+=1; z.group(2) and vals['line-height'].update([z.group(2)])
for k,c in vals.items():
    lit=c if k!='color' else collections.Counter({a:b for a,b in c.items() if re.search(r'#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl',a)})
    print(f'== {k}: {len(lit)} distinct, {sum(lit.values())} uses'+(' (hard-coded only)' if k=='color' else ''))
    print('  ',', '.join(f'{a}×{b}' for a,b in lit.most_common(40))[:900])
print('per file (space uses):',per['space'].most_common())
