importScripts('vendor/fflate.min.js');

self.onmessage = ({data: files}) => {
  try {
    const parts = [];
    const total = files.reduce((sum,file)=>sum+file.bytes.length,0);
    const zip = new fflate.Zip((error, part, final)=>{
      if (error) throw error;
      parts.push(part);
      if (final) postMessage({blob:new Blob(parts,{type:'application/zip'})});
    });
    const chunkSize = 4 * 1024 * 1024;
    let written = 0;
    for (const {name,bytes,compress} of files) {
      const entry = compress ? new fflate.ZipDeflate(name,{level:6}) : new fflate.ZipPassThrough(name);
      zip.add(entry);
      if (!bytes.length) entry.push(bytes,true);
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        const chunk = bytes.subarray(offset,offset+chunkSize);
        entry.push(chunk,offset+chunk.length === bytes.length);
        written += chunk.length;
        postMessage({percent:Math.round(written*100/total)});
      }
    }
    zip.end();
  } catch (error) {
    postMessage({error:error.message});
  }
};
