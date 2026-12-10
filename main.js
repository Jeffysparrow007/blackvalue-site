(function(){
  var root=document.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasG=typeof window.gsap!=='undefined';

  /* nav + mobile bar */
  var nav=document.getElementById('nav'),mbar=document.getElementById('mbar'),hero=document.querySelector('.hero');
  function onScroll(){
    var y=window.scrollY;
    nav.classList.toggle('solid',y>40);
    if(mbar&&hero) mbar.classList.toggle('show',y>hero.offsetHeight*0.7);
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* motion */
  if(hasG&&!reduce){
    gsap.registerPlugin(ScrollTrigger);
    var rs=gsap.utils.toArray('[data-r]');
    gsap.set(rs,{opacity:0,y:28});
    root.classList.remove('rv-js');
    var tl=gsap.timeline({defaults:{ease:'power3.out'}});
    tl.from('.hero-img img',{scale:1.08,duration:1.8,ease:'power2.out'},0)
      .from('[data-h]',{opacity:0,y:30,duration:.9,stagger:.1},.15)
      .from('.nav',{opacity:0,y:-16,duration:.7},.1);
    gsap.to('.hero-img img',{yPercent:8,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
    rs.forEach(function(el){
      ScrollTrigger.create({trigger:el,start:'top 88%',once:true,onEnter:function(){
        gsap.to(el,{opacity:1,y:0,duration:.9,ease:'power3.out',clearProps:'transform'});
      }});
    });
    gsap.utils.toArray('.gal .ph img').forEach(function(img){
      gsap.fromTo(img,{scale:1.12},{scale:1,ease:'none',scrollTrigger:{trigger:img,start:'top bottom',end:'bottom top',scrub:true}});
    });
  } else {
    root.classList.remove('rv-js');
  }


  /* photo strip + lightbox */
  var strip=document.getElementById('strip');
  if(strip){
    var slides=[].slice.call(strip.querySelectorAll('.sl'));
    var step=function(d){var w=slides[0].getBoundingClientRect().width+16;strip.scrollBy({left:d*w*(window.innerWidth>900?2:1),behavior:reduce?'auto':'smooth'})};
    document.getElementById('prev').onclick=function(){step(-1)};
    document.getElementById('next').onclick=function(){step(1)};
    if(hasG&&!reduce){gsap.from(slides,{opacity:0,x:80,duration:1,ease:'power3.out',stagger:.07,scrollTrigger:{trigger:strip,start:'top 85%',once:true}})}
    // drag to scroll on desktop
    var down=false,sx=0,sl=0,moved=false;
    strip.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;down=true;moved=false;sx=e.clientX;sl=strip.scrollLeft;strip.style.scrollSnapType='none'});
    window.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx;if(Math.abs(dx)>5)moved=true;strip.scrollLeft=sl-dx});
    window.addEventListener('pointerup',function(){if(!down)return;down=false;strip.style.scrollSnapType=''});
    var lb=document.getElementById('lb'),lbi=document.getElementById('lbi'),lbc=document.getElementById('lbc'),cur=0;
    function show(i){cur=(i+slides.length)%slides.length;var b=slides[cur],im=b.querySelector('img');lbi.src=b.dataset.full;lbi.alt=im.alt;lbc.textContent=im.alt+' ('+(cur+1)+' of '+slides.length+')';
      if(hasG&&!reduce)gsap.fromTo(lbi,{opacity:0,scale:.97},{opacity:1,scale:1,duration:.4,ease:'power2.out'})}
    slides.forEach(function(b,i){b.addEventListener('click',function(e){if(moved){e.preventDefault();return}show(i);if(lb.showModal)lb.showModal();else lb.setAttribute('open','')})});
    document.getElementById('lbx').onclick=function(){lb.close()};
    document.getElementById('lbp').onclick=function(){show(cur-1)};
    document.getElementById('lbn').onclick=function(){show(cur+1)};
    lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1)});
  }

  /* inside tabs */
  var tabs=document.querySelectorAll('.rowsel button'),imgs=document.querySelectorAll('.stage img');
  function pick(b){
    tabs.forEach(function(t){t.setAttribute('aria-selected',t===b?'true':'false')});
    var i=+b.dataset.img;
    imgs.forEach(function(im,k){im.classList.toggle('on',k===i)});
  }
  tabs.forEach(function(b){
    b.addEventListener('click',function(){pick(b)});
    b.addEventListener('mouseenter',function(){if(window.matchMedia('(hover:hover)').matches)pick(b)});
  });

  /* reservation form */
  var form=document.getElementById('form');if(!form)return;
  var ok=document.getElementById('ok');
  function iso(d){return d.toISOString().slice(0,10)}
  var t=new Date();t.setHours(12,0,0,0);var tm=new Date(t);tm.setDate(tm.getDate()+1);
  var from=form.pickup,to=form['return'];
  from.min=iso(tm);to.min=iso(tm);
  from.addEventListener('change',function(){
    if(!from.value)return;
    var d=new Date(from.value+'T12:00');to.min=from.value;
    var mn=new Date(d);mn.setDate(mn.getDate()+3);to.min=iso(mn);to.removeAttribute('max');
  });
  function setErr(el,msg){
    var f=el.closest('.f'),e=f.querySelector('.err');
    e.textContent=msg||'';f.classList.toggle('bad',!!msg);
    el.setAttribute('aria-invalid',msg?'true':'false');
  }
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    var bad=null,v=function(n){return (form[n].value||'').trim()};
    function chk(el,msg){setErr(el,msg);if(msg&&!bad)bad=el}
    chk(form.name,v('name').length<2?'Enter the driver\'s full name.':'');
    chk(form.phone,v('phone').replace(/\D/g,'').length<10?'Enter a phone number we can call.':'');
    chk(form.email,/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))?'':'Enter a valid email.');
    var p=v('pickup'),r=v('return'),days=0;
    if(!p)chk(from,'Choose a pick-up date.');
    else if(new Date(p+'T12:00')<tm)chk(from,'Book at least 1 day ahead. The earliest pick-up is tomorrow.');
    else chk(from,'');
    if(!r)chk(to,'Choose a return date.');
    else if(p){
      days=Math.round((new Date(r+'T12:00')-new Date(p+'T12:00'))/864e5);
      chk(to,days<1?'Return must be after pick-up.':days<3?'The minimum rental is 3 days ($900).':'');
    }
    chk(form.pax,v('pax')?'':'Choose how many passengers.');
    chk(form.city,v('city')?'':'Choose a pick-up city.');
    if(bad){bad.focus();ok.style.display='none';return}
    var data={name:v('name'),phone:v('phone'),email:v('email'),pickup:p,'return':r,city:v('city'),trip:v('trip'),pax:v('pax')};
    var body='Reservation request for the BlackValue van\n\n'+
      'Driver: '+data.name+'\nPhone: '+data.phone+'\nEmail: '+data.email+
      '\nPick-up: '+p+'\nReturn: '+r+' ('+days+' day'+(days>1?'s':'')+', $'+(days*300)+')'+
      '\nCity: '+data.city+'\nTrip: '+data.trip+', '+data.pax+' passengers'+'\n\nI will attach a photo of the front and back of my driver\'s license.';
    var href='mailto:jephthe58@gmail.com?subject='+encodeURIComponent('Van reservation: '+p+' to '+r+', '+data.city)+'&body='+encodeURIComponent(body);
    var btn=form.querySelector('button[type=submit]'),label=btn.textContent;
    function say(html,bad){ok.innerHTML=html;ok.classList.toggle('bad',!!bad);ok.style.display='block'}
    function mail(){
      say('<strong>Almost done.</strong> Your email app is opening with your request. Attach a photo of your license and press send. Your reservation stays pending until we confirm it, and nothing is charged before then. If nothing opened, email <a href="'+href+'">jephthe58@gmail.com</a> or text (786) 867-0245.');
      window.location.href=href;
    }
    btn.disabled=true;btn.textContent='Opening secure payment…';
    fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(rs){
        if(rs.status===404||rs.status===405||rs.status>=500&&rs.status!==500) throw new Error('no api');
        return rs.json().then(function(j){
          if(rs.ok&&j.url){window.location.href=j.url;return}
          say(j.error||'Something went wrong. Please call (786) 867-0245.',true);
          btn.disabled=false;btn.textContent=label;
        });
      })
      .catch(function(){btn.disabled=false;btn.textContent=label;mail()});
  });
})();
