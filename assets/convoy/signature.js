/* Alves 34: same canvas boxes, colour inputs, scroll range and hero cues as the original. */
window.Convoy.signature = (() => {
  const palette = {color_lime:'#d2ff00', 'color_dark-green-tint-2':'#535450', 'color_grey-on-track':'#b9bbad'};
  let paths;
  function strokes() {
    return paths ||= fetch('/assets/convoy/alves.svg').then(r=>r.text()).then(text=>{
      const svg = new DOMParser().parseFromString(text,'image/svg+xml');
      return Array.from(svg.querySelectorAll('[data-pen]'), element=>{
        const outline = new Path2D(element.getAttribute('d'));
        const pen = element.getAttribute('data-pen');
        element.setAttribute('d',pen);
        return {outline, pen:new Path2D(pen), length:element.getTotalLength(), number:element.hasAttribute('data-number')};
      });
    });
  }

  return function mount(canvas, instances, isHero, onEnter, onScroll) {
    if (canvas.riveInstance) return;
    const ctx = canvas.getContext('2d');
    const data = canvas.dataset;
    const scrub = data.riveStateMachine === 'signature_scroll';
    const home = data.riveScrolltriggerTarget === '.hero-rive-tracker';
    const target = data.riveScrolltriggerTarget ? document.querySelector(data.riveScrolltriggerTarget) || canvas : canvas;
    const color = palette[data.riveInput] || palette.color_lime;
    const reduced = window.Convoy.reducedMotion;
    let progress = 0, frame = 0, drawing, disposed = false;
    function draw() {
      if (!drawing || !canvas.width || !canvas.height) return;
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const scale = home ? Math.min(canvas.width/1030,canvas.height/544)
                         : Math.min(canvas.width/1096,canvas.height/406);
      ctx.translate(canvas.width/2, canvas.height/2);
      ctx.scale(scale,scale);
      if (home) {
        // Center the rotated ink, not the white margins in the original scan.
        ctx.translate(-24,-65);
        ctx.rotate(-14*Math.PI/180);
      }
      ctx.translate(-572,-219);
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineCap = ctx.lineJoin = 'round';
      // The pinned hero releases at (0.50 / 0.70) of the original tracker.
      const split = home ? 5/7 : .79;
      // A scrubbed signature must stay in sync with the car, even with reduced motion.
      const t = !scrub && reduced.matches ? 1 : progress;
      const times = [.035, .335, .525, split, split+.46*(1-split),split+.73*(1-split),1];
      drawing.forEach(({outline,pen,length,number},i)=>{
        const local = (t-times[i])/(times[i+1]-times[i]);
        if (local<=0) return;
        ctx.save();
        if (number) {
          ctx.translate(913,295);
          const magnification = canvas.clientWidth < 320 ? 1.85 : 1.5;
          ctx.scale(magnification,magnification);
          ctx.translate(-913,-295);
        }
        if (local>=1) { ctx.fill(outline,'evenodd'); ctx.restore(); return; }
        ctx.clip(outline,'evenodd');
        ctx.lineWidth = number ? 13 : 43;
        ctx.setLineDash([length * local, length+100]);
        ctx.stroke(pen);
        ctx.restore();
      });
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio,2);
      const w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr);
      if (w && h && (canvas.width!==w || canvas.height!==h)) {
        canvas.width=w;canvas.height=h;draw();
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const input = {
      name:'scroll',
      get value(){return progress*1000},
      set value(v){
        // The shared onEnter callback writes zero after onUpdate on a fast jump.
        // Follow the measured position instead, even on a single wheel event.
        const position = canvas.riveScrollControl?.scrollTrigger?.progress ?? v/1000;
        progress = Math.max(0,Math.min(1,position));
        draw();
      }
    };
    const player = {
      isPlaying:false,
      resizeDrawingSurfaceToCanvas:resize,
      stateMachineInputs:()=>[input],
      play(){
        if(disposed || this.isPlaying) return;
        this.isPlaying=true;
        if(scrub) return;
        const start=performance.now()-progress*1750;
        const tick=now=>{
          if(disposed || !this.isPlaying) return;
          progress=Math.min(1,Math.max(0,(now-start)/1750));
          draw();
          if(progress<1) frame=requestAnimationFrame(tick);
          else this.isPlaying=false;
        };
        frame=requestAnimationFrame(tick);
      },
      pause(){cancelAnimationFrame(frame);this.isPlaying=false},
      cleanup(){disposed=true;this.pause();observer.disconnect()}
    };
    canvas.riveInstance=player;
    canvas.riveInputs=[input];
    instances.push(player);
    resize();
    strokes().then(value=>{if(!disposed){drawing=value;draw()}});
    if (scrub) {
      onScroll(canvas,player,target);
      input.value = progress*1000;
    }
    else if (isHero(canvas)) data.heroAnimation='true';
    else if (data.riveInstantPlay==='true') player.play();
    else onEnter(canvas,player,target);
  };
})();
