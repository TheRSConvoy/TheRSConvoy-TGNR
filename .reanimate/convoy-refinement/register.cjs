const fs = require('node:fs');
const {PNG} = require('C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/pngjs');
const dir = '.reanimate/convoy-refinement/';
const read = file => PNG.sync.read(fs.readFileSync(dir+file+'.png'));
const write = (file,png) => fs.writeFileSync(dir+file+'.png', PNG.sync.write(png));
const car = read('new-base'), engine = read('old-engine');
const {width:w,height:h}=car, n=w*h;
const seen=new Uint8Array(n), queue=new Int32Array(n);
function white(p) {
 const i=p*4;
 return Math.min(car.data[i],car.data[i+1],car.data[i+2])>218 &&
 Math.max(car.data[i],car.data[i+1],car.data[i+2])-Math.min(car.data[i],car.data[i+1],car.data[i+2])<25;
}
// Remove the exterior matte and the cutouts in the wing. Retain all enclosed paint highlights.
for(const [x,y] of [[0,0],[.22,.173],[.45,.173],[.72,.173],[.42,.214],[.57,.214]]) {
 const start=Math.floor(x*w)+Math.floor(y*h)*w;
 if(seen[start] || !white(start)) continue;
 let head=0,end=1;queue[0]=start;seen[start]=1;
 while(head<end){
  const p=queue[head++];car.data[p*4+3]=0;
  for(const q of [p-w,p+w,p-1,p+1]){
   if(q<0 || q>=n || seen[q] || !white(q))continue;
   seen[q]=1;queue[end++]=q;
  }
 }
}
write('body',car);
const lines=read('edges'),cut=new PNG({width:w,height:h}),drawing=new PNG({width:w,height:h});
const smooth = (a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=4*(y*w+x), X=x/w,Y=y/h;
 // The metalwork is between the rear wheels and below the engine cover.
 const side=Math.abs(X-.495);
 const top=.367+.055*Math.pow(side/.34,2), bottom=.864-.06*Math.pow(side/.34,3);
 const windowAlpha=smooth(top,top+.018,Y)*(1-smooth(bottom-.018,bottom,Y))*(1-smooth(.292,.35,side));
 const opacity=windowAlpha*engine.data[i+3]/255;
 for(let k=0;k<3;k++)cut.data[i+k]=engine.data[i+k];
 cut.data[i+3]=Math.round(opacity*car.data[i+3]);
 drawing.data[i]=222;drawing.data[i+1]=230;drawing.data[i+2]=218;
 drawing.data[i+3]=Math.round(255*Math.min(1,lines.data[i]/85)*opacity);
}
write('cutaway',cut);write('wire',drawing);
