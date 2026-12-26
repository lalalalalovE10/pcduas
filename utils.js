window.PixelLab = window.PixelLab || {};
PixelLab.$ = (selector, root=document) => root.querySelector(selector);
PixelLab.$$ = (selector, root=document) => [...root.querySelectorAll(selector)];
PixelLab.clamp = (value,min,max) => Math.max(min,Math.min(max,value));
PixelLab.formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes/1024).toFixed(1)} KB`;
};
PixelLab.loadImageFile = (file) => new Promise((resolve,reject) => {
  if (!file || !file.type.startsWith("image/")) return reject(new Error("Pilih file gambar yang valid."));
  if (file.size > 15*1024*1024) return reject(new Error("Ukuran gambar maksimum 15 MB."));
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => { URL.revokeObjectURL(url); resolve({image,file}); };
  image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Gambar tidak dapat dibuka.")); };
  image.src = url;
});
PixelLab.drawImageToCanvas = (image, canvas, maxSide=1200) => {
  const scale = Math.min(1,maxSide/Math.max(image.naturalWidth || image.width,image.naturalHeight || image.height));
  canvas.width = Math.max(1,Math.round((image.naturalWidth || image.width)*scale));
  canvas.height = Math.max(1,Math.round((image.naturalHeight || image.height)*scale));
  const ctx = canvas.getContext("2d",{willReadFrequently:true});
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return ctx.getImageData(0,0,canvas.width,canvas.height);
};
PixelLab.imageDataToCanvas = (imageData, canvas) => {
  canvas.width=imageData.width; canvas.height=imageData.height;
  canvas.getContext("2d").putImageData(imageData,0,0);
  canvas.classList.add("ready");
};
PixelLab.grayscale = (imageData) => {
  const {data,width,height}=imageData, gray=new Float32Array(width*height);
  for(let i=0,p=0;i<data.length;i+=4,p++) gray[p]=0.299*data[i]+0.587*data[i+1]+0.114*data[i+2];
  return gray;
};
PixelLab.makeGrayImageData = (values,width,height) => {
  const out=new ImageData(width,height);
  for(let p=0;p<values.length;p++){const v=PixelLab.clamp(Math.round(values[p]),0,255),i=p*4;out.data[i]=v;out.data[i+1]=v;out.data[i+2]=v;out.data[i+3]=255;}
  return out;
};
PixelLab.downloadCanvas = (canvas, name) => {
  if(!canvas || !canvas.width) return;
  const link=document.createElement("a");link.download=name;link.href=canvas.toDataURL("image/png");link.click();
};
PixelLab.makeSample = (kind) => {
  const canvas=document.createElement("canvas");canvas.width=420;canvas.height=300;
  const ctx=canvas.getContext("2d");
  if(kind==="gradient"){
    const g=ctx.createLinearGradient(0,0,420,300);g.addColorStop(0,"#080808");g.addColorStop(.5,"#999");g.addColorStop(1,"#fff");ctx.fillStyle=g;ctx.fillRect(0,0,420,300);
    ctx.fillStyle="#171717";ctx.beginPath();ctx.arc(280,135,55,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#e8e8e8";ctx.fillRect(45,185,130,65);
  }else{
    ctx.fillStyle="#f0f0f0";ctx.fillRect(0,0,420,300);
    ctx.fillStyle="#111";ctx.fillRect(45,40,115,100);
    ctx.fillStyle="#777";ctx.beginPath();ctx.arc(250,105,62,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#333";ctx.beginPath();ctx.moveTo(115,250);ctx.lineTo(210,145);ctx.lineTo(310,250);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#111";ctx.lineWidth=5;ctx.strokeRect(300,35,75,70);
    ctx.strokeStyle="#999";ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(25,160+i*8);ctx.lineTo(90,160+i*8);ctx.stroke();}
  }
  return new Promise(resolve=>canvas.toBlob(blob=>resolve({blob,canvas}),"image/png"));
};
