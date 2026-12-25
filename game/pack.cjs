const fs=require('fs');
process.chdir(__dirname);
const file=f=>fs.readFileSync(f,'utf8');
let page=file('index.html').replace("'@turbo@'","'@turbo@','@rev@'").replace('@host@','https://midnight-shift-402.aravindksubhash.chatgpt.site');
let style=file('style.css').replaceAll('#art img','#poster')+file('v2.css')+file('duel.css');
page=page.replace('/*CSS*/',()=>style);
for(const f of ['physics','road','game','build','modes','duel'])page=page.replace('/*'+f.toUpperCase()+'*/',()=>file(f+'.js'));
for(const name of ['blue','white','orange','red','cars','sky','dubai','rain','alpine','engine','shift','rei','veloce','cinder','turbo','rev']){
 const pic=['blue','white','orange','red','cars','sky','dubai','rain','alpine'].includes(name);
 const data=fs.readFileSync('assets/'+name+(pic?'.webp':'.wav')).toString('base64');
 page=page.replace('@'+name+'@',()=>(pic?'data:image/webp;base64,':'')+data)
}
page=page.replace('@prompts@',()=>file('assets/prompts.txt')+'\n'+file('red.txt')+'\n'+file('assets/track-prompts.txt'));
new Function(page.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('../public/race.html',page);
fs.writeFileSync('../lib/sim.mjs',file('physics.js')+'\nexport {replay};\n');
console.log('Built public/race.html and lib/sim.mjs');
