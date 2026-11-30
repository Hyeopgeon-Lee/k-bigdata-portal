// Small hand-built Wasm module for testing the real WASI host without the external compiler.
// It writes an explicit byte sequence; it is NOT a C compiler or a C correctness test.
const u=n=>{const a=[];do{let b=n&127;n>>>=7;a.push(b|(n?128:0));}while(n);return a;};
const enc=new TextEncoder(),str=s=>[...u(enc.encode(s).length),...enc.encode(s)],sec=(id,a)=>[id,...u(a.length),...a];
export function outputWasm(text,loop=false){
 const out=enc.encode(text),data=new Uint8Array(8+out.length);new DataView(data.buffer).setUint32(0,8,true);new DataView(data.buffer).setUint32(4,out.length,true);data.set(out,8);
 const code=loop?[0,3,64,12,0,11,11]:[0,65,1,65,0,65,1,65,0,16,0,26,11];
 return Uint8Array.from([0,97,115,109,1,0,0,0,
 ...sec(1,[2,96,4,127,127,127,127,1,127,96,0,0]),
 ...sec(2,[1,...str('wasi_snapshot_preview1'),...str('fd_write'),0,0]),
 ...sec(3,[1,1]),...sec(5,[1,1,1,1]),
 ...sec(7,[2,...str('memory'),2,0,...str('_start'),0,1]),
 ...sec(10,[1,...u(code.length),...code]),...sec(11,[1,0,65,0,11,...u(data.length),...data])]);
}
