#!/usr/bin/env python3
"""Generate lightweight WebP display copies; preserve original media for zoom."""
from pathlib import Path
from PIL import Image, ImageOps
import json, re, subprocess

roots=[Path("dist")]+([Path("public")] if Path("public/images").is_dir() else [])
mapping={}
totals={}
for root in roots:
    originals=[p for folder in ("habits","fitness","budget") for p in sorted((root/"images"/folder).iterdir()) if re.fullmatch(r"\d{2}\.(png|webp)",p.name)]
    assert len(originals)==15, (root,len(originals))
    meta={}
    original_bytes=preview_bytes=thumb_bytes=0
    for p in originals:
        original_bytes+=p.stat().st_size
        with Image.open(p) as im:
            im=ImageOps.exif_transpose(im).convert("RGB")
            for variant,limit,quality in (("preview",(1280,1600),86),("thumb",(256,256),80)):
                q=p.with_name(p.stem+"."+variant+".webp")
                copy=im.copy()
                copy.thumbnail(limit,Image.Resampling.LANCZOS)
                copy.save(q,"WEBP",quality=quality,method=6)
                key="/"+p.relative_to(root).as_posix()
                url="/"+q.relative_to(root).as_posix()
                meta.setdefault(key,{})[variant]=url
                if variant=="preview":
                    meta[key].update(w=copy.width,h=copy.height)
                    preview_bytes+=q.stat().st_size
                else:thumb_bytes+=q.stat().st_size
                with Image.open(q) as check: check.verify()
    if root==Path("dist"):mapping=meta
    totals[str(root)]={"original_bytes":original_bytes,"preview_bytes":preview_bytes,"thumb_bytes":thumb_bytes}
    assert preview_bytes<original_bytes, totals
    assert thumb_bytes<preview_bytes, totals

# Store known image dimensions and URLs so the display reserves its actual size.
jsonmap=json.dumps(mapping,ensure_ascii=False,separators=(",",":"))
def patch_bundle(p):
    s=p.read_text()
    if p.suffix==".tsx":
        if "const tlOptimizedMedia" not in s:
            anchor="function ProductGallery("
            s=s.replace(anchor,"const tlOptimizedMedia: Record<string, {preview:string;thumb:string;w:number;h:number}> = "+jsonmap+"\n"+anchor,1)
        s=s.replace('poster={current.poster}', 'poster={current.poster ? (tlOptimizedMedia[current.poster]?.preview || current.poster) : undefined}')
        s=s.replace('src={current.src} alt={current.alt} loading="lazy"', 'src={tlOptimizedMedia[current.src]?.preview || current.src} width={tlOptimizedMedia[current.src]?.w} height={tlOptimizedMedia[current.src]?.h} alt={current.alt} loading="lazy" decoding="async"')
        s=s.replace("src={shot.kind==='video'?shot.poster:shot.src} alt=\"\" loading=\"lazy\"", "src={tlOptimizedMedia[(shot.kind==='video'?shot.poster:shot.src)||'']?.thumb || (shot.kind==='video'?shot.poster:shot.src)} alt=\"\" loading=\"lazy\" decoding=\"async\"")
    else:
        if "const tlOptimizedMedia=" not in s:
            s=s.replace("function TLProductGallery(","const tlOptimizedMedia="+jsonmap+";\nfunction TLProductGallery(",1)
        s=s.replace('poster:current.poster,controls:true','poster:tlOptimizedMedia[current.poster]?.preview||current.poster,controls:true')
        s=s.replace('src:current.src,alt:current.alt,loading:"lazy"','src:tlOptimizedMedia[current.src]?.preview||current.src,width:tlOptimizedMedia[current.src]?.w,height:tlOptimizedMedia[current.src]?.h,alt:current.alt,loading:"lazy",decoding:"async"')
        s=s.replace('src:shot.kind==="video"?shot.poster:shot.src,alt:"",loading:"lazy"','src:tlOptimizedMedia[shot.kind==="video"?shot.poster:shot.src]?.thumb||(shot.kind==="video"?shot.poster:shot.src),alt:"",loading:"lazy",decoding:"async"')
    assert "tlOptimizedMedia[current.src]" in s, p
    assert "heroReady" not in s, p
    p.write_text(s)
    if p.suffix==".js":subprocess.run(["node","--check",str(p)],check=True)

for p in [Path("src/App.tsx"),Path("dist/assets/index-cpanel-media-v1.js"),Path("dist/assets/index-media-preview-v1.js")]:
    if p.exists():patch_bundle(p)
for root in roots:
    for slug in ("habit-goal-tracker","fitness-tracker","budget-planner"):
        for p in [root/slug/"index.html",root/(slug+".html")]:
            if not p.exists():continue
            s=p.read_text()
            # Only replace actual display tags; original paths inside media[] remain for zoom.
            def html_image(m):
                tag=m.group(0)
                match=re.search(r'src="([^"]+)"',tag)
                if not match or match[1] not in mapping:return tag
                info=mapping[match[1]]
                thumb='alt=""' in tag
                tag=tag.replace(match[1],info["thumb" if thumb else "preview"],1)
                if not thumb:tag=tag.replace("<img ","<img width=\""+str(info["w"])+"\" height=\""+str(info["h"])+"\" decoding=\"async\" ",1)
                else:tag=tag.replace("<img ","<img decoding=\"async\" ",1)
                return tag
            s=re.sub(r'<img\b[^>]*>',html_image,s)
            if "const tlOptimizedMedia=" not in s:
                s=s.replace(" let index=0,lastFocus=null;"," const tlOptimizedMedia="+jsonmap+";\n let index=0,lastFocus=null;")
            s=s.replace("video.poster=item.poster;","video.poster=tlOptimizedMedia[item.poster]?.preview||item.poster;")
            s=s.replace("img.src=item.src;img.alt=item.title;","const optimized=tlOptimizedMedia[item.src];img.src=optimized?.preview||item.src;img.decoding='async';if(optimized){img.width=optimized.w;img.height=optimized.h}img.alt=item.title;")
            assert "large.src=item.src" in s and "tlOptimizedMedia[item.src]" in s,p
            p.write_text(s)
        for p in [root/slug/"checkout/index.html",root/slug/"checkout.html"]:
            if not p.exists():continue
            s=p.read_text()
            for url,info in mapping.items():
                s=s.replace('"'+url+'"','"'+info["thumb"]+'"')
            p.write_text(s)
    # Bust the changed bundle assets, not unrelated payment/admin scripts.
    for p in [root/"index.html"]:
        if p.exists():
            s=p.read_text()
            s=re.sub(r'(index-(?:cpanel-media|media-preview)-v1\.js)(?:\?v=[^"]*)?"',r'\1?v=optimized-media-5"',s)
            p.write_text(s)
if Path("index.html").exists():
    s=Path("index.html").read_text()
    Path("index.html").write_text(s)
Path("MEDIA_OPTIMIZATION.json").write_text(json.dumps(totals,indent=2)+"\n")
print(json.dumps(totals,indent=2))
