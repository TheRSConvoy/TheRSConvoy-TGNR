from pathlib import Path
css=Path('assets/convoy/identity.css')
s=css.read_text('utf-8-sig').replace('background:currentColor;','background:currentColor;\n  transition:color var(--animation-default);',1)
s=s.replace("background:#212620;mask:url('/assets/convoy/trs.png') center / contain no-repeat;", """background:#212620;mask:url('/assets/convoy/trs.png') center / contain no-repeat;
  animation:convoy-draw 1100ms cubic-bezier(.65,.05,0,1) infinite;""")
i=s.index('.convoy-transition[data-phase="exit"]')
s=s[:i]+'''/* A diagonal erase and redraw follows the forward rake of the TRS lettering. */
@keyframes convoy-draw {
  0%,18%,94%,100% {clip-path:polygon(-30% 0,130% 0,100% 100%,-60% 100%);transform:translateX(0)}
  48% {clip-path:polygon(130% 0,130% 0,100% 100%,100% 100%);transform:translateX(3%)}
  49% {clip-path:polygon(-30% 0,-30% 0,-60% 100%,-60% 100%);transform:translateX(-3%)}
}
'''+s[i:]
s=s.replace("gt3rs.webp","gt3rs-fixed.webp").replace("gt3rs-engine.webp","gt3rs-cutaway.webp")
s+='''
/* Independent contour scan for browsers using the CSS hero. */
.gl-fallback [data-gl="head"]::before {
  content:"";position:absolute;inset:0;pointer-events:none;
  background:url('/assets/convoy/engine-lines.webp') center / min(95vw,136vh) auto no-repeat;
  opacity:.12;
  mask-image:repeating-linear-gradient(to bottom,transparent 0%,transparent 12%,#000 24%,transparent 25%);
  mask-size:100% 200%;
  animation:convoy-blueprint 1s linear infinite;
}
@keyframes convoy-blueprint {
  from {mask-position:0 50%}
  to {mask-position:0 0%}
}
@media (prefers-reduced-motion:reduce) {
  .convoy-screen::after,.gl-fallback [data-gl="head"]::before {animation:none}
  .convoy-wordmark,.convoy-monogram {transition-duration:0s}
}
'''
css.write_text(s,'utf8')
p=Path('assets/convoy/identity.js');p.write_text(p.read_text('utf-8-sig').replace("['gt3rs', 'gt3rs-engine']", "['gt3rs-fixed', 'gt3rs-cutaway', 'engine-lines']"),'utf8')
p=Path('index.html');p.write_text(p.read_text('utf8').replace('/gt3rs.webp','/gt3rs-fixed.webp').replace('/gt3rs-engine.webp','/gt3rs-cutaway.webp'),'utf8')
p=next(Path('assets/lando.itsoffbrand.io/dev-js').glob('*05.js'));s=p.read_text('utf8')
a,b=s.index('class O9{'),s.index('var t5=VA')
hero=s[a:b]
def patch(old,new):
 global hero
 assert hero.count(old)==1,old
 hero=hero.replace(old,new)
patch('tHelmet:new YA(null)','tHelmet:new YA(null),tEngineLines:new YA(null)')
patch('uniform sampler2D tHelmet;', 'uniform sampler2D tHelmet;\n            uniform sampler2D tEngineLines;')
patch('this.renderPlane.mesh.material.uniforms.tHelmet.value]=window.Convoy.textures','this.renderPlane.mesh.material.uniforms.tHelmet.value,this.renderPlane.mesh.material.uniforms.tEngineLines.value]=window.Convoy.textures')
patch('              vec2 shadowUv = (photoUv - vec2(.494,.098)) / vec2(.35,.023);\n              background *= 1.0 - .21 * exp(-dot(shadowUv,shadowUv));\n','')
patch('vec3 base = mix(background, textureDefaultDiffuse.rgb, textureDefaultDiffuse.a);','''vec3 base = mix(background, textureDefaultDiffuse.rgb, textureDefaultDiffuse.a);

              // Engine contours are registered to the cutaway. The sawtooth moves
              // downward in photo space once per second, independently of tCursorEffect.
              float contours = texture2D(tEngineLines, photoUv).a;
              float scan = pow(fract((1.0 - photoUv.y) * 2.15 - uTime), 4.0);
              float ink = contours * textureDefaultDiffuse.a * (0.017 + 0.10 * scan);
              base = mix(base, vec3(0.82, 0.86, 0.80), ink);''')
patch('uniforms.uTime.value=this.gl.time.elapsed','uniforms.uTime.value=window.Convoy.reducedMotion.matches?0:this.gl.time.elapsed')
p.write_text(s[:a]+hero+s[b:],'utf8')
