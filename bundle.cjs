// Optional offline build. No server, bundler, packages or external assets required.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html')
  .replace('src="audio/tide.mp3"',()=> 'src="data:audio/mpeg;base64,'+fs.readFileSync(path.join(__dirname,'audio/tide.mp3')).toString('base64')+'"')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>\n'+read(file)+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'</script>');
const dest=process.argv[2]||'Pixelion.html';
fs.writeFileSync(dest,html);
console.log(dest+' ('+Buffer.byteLength(html)+' bytes)');
