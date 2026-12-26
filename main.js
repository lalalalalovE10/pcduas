(() => {
  const $=PixelLab.$,$$=PixelLab.$$;
  const state={imageData:null,filename:"image",sourceBytes:0,edgeResults:{},lossyData:null,lossyName:"image"};
  const viewNames={home:"Overview",edge:"Edge detection",compression:"Compression",guide:"Algorithm guide"};
  function showView(name){
    $$(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));
    $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
    $("#crumb-current").textContent=viewNames[name]||"Overview";
    window.scrollTo({top:0,behavior:"smooth"});
  }
  $$(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  $$("[data-goto]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.goto)));
  $$("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));

  function setCanvas(canvas,imageData){PixelLab.imageDataToCanvas(imageData,canvas);}
  function setPlaceholder(which,show){$(`#placeholder-${which}`).style.display=show?"block":"none";}
  function setEdgeSource(imageData,name,bytes){
    state.imageData=imageData;state.filename=(name||"image").replace(/\.[^.]+$/,"")||"image";state.sourceBytes=bytes||0;
    setCanvas($("#source-canvas"),imageData);
    $("#source-name").textContent=name||"Sample image";
    $("#source-dimensions").textContent=`${imageData.width} × ${imageData.height} px`;
    $("#source-size").textContent=bytes?PixelLab.formatBytes(bytes):"Sample";
    $("#source-preview-wrap").classList.remove("hidden");$("#source-empty").classList.add("hidden");
    $("#run-edge").disabled=false;$("#edge-status").textContent="Input siap diproses.";$("#edge-status").classList.remove("success");
    setCanvas($("#result-original"),imageData);setPlaceholder("original",false);
    $("#caption-original").textContent=`${imageData.width} × ${imageData.height} px`;
    $("#result-sobel").classList.remove("ready");$("#result-prewitt").classList.remove("ready");
    setPlaceholder("sobel",true);setPlaceholder("prewitt",true);
    $("#caption-sobel").textContent="Kernel 3 × 3 · Gradient magnitude";
    $("#caption-prewitt").textContent="Kernel 3 × 3 · Gradient magnitude";
    $$("[data-download]").forEach(b=>b.disabled=true);$("#download-all").disabled=true;state.edgeResults={};
    runEdge();
  }
  async function loadToEdge(file){
    try{const {image,file:f}=await PixelLab.loadImageFile(file);const canvas=document.createElement("canvas");const data=PixelLab.drawImageToCanvas(image,canvas,1000);setEdgeSource(data,f.name,f.size);}
    catch(e){alert(e.message||"Gagal membuka gambar.");}
  }
  $("#browse-image").addEventListener("click",()=>$("#image-input").click());
  $("#image-input").addEventListener("change",e=>{if(e.target.files[0])loadToEdge(e.target.files[0]);e.target.value="";});
  const drop=$("#dropzone");
  drop.addEventListener("click",e=>{if(!e.target.closest("button"))$("#image-input").click();});
  ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("dragover");}));
  ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("dragover");}));
  drop.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f)loadToEdge(f);});
  $("#clear-image").addEventListener("click",()=>{state.imageData=null;$("#source-preview-wrap").classList.add("hidden");$("#source-empty").classList.remove("hidden");$("#run-edge").disabled=true;$("#edge-status").textContent="Menunggu gambar input…";["original","sobel","prewitt"].forEach(k=>{$(`#result-${k}`).classList.remove("ready");setPlaceholder(k,true);});$$("[data-download]").forEach(b=>b.disabled=true);$("#download-all").disabled=true;});
  $$("[data-sample]").forEach(b=>b.addEventListener("click",async()=>{const {canvas}=await PixelLab.makeSample(b.dataset.sample);setEdgeSource(canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height),`Sample — ${b.textContent}`,0);}));
  $("#threshold").addEventListener("input",()=>{$("#threshold-value").textContent=$("#threshold").value;if(state.imageData)runEdge();});
  $("#binary-output").addEventListener("change",()=>{if(state.imageData)runEdge();});
  $("#edge-method").addEventListener("change",()=>{if(state.imageData)runEdge();});
  function runEdge(){
    if(!state.imageData)return;
    const method=$("#edge-method").value,threshold=Number($("#threshold").value),binary=$("#binary-output").checked;
    const methods=method==="compare"?["sobel","prewitt"]:[method];
    for(const m of ["sobel","prewitt"]){
      const canvas=$(`#result-${m}`);
      if(!methods.includes(m)){canvas.classList.remove("ready");setPlaceholder(m,true);continue;}
      const result=PixelLab.edgeDetect(state.imageData,m,threshold,binary);
      setCanvas(canvas,result.imageData);setPlaceholder(m,false);state.edgeResults[m]=result.imageData;
      $(`#caption-${m}`).textContent=`${binary?"Binary output":"Gradient magnitude"} · threshold ${threshold}`;
      $(`[data-download="${m}"]`).disabled=false;
    }
    if(method!=="compare"){
      const other=method==="sobel"?"prewitt":"sobel";
      $(`[data-download="${other}"]`).disabled=true;
    }else $$("[data-download]").forEach(b=>b.disabled=false);
    $("#download-all").disabled=false;
    $("#edge-status").textContent=`Processed ${methods.map(m=>m.toUpperCase()).join(" + ")} · ${state.imageData.width}×${state.imageData.height}`;
    $("#edge-status").classList.add("success");
  }
  $("#run-edge").addEventListener("click",runEdge);
  $$("[data-download]").forEach(b=>b.addEventListener("click",()=>{const m=b.dataset.download;if(state.edgeResults[m])PixelLab.downloadCanvas($(`#result-${m}`),`${state.filename}-${m}.png`);}));
  $("#download-all").addEventListener("click",()=>{for(const m of ["sobel","prewitt"])if(state.edgeResults[m])PixelLab.downloadCanvas($(`#result-${m}`),`${state.filename}-${m}.png`);});

  // Compression module: lossy DCT demo
  function setLossySource(data,name){state.lossyData=data;state.lossyName=(name||"image").replace(/\.[^.]+$/,"")||"image";setCanvas($("#lossy-original"),data);$("#run-lossy").disabled=false;$("#lossy-empty").classList.add("hidden");runLossy();}
  $("#browse-lossy").addEventListener("click",()=>$("#lossy-input").click());
  $("#lossy-input").addEventListener("change",async e=>{if(!e.target.files[0])return;try{const {image,file}=await PixelLab.loadImageFile(e.target.files[0]);const canvas=document.createElement("canvas");setLossySource(PixelLab.drawImageToCanvas(image,canvas,400),file.name);}catch(err){alert(err.message);}e.target.value="";});
  $("#lossy-dropzone").addEventListener("click",e=>{if(!e.target.closest("button"))$("#lossy-input").click();});
  $("#quant-level").addEventListener("input",()=>{$("#quant-value").textContent=$("#quant-level").value;if(state.lossyData)runLossy();});
  $("#run-lossy").addEventListener("click",runLossy);
  function runLossy(){
    if(!state.lossyData)return;
    const result=PixelLab.dctDemo(state.lossyData,Number($("#quant-level").value));
    setCanvas($("#lossy-reconstructed"),result.imageData);
    $("#mse-value").textContent=result.mse.toFixed(2);
    $("#psnr-value").textContent=Number.isFinite(result.psnr)?`${result.psnr.toFixed(2)} dB`:"∞ dB";
  }

  // Lossless text compression: show payload estimates separately from metadata overhead.
  $("#run-lossless").addEventListener("click",()=>{
    const input=$("#lossless-input").value,method=$("#lossless-method").value;
    const inputBytes=PixelLab.utf8Bytes(input);
    let encoded="",decoded="",payloadBits=0,details="";
    try{
      if(method==="rle"){
        const runs=PixelLab.rleEncode(input);decoded=PixelLab.rleDecode(runs);
        encoded=runs.map(r=>`${JSON.stringify(r.char)}×${r.count}`).join("  ");
        // A defined compact payload estimate: UTF-8 bytes per symbol + unsigned 32-bit count per run.
        payloadBits=runs.reduce((sum,r)=>sum+PixelLab.utf8Bytes(r.char)*8+32,0);
        details=`${runs.length} runs · each run modeled as UTF-8 symbol bytes + 32-bit count`;
      }else{
        const h=PixelLab.huffmanEncode(input);decoded=PixelLab.huffmanDecode(h.bits,h.tree);
        const codeList=Object.entries(h.codes).map(([ch,code])=>`${JSON.stringify(ch)}: ${code}`).join("\n");
        encoded=`Codes:\n${codeList||"(empty)"}\n\nBitstream (${h.bits.length} bits):\n${h.bits.length>600?h.bits.slice(0,600)+"…":h.bits}`;
        // Huffman payload bit count; symbol dictionary/tree overhead is intentionally excluded.
        payloadBits=h.bits.length;details=`${Object.keys(h.codes).length} symbol codes · code-table overhead excluded`;
      }
      const exact=decoded===input;
      $("#encoded-output").textContent=encoded||"(empty input)";
      $("#input-bytes").textContent=String(inputBytes);
      $("#output-bits").textContent=String(payloadBits);
      $("#compression-ratio").textContent=payloadBits===0?(inputBytes===0?"—":"∞"):((inputBytes*8/payloadBits).toFixed(2)+"×");
      $("#decode-status").textContent=`${exact?"✓ Decode verified: output exactly matches input.":"✕ Decode mismatch."} ${details}.`;
      $("#decode-status").className=`decode-status ${exact?"ok":"bad"}`;
    }catch(e){$("#decode-status").textContent=`Error: ${e.message}`;$("#decode-status").className="decode-status bad";}
  });
  $$("[data-compression-tab]").forEach(b=>b.addEventListener("click",()=>{
    const tab=b.dataset.compressionTab;
    $$("[data-compression-tab]").forEach(x=>x.classList.toggle("active",x===b));
    $("#lossy-view").classList.toggle("active",tab==="lossy");$("#lossless-view").classList.toggle("active",tab==="lossless");
  }));
  $("#run-lossless").click();
})();
