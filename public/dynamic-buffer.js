// Reuse CPU and GPU capacity; only the current populated range is submitted.
// This does not retain game state or change vertex order / draw counts.
export function createDynamicBuffer(gl,buffer){
 let values=new Float32Array(0),capacity=0;
 return {
  upload(source){
   if(!source||!Number.isSafeInteger(source.length)||source.length<0)throw new TypeError('Invalid dynamic geometry');
   const count=source.length;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   if(count>capacity){capacity=Math.max(1024,2**Math.ceil(Math.log2(count)));values=new Float32Array(capacity);gl.bufferData(gl.ARRAY_BUFFER,values.byteLength,gl.DYNAMIC_DRAW);}
   for(let i=0;i<count;i++)values[i]=source[i];
   if(count)gl.bufferSubData(gl.ARRAY_BUFFER,0,values.subarray(0,count));
   return count;
  },get capacity(){return capacity;}
 };
}
