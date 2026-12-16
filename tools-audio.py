# Downloads the library's recordings. Run ONLY if your signed agreement covers edolanguagedictionary.com audio:
#   python3 tools-audio.py <unzipped MASTER_LIBRARY_V1 folder> --agreement-covers-audio
# Safe to run again; it skips files already saved. Failures go to audio-review.txt.
import json,sys,os,urllib.request,urllib.parse
if '--agreement-covers-audio' not in sys.argv: sys.exit('Check your agreement, then add --agreement-covers-audio')
m=json.load(open(sys.argv[1]+'/master.json')); lib=json.load(open('library/dictionary.json'))
by={r['id']:r for r in lib}; os.makedirs('public/audio-lib',exist_ok=True); bad=[]
for e in m:
    r=by.get('e'+str(e['entry_id']))
    for a in (e.get('audio_assets') or [])[:1]:
        url,f=a['audio_url'],os.path.basename(a['local_filename']); p='public/audio-lib/'+f
        try:
            u=urllib.parse.urlsplit(url)
            if u.hostname!='edolanguagedictionary.com': raise ValueError('other website, not covered')
            if not os.path.exists(p):
                q=urllib.request.Request(urllib.parse.urlunsplit(u._replace(path=urllib.parse.quote(u.path,safe='/%'))),headers={'User-Agent':'igbins-import'})
                d=urllib.request.urlopen(q,timeout=30).read()
                if not (d[:3]==b'ID3' or d[:1]==b'\xff'): raise ValueError('not an mp3')
                open(p,'wb').write(d)
            if r: r['audio']=f
        except Exception as x: bad.append(f"{e['entry_id']}\t{e['word']}\t{url}\t{x}")
json.dump(lib,open('library/dictionary.json','w'),ensure_ascii=False,separators=(',',':'))
open('audio-review.txt','w').write('\n'.join(bad)); print('linked',sum('audio' in r for r in lib),'failed',len(bad))
