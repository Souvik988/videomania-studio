import p from 'puppeteer-core';
const exe=process.argv[2];
for (const args of [['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu'],['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu'],['--use-angle=d3d11','--enable-gpu','--use-adapter-luid=0,1']]) {
 const b=await p.launch({executablePath:exe,headless:true,args}); const g=await b.newPage();
 console.log(args[0],await g.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'});if(!c)return 'none';const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)})); await b.close(); }
