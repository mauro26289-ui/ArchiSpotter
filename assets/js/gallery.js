/* Visor independiente: no altera la fotografía ni el viewport del splash. */
      (function () {
        var hero = document.getElementById('explore-hero');
        var viewer = document.getElementById('photo-viewer');
        var photo = document.getElementById('photo-viewer-image');
        var close = document.getElementById('photo-viewer-close');
        var hint = document.getElementById('photo-viewer-hint');
        var monumentTrigger = document.getElementById('monument-photo-trigger');
        var prev = document.getElementById('photo-viewer-prev'), next = document.getElementById('photo-viewer-next'), count = document.getElementById('photo-viewer-count');
        var words = {es:['Pellizca para ampliar · Arrastra para explorar','Desliza para cambiar de foto','Foto anterior','Foto siguiente','Cerrar imagen'],
                     en:['Pinch to zoom · Drag to explore','Swipe to change photo','Previous photo','Next photo','Close image'],
                     it:['Pizzica per ingrandire · Trascina per esplorare','Scorri per cambiare foto','Foto precedente','Foto successiva','Chiudi immagine']};
        var inGallery = false, swipe = null;
        function choices() { return inGallery ? Array.from(document.querySelectorAll('#monument-photo-choices button')) : []; }
        function current() { var b = choices(); for (var i = 0; i < b.length; i++) if (b[i].getAttribute('aria-pressed') === 'true') return i; return 0; }
        function syncNav() {
          var b = choices(), many = b.length > 1, w = words[document.documentElement.lang] || words.es;
          prev.hidden = next.hidden = count.hidden = !many;
          prev.setAttribute('aria-label', w[2]); next.setAttribute('aria-label', w[3]); close.setAttribute('aria-label', w[4]);
          if (many) count.textContent = (current() + 1) + ' / ' + b.length;
          hint.textContent = many ? w[1] + ' · ' + w[0].split(' · ')[0] : w[0];
        }
        function go(step) {
          var b = choices(); if (b.length < 2) return;
          var i = (current() + step + b.length) % b.length;
          b[i].click();  // the monument page changes photo and credit too
          var src = document.getElementById('monument-photo').getAttribute('src');
          photo.style.transition = 'none'; photo.style.opacity = '0';
          photo.src = src; reset(); syncNav();
          requestAnimationFrame(function () { photo.style.transition = 'opacity .18s ease'; photo.style.opacity = '1'; });
        }
        var returnFocus = hero;
        var points = new Map();
        var scale = 1, x = 0, y = 0, startDistance = 0, startScale = 1;
        var startMid = null, startX = 0, startY = 0, lastTap = 0;
        function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
        function bounds() {
          var naturalW = photo.naturalWidth || 1, naturalH = photo.naturalHeight || 1;
          var fit = Math.min(viewer.clientWidth / naturalW, viewer.clientHeight / naturalH);
          var renderedW = naturalW * fit, renderedH = naturalH * fit;
          return { x:Math.max(0,(renderedW*scale-viewer.clientWidth)/2), y:Math.max(0,(renderedH*scale-viewer.clientHeight)/2) };
        }
        function paint() {
          var b = bounds();
          x = clamp(x,-b.x,b.x); y = clamp(y,-b.y,b.y);
          photo.style.transform = 'translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
        }
        function reset() { scale=1; x=0; y=0; points.clear(); paint(); }
        function openViewerFrom(source, trigger) {
          if (!source || !source.getAttribute('src')) return;
          returnFocus = trigger;
          photo.src = window.DimmiThumbs ? window.DimmiThumbs.full(source) : (source.currentSrc || source.src);
          photo.alt = source.alt || '';
          viewer.setAttribute('aria-label', source.alt || 'Fotografía ampliada');
          viewer.hidden=false;
          inGallery = trigger === monumentTrigger;
          photo.style.opacity = '1';
          reset();
          syncNav();
          hint.hidden=false;
          close.focus({preventScroll:true});
        }
        function openViewer() { openViewerFrom(hero.querySelector('img'),hero); }
        function openMonumentViewer() { openViewerFrom(document.getElementById('monument-photo'),monumentTrigger); }
        function closeViewer() {
          points.clear();
          viewer.hidden=true;
          photo.removeAttribute('src');
          if(returnFocus && returnFocus.isConnected) returnFocus.focus({preventScroll:true});
        }
        hero.addEventListener('click',openViewer);
        monumentTrigger.addEventListener('click',openMonumentViewer);
        monumentTrigger.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openMonumentViewer();}});
        hero.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openViewer();}});
        close.addEventListener('click',closeViewer);
        prev.addEventListener('click',function(){go(-1);});
        next.addEventListener('click',function(){go(1);});
        document.addEventListener('keydown',function(e){if(viewer.hidden)return;if(e.key==='Escape')closeViewer();else if(e.key==='ArrowLeft')go(-1);else if(e.key==='ArrowRight')go(1);});
        photo.addEventListener('load',paint);
        function geometry() {
          var a=Array.from(points.values());
          if(a.length<2)return null;
          return { distance:Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y), mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2} };
        }
        function restart() {
          var g=geometry();
          startScale=scale;startX=x;startY=y;
          if(g){startDistance=Math.max(1,g.distance);startMid=g.mid;}
          else if(points.size===1){startMid=Array.from(points.values())[0];}
        }
        viewer.addEventListener('pointerdown',function(e){
          if(e.target===close||e.target===prev||e.target===next)return;
          e.preventDefault();
          viewer.setPointerCapture(e.pointerId);
          points.set(e.pointerId,{x:e.clientX,y:e.clientY});
          swipe = points.size===1&&scale===1&&choices().length>1 ? {x:e.clientX,y:e.clientY,id:e.pointerId,dx:0} : null;
          restart();
          hint.hidden=true;
        });
        viewer.addEventListener('pointermove',function(e){
          if(!points.has(e.pointerId))return;
          points.set(e.pointerId,{x:e.clientX,y:e.clientY});
          var g=geometry();
          if(g){
            scale=clamp(startScale*g.distance/startDistance,1,5);
            x=startX+g.mid.x-startMid.x;
            y=startY+g.mid.y-startMid.y;
          } else if(swipe&&swipe.id===e.pointerId&&scale===1) {
            swipe.dx=e.clientX-swipe.x;
            if(Math.abs(swipe.dx)>Math.abs(e.clientY-swipe.y)){photo.style.transition='none';photo.style.transform='translate3d('+swipe.dx+'px,0,0)';}
            return;
          } else if(points.size===1&&scale>1) {
            x=startX+e.clientX-startMid.x;
            y=startY+e.clientY-startMid.y;
          }
          paint();
        });
        function end(e){
          if(!points.has(e.pointerId))return;
          if(swipe&&swipe.id===e.pointerId){var dx=swipe.dx;swipe=null;if(Math.abs(dx)>60&&scale===1){points.delete(e.pointerId);go(dx<0?1:-1);return;}photo.style.transition='transform .2s ease';paint();}
          else if(points.size>1)swipe=null;
          points.delete(e.pointerId);
          restart();
        }
        viewer.addEventListener('pointerup',end);
        viewer.addEventListener('pointercancel',end);
        viewer.addEventListener('lostpointercapture',end);
        viewer.addEventListener('dblclick',function(e){
          if(e.target===close)return;
          scale=scale>1?1:2.5;
          if(scale===1){x=0;y=0;}
          paint();
        });
        viewer.addEventListener('touchend',function(e){
          if(e.touches.length!==0||e.changedTouches.length!==1)return;
          var now=Date.now();
          if(now-lastTap<290){scale=scale>1?1:2.5;if(scale===1){x=0;y=0;}paint();lastTap=0;}
          else lastTap=now;
        },{passive:true});
        viewer.addEventListener('wheel',function(e){
          e.preventDefault();
          scale=clamp(scale*(e.deltaY<0?1.12:.89),1,5);
          if(scale===1){x=0;y=0;}
          paint();
        },{passive:false});
        window.addEventListener('resize',function(){if(!viewer.hidden)paint();},{passive:true});
      })();
