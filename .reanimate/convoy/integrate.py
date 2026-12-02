from pathlib import Path
import re
for p in Path('.').rglob('index.html'):
 if '.reanimate' in p.parts or 'assets' in p.parts:continue
 s=p.read_text('utf8')
 s=s.replace('</head>','<link rel="stylesheet" href="/assets/convoy/identity.css"/><script src="/assets/convoy/identity.js"></script></head>')
 s=re.sub(r'<div class="nav-brand w-embed"><svg.*?</svg></div>','<div class="nav-brand convoy-wordmark" role="img" aria-label="TheRS Convoy"></div>',s,count=1,flags=re.S)
 s=s.replace('title="Lando Home"', 'title="TheRS Convoy – Home"')
 s=s.replace('<div class="page-ln4-svg w-embed"><canvas data-rive-ln4></canvas></div>','<div class="page-ln4-svg convoy-monogram" role="img" aria-label="TRS"></div>')
 s=s.replace('<div class="transition-w"><div class="transition-rive w-embed"><canvas data-rive-primary></canvas></div>', '<div class="transition-w convoy-transition"><div class="convoy-screen" role="img" aria-label="TRS"></div>')
 s=s.replace('>Load Norris<','>Enter TheRS Convoy<')
 if p==Path('index.html'):
  s=re.sub(r'<title>.*?</title>', '<title>TheRS Convoy — Porsche 911 GT3 RS</title>',s,count=1)
  s=s.replace('<h1 class="screen-reader">Lando Norris</h1><h2 class="screen-reader">2025 Mclaren Formula 1 Driver</h2>','<h1 class="screen-reader">TheRS Convoy</h1><h2 class="screen-reader">Porsche 911 GT3 RS</h2>')
  s=re.sub(r'<img src="[^"]*ln4-lando-norris-text-mobile.svg"[^>]+>', '<img src="/assets/convoy/wordmark.png" alt="TheRS Convoy" class="image"/>',s)
  s=s.replace('data-gl="head"','role="img" aria-label="Porsche 911 GT3 RS with an animated rear engine cutaway" data-gl="head"',1)
  s=s.replace('</head>','<link rel="preload" as="image" href="/assets/convoy/gt3rs.webp"/><link rel="preload" as="image" href="/assets/convoy/gt3rs-engine.webp"/></head>')
 p.write_text(s,'utf8')
p=next(Path('assets/lando.itsoffbrand.io/dev-js').glob('*05.js'))
s=p.read_text('utf8')
a,b=s.index('class O9{'),s.index('var t5=VA')
h=s[a:b]
i=h.index('this.defaultRenderTarget=new');j=h.index('this.cameraTransformGroup=new',i)
h=h[:i]+h[j:]
i=h.index('this.headDefault=new');j=h.index('document.addEventListener("disco"',i)
h=h[:i]+'''[this.renderPlane.mesh.material.uniforms.tDefaultDiffuse.value,this.renderPlane.mesh.material.uniforms.tHelmet.value]=window.Convoy.textures(OJ),'''+h[j:]
h=h.replace('this.lightingDefault=new N9,this.defaultScene.add(this.lightingDefault.instance),','')
h=h.replace(',onUpdate:()=>{this.headDefault.uniforms.uHelmetHover.value=this.renderPlane.mesh.material.uniforms.uHelmetHover.value}','')
h=re.sub(r'responsive\(\)\{.*?\}transition\(\)', 'responsive(){this.camera.position.z=3}transition()',h)
h=re.sub(r'm.fromTo\(this.helmet.wireframeMeshMaterial.*?\}\}\),','',h)
h=h.replace('this.defaultRenderTarget.setSize(this.gl.sizes.width*this.gl.sizes.pixelRatio,this.gl.sizes.height*this.gl.sizes.pixelRatio),this.headDefault.resize(),','')
h=h.replace('this.camera.updateProjectionMatrix()}setScroll()', 'this.camera.updateProjectionMatrix(),this.renderPlane.mesh.material.uniforms.uAspect.value=this.camera.aspect}setScroll()')
i=h.index('renderPipeline(){');j=h.index('this.renderPlane.mesh.material.uniforms.uTime.value=this.gl.time.elapsed',i)
h=h[:i]+'''renderPipeline(){}update(){if(!this.isRendering)return;'''+h[j:]
h=h.replace('this.renderPlane.mesh.material.uniforms.tHelmet.value=this.helmet.renderTarget.texture,','')
h=h.replace('vec4 textureDefaultDiffuse = texture2D(tDefaultDiffuse, vUv);','''// Both rear views share a 3:2 registration frame, centered in the hero.
              float photoHeight = min(0.92, 0.97 * uAspect / 1.5);
              vec2 photoUv = (vUv - 0.5) * vec2(uAspect / 1.5, 1.0) / photoHeight + 0.5;
              vec4 textureDefaultDiffuse = texture2D(tDefaultDiffuse, photoUv);
              vec2 shadowUv = (photoUv - vec2(.494,.098)) / vec2(.35,.023);
              background *= 1.0 - .21 * exp(-dot(shadowUv,shadowUv));''')
h=h.replace('vec4 textureHelmet = texture2D(tHelmet, vUv);','vec4 textureHelmet = texture2D(tHelmet, photoUv);')
s=s[:a]+h+s[b:]
i=s.index('async function BL()');j=s.index('var xU,mj=',i)
s=s[:i]+'''async function BL(){return xJ}function EL(){window.Convoy.cover(ZK)}function H$(){window.Convoy.reveal(ZK)}'''+s[j:]
p.write_text(s,'utf8')
