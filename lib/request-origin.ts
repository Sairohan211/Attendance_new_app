/** Same-origin mutation guard, including when Next normalizes a local request URL behind a proxy. */
export function sameOriginMutation(request:Request):boolean {
  if(request.headers.get('sec-fetch-site')==='cross-site')return false;
  const origin=request.headers.get('origin');
  if(!origin)return true;
  try {
    const source=new URL(origin),target=new URL(request.url);
    if(source.origin!==origin||!['http:','https:'].includes(source.protocol))return false;
    if(source.origin===target.origin)return true;
    const host=request.headers.get('host');
    const forwarded=request.headers.get('x-forwarded-proto');
    const protocol=forwarded==='http'||forwarded==='https'?`${forwarded}:`:target.protocol;
    return !!host&&source.host.toLowerCase()===host.toLowerCase()&&source.protocol===protocol;
  }catch{return false;}
}
