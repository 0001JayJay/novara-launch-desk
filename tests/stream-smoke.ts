// Real end-to-end smoke test: requires OPENAI_API_KEY and outbound API access from this process.
export {};
const base=process.env.API_URL||'http://127.0.0.1:8787';
const response=await fetch(`${base}/api/launch/stream`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
 productName:'Smoke test launch',businessName:'Novara Demo',productBrief:'Launch a small web product with a clear landing page, a lead form, analytics, and a short announcement. Review readiness and prepare an email and WhatsApp message.',
 audience:'Small business owners looking for a professional website',launchDate:'2027-01-15',constraints:'Keep scope small; no unsupported claims.',assets:'Logo, screenshots and draft copy are available.',websiteUrl:'https://example.com',channels:['Email','WhatsApp']
})});
if(!response.ok)throw new Error(`HTTP ${response.status}: ${await response.text()}`);
const reader=response.body!.getReader(),decoder=new TextDecoder();let buffer='',tool=false,delta=false,done=false;
while(true){const {value,done:ended}=await reader.read();if(ended)break;buffer+=decoder.decode(value,{stream:true});const parts=buffer.split('\n\n');buffer=parts.pop()||'';for(const p of parts){const event=p.match(/^event: (.+)$/m)?.[1];const data=p.match(/^data: (.+)$/m)?.[1];if(!event||!data)continue;const d=JSON.parse(data);if(event==='tool_progress'){tool=true;console.log('TOOL EVENT:',d.message);}if(event==='text_delta'){delta=true;process.stdout.write(d.delta);}if(event==='error')throw new Error(d.message);if(event==='done')done=true;}}
console.log('\nSTREAM CHECK:',{toolProgressEvent:tool,modelTextDelta:delta,done});
if(!tool||!delta||!done)throw new Error('Required tool progress + model text delta + done event were not all received.');
