window.PixelLab = window.PixelLab || {};
PixelLab.edgeDetect = function(imageData, method="sobel", threshold=70, binary=false){
  const {width:w,height:h}=imageData, gray=PixelLab.grayscale(imageData), magnitude=new Float32Array(w*h);
  const k=method==="sobel"
    ? {x:[-1,0,1,-2,0,2,-1,0,1],y:[-1,-2,-1,0,0,0,1,2,1]}
    : {x:[-1,0,1,-1,0,1,-1,0,1],y:[-1,-1,-1,0,0,0,1,1,1]};
  let max=0;
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    let gx=0,gy=0,n=0;
    for(let ky=-1;ky<=1;ky++) for(let kx=-1;kx<=1;kx++,n++){
      const v=gray[(y+ky)*w+x+kx];gx+=v*k.x[n];gy+=v*k.y[n];
    }
    const m=Math.sqrt(gx*gx+gy*gy);
    magnitude[y*w+x]=m;if(m>max)max=m;
  }
  // Normalize each result against the theoretical 3x3 operator scale, preserving a useful threshold scale.
  const scale=method==="sobel"?4*Math.sqrt(2)*255:3*Math.sqrt(2)*255;
  const out=new Float32Array(w*h);
  for(let i=0;i<out.length;i++){
    const v=PixelLab.clamp(magnitude[i]/scale*255,0,255);
    out[i]=binary?(v>=threshold?255:0):v;
  }
  return {imageData:PixelLab.makeGrayImageData(out,w,h),maxMagnitude:max};
};
