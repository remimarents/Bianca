"""Publish only hotel code and homepage using existing Gigahost Keychain account."""
import json, subprocess, urllib.request, urllib.parse, secrets, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def key(service):
 r=subprocess.run(['security','find-generic-password','-a','deploy','-s',service,'-w'],capture_output=True,text=True)
 return r.stdout.strip() if r.returncode==0 else None
KEY=key('gigahost.veiledningskompetanse')
if not KEY: raise SystemExit('Deploy account unavailable')
def call(path,data):
 req=urllib.request.Request('https://api.gigahost.no/api/v0'+path,data=json.dumps(data).encode(),headers={'Authorization':'Bearer '+KEY,'Content-Type':'application/json','User-Agent':'curl/8.14.1'},method='POST')
 with urllib.request.urlopen(req,timeout=60) as r: return json.load(r)
def folder(parent,name):
 r=call('/webhosting/409/files/folder',{'path':parent,'name':name})
 print('folder',name,r['meta']['status'])
def upload(parent,name,content):
 q=urllib.parse.urlencode({'name':name,'path':parent})
 req=urllib.request.Request('https://api.gigahost.no/api/v0/webhosting/409/files/upload?'+q,data=content,headers={'Authorization':'Bearer '+KEY,'Content-Type':'application/octet-stream','User-Agent':'curl/8.14.1'},method='POST')
 with urllib.request.urlopen(req,timeout=60) as r: result=json.load(r)
 if result['meta']['status'] not in (200,201):raise RuntimeError('Upload failed '+name+' '+str(result['meta']['status']))
 print('uploaded',name)
if __name__=='__main__':
 domain='/domains/biancanoor.no';public=domain+'/public_html';private=domain+'/hotell-private'
 folder(public,'assets')
 upload(public+'/assets','ui-glass.css',(ROOT.parent/'assets/ui-glass.css').read_bytes())
 folder(public,'hotell');folder(domain,'hotell-private');folder(private,'assets');folder(public+'/hotell','icons')
 for f in ['events.json','stories.json','tasks.json']:upload(private+'/assets',f,(ROOT/'content'/f).read_bytes())
 for f in ['afterstay.php','service.php','journey.php','devices.php']:upload(public+'/hotell',f,(ROOT/f).read_bytes())
 for f in ['dining.m4a','characters.js','scenes.js','game.js','style.css','hotel.jpg']:upload(private+'/assets',f,(ROOT/f).read_bytes())
 for f in ['core.php','api.php','asset.php','help.php','index.php','owner.php','pwa.js','sw.js','manifest.webmanifest','manifest.php','countdown.js','countdown.css','landing.css','landing.js']:upload(public+'/hotell',f,(ROOT/f).read_bytes())
 for f in ['icon-180.png','icon-192.png','icon-512.png']:upload(public+'/hotell/icons',f,(ROOT/'icons'/f).read_bytes())
 folder(private+'/assets','characters')
 for f in sorted((ROOT/'characters').glob('*.webp')):upload(private+'/assets/characters',f.name,f.read_bytes())
 folder(private+'/assets','crew')
 for f in sorted((ROOT/'crew').glob('*.webp')):upload(private+'/assets/crew',f.name,f.read_bytes())
 folder(private+'/assets','activity-art')
 for f in sorted((ROOT/'activity-art').glob('*.webp')):upload(private+'/assets/activity-art',f.name,f.read_bytes())
 upload(private+'/assets','game.html',(ROOT/'game.html').read_bytes())
 print('Hotel published; homepage is a separate final step.')
