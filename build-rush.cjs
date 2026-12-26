const fs=require('fs'),esbuild=require('esbuild')
const probe=!!process.env.RUSH_PROBE
const script=esbuild.buildSync({entryPoints:[probe?'rush/debug.js':'rush/main.js'],bundle:true,minify:true,write:false,loader:{'.png':'dataurl'},target:'es2021',legalComments:'none'}).outputFiles[0].text
const html=fs.readFileSync('rush/index.html','utf8').replace('<!--GAME-->',()=>'<script>\n/*'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'*/\n'+script.replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync(probe?'checks/action.html':'Skyflow-Rush.html',html)
if(!probe){
 fs.mkdirSync('public',{recursive:true})
 fs.writeFileSync('public/index.html',html)
}
fs.mkdirSync('checks',{recursive:true})
