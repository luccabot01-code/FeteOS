var fs=require('fs');
var root='C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp';
function walk(dir,depth){
  if(depth>3)return;
  var items=fs.readdirSync(dir);
  items.forEach(function(item){
    if(item==='node_modules'||item==='.next'||item==='.git')return;
    var full=dir+'/'+item;
    var stat=fs.statSync(full);
    if(stat.isDirectory()){console.log(full+'/'); walk(full,depth+1);}
    else{console.log(full);}
  });
}
walk(root,0);
