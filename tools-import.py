# usage: python3 tools-import.py <unzipped MASTER_LIBRARY_V1 folder>
import json,sys,os,shutil,re
src=sys.argv[1]; m=json.load(open(src+'/master.json'))
os.makedirs('public/img/words',exist_ok=True); out=[]
for e in m:
    r={'id':'e'+str(e['entry_id']),'edo':e['word'].strip(),'en':e['meaning'].strip()}
    for a in e.get('image_assets') or []:
        f=a['filename']; p=src+'/assets/images/'+f
        if f!='white.png' and os.path.exists(p): shutil.copy(p,'public/img/words/'+f); r['img']=f; break
    r.update(word_id=e['word_id'],sources=e['sources'])
    if r['edo']: out.append(r)
json.dump(out,open('library/dictionary.json','w'),ensure_ascii=False,separators=(',',':'))
old={n['num']:n for n in json.load(open('library/numbers.json'))}; diff=[]
for n in json.load(open(src+'/data/numbers.json'))['numbers_1_100']:
    k=int(n['number'])
    if old[k]['edo']!=n['edo_number']: diff.append((k,old[k]['edo'],n['edo_number'])); old[k]['edo']=n['edo_number']
json.dump(list(old.values()),open('library/numbers.json','w'),ensure_ascii=False,indent=0)
print(len(out),sum('img' in r for r in out),'number diffs',len(diff),diff[:8])
