// A depth-tested renderer for offline/first-swipe use. The indexed mesh and
// orthographic bases are derived from the exact Three.js camera keyframes.
import mesh from './room-geometry.js?v=59';
const {parts,groups,anchors,poses,steps,tones,xyz,tri}=mesh;
const smooth=(a,b,t)=>{const n=Math.max(0,Math.min(1,(t-a)/(b-a)));return n*n*(3-2*n)};
const empty=0x7fffffff;
export function softwareRoom(){
 let width=0,height=0,bytes,depth,pixels,frameTime=0;
 const v=new Float32Array(xyz.length/4*3),axis=new Float32Array(12);
 const colors=new Uint32Array(tones.length/4);
 const marks=Object.create(null);
 const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
 const color=(r,g,b)=>little?(0xff000000|b<<16|g<<8|r):(r<<24|g<<16|b<<8|255);
 function draw(first,end){
  for(let f=first*4;f<end*4;f+=4){
    const a=tri[f]*3,b=tri[f+1]*3,c=tri[f+2]*3;
    const ax=v[a],ay=v[a+1],az=v[a+2],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
    const dx=bx-ax,dy=by-ay,ux=cx-ax,uy=cy-ay,cross=dx*uy-dy*ux;
    if(cross>=-.002)continue;
    const xmin=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),xmax=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5)),
       ymin=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),ymax=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(xmin>xmax||ymin>ymax)continue;
    const m=1/cross,sx=uy*m,sy=-ux*m,qx=-dy*m,qy=dx*m,db=v[b+2]-az,dc=v[c+2]-az;
    const paint=colors[tri[f+3]],dz=sx*db+qx*dc;
    let s0=(xmin+.5-ax)*sx+(ymin+.5-ay)*sy,q0=(xmin+.5-ax)*qx+(ymin+.5-ay)*qy;
    for(let y=ymin;y<=ymax;y++,s0+=sy,q0+=qy){
      let s=s0,q=q0,z=az+s*db+q*dc,off=y*width+xmin;
      for(let x=xmin;x<=xmax;x++,s+=sx,q+=qx,z+=dz,off++){
        if(s>=-.0001&&q>=-.0001&&s+q<=1.0001&&z<depth[off]){depth[off]=z;pixels[off]=paint}
      }
    }
  }
 }
 function render(context,canvas,time,beds,wanted){
  const start=performance.now();
  if(!width){
    width=Math.min(1320,Math.max(792,Math.ceil(wanted/24)*24));height=width*17/24;
    bytes=context.createImageData(width,height);pixels=new Uint32Array(bytes.data.buffer);
    depth=new Float32Array(width*height);
  }
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const t=Math.max(0,Math.min(1,time)),phase=t*steps,i=Math.min(steps-1,Math.floor(phase)),mix=phase-i;
  const lift=smooth(.083,.226,t)*(1-smooth(.261,.365,t));
  const night=smooth(.313,.423,t)*(1-smooth(.48,.595,t));
  depth.fill(empty);pixels.fill(0);
  for(let n=0;n<colors.length;n++){
    const j=n*4,k=tones[j+3]?0:night;
    colors[n]=color((tones[j]*(1-k*.28))|0,(tones[j+1]*(1-k*.39))|0,(tones[j+2]*(1-k*.50))|0);
  }
  const step=parts.length*12;
  for(let g=0;g<parts.length;g++){
    const n=i*step+g*12,part=parts[g],idx=g*4;
    for(let j=0;j<12;j++)axis[j]=(poses[n+j]+(poses[n+step+j]-poses[n+j])*mix)/16384;
    const [ox,oy,oz,xx,xy,xz,yx,yy,yz,zx,zy,zz]=axis;
    const twins=part==='linen'&&beds===2;
    let x=anchors[g*3]*.001+(twins?.715:0),y=anchors[g*3+1]*.001+(part==='linen'?lift*.385:0),z=anchors[g*3+2]*.001;
    const center=marks[part]||(marks[part]=[0,0]);
    center[0]=ox+xx*x+yx*y+zx*z;center[1]=oy+xy*x+yy*y+zy*z;
    for(let side=0;side<(twins?2:1);side++){
      const stride=twins?.000454:.001,offset=twins?-1.11+(side?1:-1)*.715+1.11*.454:0;
      for(let l=groups[idx];l<groups[idx+1];l++){
        const j=l*4,k=l*3;
        x=xyz[j]*stride+offset;y=(xyz[j+1]+xyz[j+3]*lift)*.001;z=xyz[j+2]*.001;
        v[k]=(ox+xx*x+yx*y+zx*z)*width;v[k+1]=(oy+xy*x+yy*y+zy*z)*height;v[k+2]=oz+xz*x+yz*y+zz*z;
      }
      draw(groups[idx+2],groups[idx+3]);
    }
  }
  context.putImageData(bytes,0,0);
  frameTime=frameTime*.75+(performance.now()-start)*.25;
  return frameTime;
 }
 return {render,point:id=>marks[id],get cost(){return frameTime},dispose(){width=0;pixels=depth=bytes=null}};
}