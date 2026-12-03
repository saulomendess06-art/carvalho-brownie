import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','public');
const policy="default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'none'; font-src 'self' https://fonts.gstatic.com; img-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; upgrade-insecure-requests";
const digest=name=>'sha384-'+createHash('sha384').update(readFileSync(path.join(root,name))).digest('base64');
let html=readFileSync(path.join(root,'index.html'),'utf8');
html=html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/g,'').replace(/\s*<meta name="referrer"[^>]*>/g,'');
html=html.replace('<meta charset="UTF-8">',`<meta charset="UTF-8">\n  <meta http-equiv="Content-Security-Policy" content="${policy}">\n  <meta name="referrer" content="no-referrer">`);
html=html.replace(/<script\b[^>]*src="(store|security|app)\.js"[^>]*><\/script>/g,(_,name)=>`<script src="${name}.js" integrity="${digest(name+'.js')}" crossorigin="anonymous" defer></script>`);
// catalog.js is served from the product database at runtime, so it cannot carry a fixed digest.
html=html.replace(/<script\b[^>]*src="catalog\.js"[^>]*><\/script>/g,'<script src="catalog.js" defer></script>');
html=html.replace(/<link\b[^>]*href="style\.css"[^>]*>/g,`<link rel="stylesheet" href="style.css" integrity="${digest('style.css')}" crossorigin="anonymous">`);
writeFileSync(path.join(root,'index.html'),html);
const headers={
 'Content-Security-Policy':policy+"; frame-ancestors 'none'",
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'Referrer-Policy':'no-referrer',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Strict-Transport-Security':'max-age=31536000',
 'Cache-Control':'no-cache'
};
mkdirSync(path.join(root,'../build'),{recursive:true});
writeFileSync(path.join(root,'../build/security-headers.json'),JSON.stringify(headers,null,2)+'\n');
console.log('Generated CSP, enforced response-header configuration and SHA-384 integrity digests.');
