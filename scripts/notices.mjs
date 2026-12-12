import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const seen=new Set(), notices=[]
function visit(name, from=root){
 let dir
 try{dir=path.dirname(import.meta.resolve(`${name}/package.json`,path.join(from,'package.json')).replace(/^file:\/\//,''))}catch{
   dir=path.join(root,'node_modules',name)
 }
 if(seen.has(dir)||!fs.existsSync(path.join(dir,'package.json'))) return
 seen.add(dir)
 const p=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'))
 const files=fs.readdirSync(dir).filter(f=>/^(licen[sc]e|copying|ofl|notice)(\.|$)/i.test(f)&&fs.statSync(path.join(dir,f)).isFile())
 notices.push(`\n${'='.repeat(72)}\n${p.name} ${p.version}\nLicense: ${typeof p.license==='string'?p.license:JSON.stringify(p.license)}\n${files.map(f=>`\n${f}\n${fs.readFileSync(path.join(dir,f),'utf8')}`).join('\n')}`)
 for(const dep of Object.keys(p.dependencies||{}))visit(dep,dir)
}
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
for(const name of Object.keys(pkg.dependencies)) visit(name)
let text='VELLARO — THIRD-PARTY NOTICES\n\nApplication dependencies and bundled fonts. See desktop/vendor for Go dependency source licenses.\nThe generated Alpine illustration is an AI-generated decorative example. Sample research text is fictional.\n'+notices.join('\n')
for(const dir of ['desktop/vendor/github.com/jchv/go-webview2','desktop/vendor/github.com/jchv/go-winloader','desktop/vendor/golang.org/x/sys']){
 text+=`\n\n${'='.repeat(72)}\n${dir}\n`+fs.readFileSync(path.join(root,dir,fs.readdirSync(path.join(root,dir)).find(f=>/^LICENSE(\.|$)/i.test(f))),'utf8')
}
text+='\n\nMicrosoft WebView2 Loader SDK\n'+fs.readFileSync(path.join(root,'desktop/vendor/github.com/jchv/go-webview2/webviewloader/sdk/LICENSE'),'utf8')
fs.writeFileSync(path.join(root,'THIRD_PARTY_NOTICES.txt'),text)
fs.mkdirSync(path.join(root,'downloads'),{recursive:true});fs.writeFileSync(path.join(root,'downloads/THIRD_PARTY_NOTICES.txt'),text)
console.log(`${seen.size} dependency packages documented.`)
