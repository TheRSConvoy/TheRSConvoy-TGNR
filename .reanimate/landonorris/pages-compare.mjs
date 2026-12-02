import fs from "node:fs";
import {join} from "node:path";
import {PNG} from "C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/pngjs/lib/png.js";
import pixelmatch from "C:/Users/leojp/.agents/skills/reanimate/scripts/node_modules/pixelmatch/index.js";
const root = ".reanimate/landonorris/pages";
const rows=[];
for(const route of fs.readdirSync(root).filter(r=>fs.statSync(join(root,r)).isDirectory())) {
  const read = source=>PNG.sync.read(fs.readFileSync(join(root,route,source,"0000.png")));
  if (!fs.existsSync(join(root,route,"local/0000.png"))) continue;
  const a=read("reference"), b=read("local");
  const n=pixelmatch(a.data,b.data,null,a.width,a.height,{threshold:0.1});
  rows.push({route,pixelMismatchPercent:Number((100*n/(a.width*a.height)).toFixed(3))});
}
console.table(rows);
fs.writeFileSync(join(root,"results.json"),JSON.stringify(rows,null,2));
