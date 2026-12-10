/* Booking calendar: confirmed rentals are crossed out and can't be picked. 3-day minimum, no maximum. */
(function(){
  var box=document.getElementById('cal');if(!box)return;
  var form=document.getElementById('form'),from=form.pickup,to=form['return'],hint=document.getElementById('cal-hint');
  var MIN=3,booked={},start=null,end=null;
  function pad(n){return n<10?'0'+n:''+n}
  function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function add(s,n){var d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)}
  function diff(a,b){return Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)}
  var now=new Date();now.setHours(12,0,0,0);var tomorrow=add(iso(now),1);
  var view=new Date(now.getFullYear(),now.getMonth(),1,12);
  var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function fmt(s){var d=new Date(s+'T12:00');return MONTHS[d.getMonth()].slice(0,3)+' '+d.getDate()+', '+d.getFullYear()}
  function clear(a,b){for(var d=a;d<=b;d=add(d,1))if(booked[d])return false;return true}
  function say(t,bad){hint.textContent=t;hint.classList.toggle('bad',!!bad)}
  function sync(){
    from.value=start||'';to.value=end||'';
    from.dispatchEvent(new Event('change'));
    document.getElementById('f-from-show').textContent=start?fmt(start):'Choose on the calendar';
    document.getElementById('f-to-show').textContent=end?fmt(end):(start?'Now pick the return date':'Choose on the calendar');
  }
  function month(y,m){
    var first=new Date(y,m,1,12),days=new Date(y,m+1,0).getDate(),lead=first.getDay();
    var h='<div class="cal-m"><div class="cal-t">'+MONTHS[m]+' '+y+'</div><div class="cal-g">';
    'SMTWTFS'.split('').forEach(function(c){h+='<span class="cal-w" aria-hidden="true">'+c+'</span>'});
    for(var i=0;i<lead;i++)h+='<span></span>';
    for(var d=1;d<=days;d++){
      var s=y+'-'+pad(m+1)+'-'+pad(d),cls='cal-d',dis=false,lbl=fmt(s);
      if(s<tomorrow){cls+=' past';dis=true}
      else if(booked[s]){cls+=' booked';dis=true;lbl+=', booked'}
      if(start&&s===start)cls+=' sel';
      if(end&&s===end)cls+=' sel';
      if(start&&end&&s>start&&s<end)cls+=' in';
      h+='<button type="button" class="'+cls+'" data-d="'+s+'"'+(dis?' disabled':'')+' aria-label="'+lbl+'">'+d+'</button>';
    }
    return h+'</div></div>';
  }
  function render(){
    var a=new Date(view),b=new Date(view.getFullYear(),view.getMonth()+1,1,12);
    var atMin=view.getFullYear()===now.getFullYear()&&view.getMonth()===now.getMonth();
    box.innerHTML='<div class="cal-nav"><button type="button" class="cal-p" aria-label="Previous month"'+(atMin?' disabled':'')+'>&#8249;</button><button type="button" class="cal-n" aria-label="Next month">&#8250;</button></div>'+
      '<div class="cal-ms">'+month(a.getFullYear(),a.getMonth())+month(b.getFullYear(),b.getMonth())+'</div>'+
      '<div class="cal-key"><span><i class="k-sel"></i>Your dates</span><span><i class="k-booked">15</i>Booked</span></div>';
  }
  box.addEventListener('click',function(e){
    var t=e.target;
    if(t.closest('.cal-p')){view.setMonth(view.getMonth()-1);render();return}
    if(t.closest('.cal-n')){view.setMonth(view.getMonth()+1);render();return}
    var b=t.closest('.cal-d');if(!b||b.disabled)return;
    var d=b.dataset.d;
    if(!start||end||d<=start){start=d;end=null;say('Now tap your return date. The minimum rental is 3 days.')}
    else if(!clear(start,d)){start=d;end=null;say('Those dates include a booked day. We started over from the date you tapped.',true)}
    else if(diff(start,d)<MIN){say('The minimum rental is 3 days. Pick '+fmt(add(start,MIN))+' or later.',true);return}
    else{end=d;var n=diff(start,end);say(n+' days, $'+(n*300)+'. Tap another date to start over.')}
    sync();render();
  });
  render();sync();
  fetch('/api/availability').then(function(r){return r.json()}).then(function(j){
    (j.booked||[]).forEach(function(r){for(var d=r.from;d<=r.to;d=add(d,1))booked[d]=1});
    if(start&&(booked[start]||(end&&!clear(start,end)))){start=end=null;sync()}
    render();
  }).catch(function(){});
})();
