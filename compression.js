window.PixelLab = window.PixelLab || {};
PixelLab.dctDemo = function(imageData, quantStep=12){
  const w=imageData.width,h=imageData.height,gray=PixelLab.grayscale(imageData),recon=new Float32Array(w*h);
  // Process partial edge blocks with edge replication; use a normalized 2-D DCT-II.
  const N=8, C=u=>u===0?Math.sqrt(1/N):Math.sqrt(2/N);
  for(let by=0;by<h;by+=N) for(let bx=0;bx<w;bx+=N){
    const block=Array.from({length:N},(_,y)=>Array.from({length:N},(_,x)=>gray[Math.min(h-1,by+y)*w+Math.min(w-1,bx+x)]-128));
    const F=Array.from({length:N},()=>Array(N).fill(0));
    for(let v=0;v<N;v++) for(let u=0;u<N;u++){
      let sum=0;
      for(let y=0;y<N;y++)for(let x=0;x<N;x++)sum+=block[y][x]*Math.cos((2*x+1)*u*Math.PI/(2*N))*Math.cos((2*y+1)*v*Math.PI/(2*N));
      F[v][u]=C(u)*C(v)*sum;
    }
    for(let v=0;v<N;v++)for(let u=0;u<N;u++)F[v][u]=Math.round(F[v][u]/quantStep)*quantStep;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      let sum=0;
      for(let v=0;v<N;v++)for(let u=0;u<N;u++)sum+=C(u)*C(v)*F[v][u]*Math.cos((2*x+1)*u*Math.PI/(2*N))*Math.cos((2*y+1)*v*Math.PI/(2*N));
      const px=Math.min(h-1,by+y)*w+Math.min(w-1,bx+x);
      if(by+y<h&&bx+x<w)recon[(by+y)*w+bx+x]=PixelLab.clamp(sum+128,0,255);
    }
  }
  const output=PixelLab.makeGrayImageData(recon,w,h);
  let mse=0;for(let i=0;i<gray.length;i++){const d=gray[i]-recon[i];mse+=d*d;}mse/=gray.length;
  const psnr=mse===0?Infinity:10*Math.log10(255*255/mse);
  return {imageData:output,mse,psnr};
};
PixelLab.rleEncode = (text) => {
  const chars=[...text];if(!chars.length)return [];
  const runs=[];let current=chars[0],count=1;
  for(let i=1;i<chars.length;i++){if(chars[i]===current&&count<0xFFFFFFFF)count++;else{runs.push({char:current,count});current=chars[i];count=1;}}
  runs.push({char:current,count});return runs;
};
PixelLab.rleDecode = runs => runs.map(r=>r.char.repeat(r.count)).join("");
PixelLab.huffmanEncode = (text) => {
  const symbols=[...text];if(!symbols.length)return {codes:{},bits:"",tree:null};
  const freq=new Map();for(const ch of symbols)freq.set(ch,(freq.get(ch)||0)+1);
  let nodes=[...freq].map(([ch,f])=>({ch,f,left:null,right:null,order:ch.codePointAt(0)})).sort((a,b)=>a.f-b.f||a.order-b.order);
  if(nodes.length===1)return {codes:{[nodes[0].ch]:"0"},bits:"0".repeat(symbols.length),tree:nodes[0],freq:Object.fromEntries(freq)};
  while(nodes.length>1){
    nodes.sort((a,b)=>a.f-b.f||a.order-b.order);
    const left=nodes.shift(),right=nodes.shift();
    nodes.push({ch:null,f:left.f+right.f,left,right,order:Math.min(left.order,right.order)});
  }
  const tree=nodes[0],codes={};
  const walk=(node,prefix)=>{if(node.ch!==null){codes[node.ch]=prefix||"0";return;}walk(node.left,prefix+"0");walk(node.right,prefix+"1");};
  walk(tree,"");
  return {codes,bits:symbols.map(ch=>codes[ch]).join(""),tree,freq:Object.fromEntries(freq)};
};
PixelLab.huffmanDecode = (bits,tree) => {
  if(!tree)return "";
  if(tree.ch!==null)return bits.split("").map(()=>tree.ch).join("");
  let out="",node=tree;
  for(const bit of bits){node=bit==="0"?node.left:node.right;if(!node)throw new Error("Bitstream Huffman tidak valid.");if(node.ch!==null){out+=node.ch;node=tree;}}
  if(node!==tree)throw new Error("Bitstream Huffman berakhir di tengah kode.");
  return out;
};
PixelLab.utf8Bytes = text => new TextEncoder().encode(text).length;
