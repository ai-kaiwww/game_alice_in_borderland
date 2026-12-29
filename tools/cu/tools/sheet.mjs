import sharp from 'sharp';const [out,cols,w,...f]=process.argv.slice(2);const W=+w,H=Math.round(W*9/16),C=+cols,R=Math.ceil(f.length/C);
const c=await Promise.all(f.map(async(x,i)=>({input:await sharp(x).resize(W,H).toBuffer(),left:(i%C)*W,top:Math.floor(i/C)*H})));await sharp({create:{width:W*C,height:H*R,channels:3,background:'#000'}}).composite(c).jpeg({quality:90}).toFile(out);
