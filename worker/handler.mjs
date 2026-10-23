// Read-only Worker ESM: no database, filesystem, upstream fetch or write endpoint.
export function createHandler(assets,securityHeaders){
 return {
  async fetch(request){
   const headers=new Headers(securityHeaders);
   headers.set('Content-Type','text/plain; charset=utf-8');
   if(!['GET','HEAD'].includes(request.method)){
    headers.set('Allow','GET, HEAD');return new Response('Método não permitido.',{status:405,headers});
   }
   const pathname=new URL(request.url).pathname;
   const asset=assets.get(pathname==='/'?'/index.html':pathname);
   if(!asset)return new Response(request.method==='HEAD'?null:'Não encontrado.',{status:404,headers});
   headers.set('Content-Type',asset.type);headers.set('ETag',asset.etag);
   if(request.headers.get('If-None-Match')===asset.etag)return new Response(null,{status:304,headers});
   headers.set('Content-Length',String(asset.length));
   const body=request.method==='HEAD'?null:Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));
   return new Response(body,{status:200,headers});
  }
 };
}
