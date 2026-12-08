// Build one ESM Worker. The same front-end sources also serve GitHub Pages.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const web=fs.existsSync(path.join(root,"docs","index.html"))?"docs":"dist";
const base=path.join(root,web), assets={};
const types={json:"application/json",html:"text/html",css:"text/css",js:"text/javascript",svg:"image/svg+xml",webp:"image/webp",zip:"application/zip"};
function collect(dir){
  for(const f of fs.readdirSync(dir,{withFileTypes:true})){
    const source=path.join(dir,f.name);
    if(f.isDirectory()){if(!f.name.startsWith(".")&&f.name!=="server") collect(source);continue;}
    const ext=path.extname(source).slice(1);
    if(!types[ext]) continue;
    const url="/"+path.relative(base,source).split(path.sep).join("/");
    assets[url]=[types[ext],fs.readFileSync(source,ext==="webp"||ext==="zip"?"base64":"utf8")];
  }
}
collect(base);
const output=path.join(root,"dist/server");fs.mkdirSync(output,{recursive:true});
const model=fs.readFileSync(path.join(base,"traderlab/weekly.js"),"utf8");
const api=fs.readFileSync(path.join(__dirname,"api.mjs"),"utf8");
fs.writeFileSync(path.join(output,"index.js"),"const assets="+JSON.stringify(assets)+";\n"+model+"\n"+api);
console.log("Packaged",Object.keys(assets).length,"web assets and the TraderLab API.");
