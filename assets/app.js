(function(){
  'use strict';
  var titles={welcome:'Choose a demo role',home:'Overview',create:'New request',results:'Sample donors',profile:'Donor profile',admin:'Admin overview',lab:'Model lab'};
  var $=function(id){return document.getElementById(id)};
  var all=function(sel){return Array.from(document.querySelectorAll(sel))};
  var date=new Date();
  var localDate=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  $('date').value=localDate;
  var draft={group:'B+',component:'Whole blood',area:'Vijay Nagar, Indore',hospital:'Bombay Hospital, Indore',date:localDate,units:'2 units'};
  var selectedFilter='all';
  var model=window.BLOODLINK_MODEL;
  var defaultDraft={...draft};
  var featureLabels={
    distance_km:'Distance', available_now:'Availability',
    prior_response_rate:'Past reply rate', days_since_active:'Recency'
  };

  function contributions(features){
    return model.features.map(function(name,index){return features[name]*model.weights[index]});
  }
  function predict(terms){
    var logOdds=terms.reduce(function(total,term){return total+term},model.intercept);
    return 1/(1+Math.exp(-logOdds));
  }
  function percent(value){return (value*100).toFixed(1)+'%'}

  var cards=all('#donorList .donor-card');
  var empty=document.createElement('div');empty.className='empty';empty.hidden=true;empty.setAttribute('role','status');$('donorList').appendChild(empty);
  var samples=cards.map(function(card){
    var parts=card.querySelector('.donor-meta p').textContent.split(' · ');
    var features={
      distance_km:parseFloat(parts[1]),
      available_now:Number(card.dataset.available),
      prior_response_rate:Number(card.dataset.priorResponse),
      days_since_active:Number(card.dataset.inactiveDays)
    };
    var score=model?predict(contributions(features)):0;
    if(model)card.querySelector('.donor-score').textContent=percent(score);
    return {card:card,group:parts[0],distance:features.distance_km,available:features.available_now===1,score:score};
  });
  if(!model){
    $('rankOrder').value='nearest';
    $('rankOrder').querySelector('[value="model"]').disabled=true;
  }

  function sortResults(){
    var nearest=$('rankOrder').value==='nearest';
    var ordered=samples.slice().sort(function(a,b){
      return (nearest?0:b.score-a.score)||a.distance-b.distance;
    });
    $('donorList').append(...ordered.map(function(record){return record.card}),empty);
  }
  $('rankOrder').addEventListener('change',sortResults);
  sortResults();

  var labFields=['lab-distance','lab-prior','lab-days'];
  function renderLab(){
    var [distance,prior,days]=labFields.map(function(id){return Number($(id).value)});
    $('lab-distance-value').textContent=distance.toFixed(1)+' km';
    $('lab-prior-value').textContent=prior+'%';
    $('lab-days-value').textContent=String(days);
    if(!model)return;
    var terms=contributions({
      distance_km:distance,
      available_now:Number($('lab-available').checked),
      prior_response_rate:prior/100,
      days_since_active:days
    });
    var score=predict(terms);
    $('labScore').textContent=percent(score);
    $('labMobileScore').textContent=percent(score);
    $('predictionFill').style.transform='scaleX('+score+')';
    var labels=['Intercept',...model.features.map(function(name){return featureLabels[name]})];
    var rows=[model.intercept,...terms].flatMap(function(value,index){
      var label=document.createElement('dt'), amount=document.createElement('dd');
      label.textContent=labels[index];
      amount.textContent=(value>0?'+':'')+value.toFixed(2);
      return [label,amount];
    });
    $('labTerms').replaceChildren(...rows);
  }
  $('labInputs').addEventListener('input',renderLab);
  $('labInputs').addEventListener('submit',function(event){event.preventDefault()});
  $('labInputs').addEventListener('reset',function(){requestAnimationFrame(renderLab)});
  renderLab();

  if(model){
    var numPairs=Object.values(model.pairs_by_split).reduce(function(total,count){return total+count},0);
    $('evaluationContext').textContent=numPairs.toLocaleString('en-IN')+
      ' synthetic pairs across independent train, validation and test cohorts. Ranking evaluated on '+
      model.test_requests+' held-out requests.';
    $('testAuc').textContent=model.test[model.model].roc_auc.toFixed(3);
    $('testLoss').textContent=model.test[model.model].log_loss.toFixed(3);
    $('rankingNdcg').textContent=model.ranking.model.ndcg_at_k.toFixed(3);
    $('nearestNdcg').textContent=model.ranking.nearest.ndcg_at_k.toFixed(3)+' for nearest first';
    var names={
      logistic_regression:'Logistic regression', random_forest:'Random forest',
      hist_gradient_boosting:'Histogram gradient boosting', constant_prior:'Constant prior'
    };
    Object.entries(model.validation).sort(function(a,b){return a[1].log_loss-b[1].log_loss}).forEach(function(entry){
      var [name,metrics]=entry;
      var tr=document.createElement('tr'), heading=document.createElement('th');
      heading.scope='row';
      heading.textContent=names[name]+(name===model.model?' (selected)':'');
      tr.append(heading);
      [metrics.log_loss,metrics.roc_auc].forEach(function(value){
        var td=document.createElement('td');
        td.textContent=value.toFixed(4);
        tr.append(td);
      });
      $('modelComparison').append(tr);
    });
  }else{
    $('evaluationContext').textContent='The synthetic model snapshot is unavailable.';
    $('labInputs').querySelectorAll('input,button').forEach(function(control){control.disabled=true});
  }

  function normalize(s){return s.trim().toLowerCase().replace(/\s+/g,' ')}
  function renderResults(){
    var supported=draft.component==='Whole blood'&&normalize(draft.area)==='vijay nagar, indore';
    var matched=0,visible=0;
    samples.forEach(function(s){
      var matches=supported&&s.group===draft.group;
      if(matches)matched++;
      var show=matches&&(selectedFilter==='all'||selectedFilter==='available'&&s.available||selectedFilter==='nearby'&&s.distance<=5);
      s.card.hidden=!show;if(show)visible++;
    });
    $('resultsTitle').textContent=visible+' sample donor '+(visible===1?'record':'records');
    $('resultsContext').textContent=draft.group+' · '+draft.component+' · '+draft.area+' · Required '+draft.date+' | Fictional distances';
    empty.hidden=visible!==0;
    empty.textContent=!supported?'This demo only has whole-blood sample records for Vijay Nagar, Indore. No results have been generated for this request.':!matched?'No sample records with this exact blood group. A hospital blood bank must determine actual compatibility.':'No sample donors match this filter. Try All sample matches.';
    all('[data-filter]').forEach(function(b){var on=b.dataset.filter===selectedFilter;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  }
  function showScreen(id,focus){
    if(!Object.prototype.hasOwnProperty.call(titles,id))id='home';
    all('.screen').forEach(function(s){var active=s.id===id;s.classList.toggle('active',active);s.hidden=!active});
    all('.nav-btn,.bottom-btn').forEach(function(b){var on=b.dataset.screen===id;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    $('toast').classList.remove('show');
    $('crumb').textContent=titles[id];document.title=titles[id]+' | BloodLink AI';
    if(id==='results')renderResults();
    window.scrollTo({top:0,behavior:'auto'});
    if(focus){var h=$(id).querySelector('h1,h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}
  }
  function navigate(id){
    if(location.hash!=='#'+id){
      var url=new URL(location.href);
      url.hash=id;
      history.pushState(null,'',url.href);
    }
    showScreen(id,true);
  }
  function fromLocation(){showScreen(location.hash.slice(1)||'home',false)}
  window.addEventListener('popstate',fromLocation);window.addEventListener('hashchange',fromLocation);
  function setChoice(selector,chosen){all(selector).forEach(function(b){var on=b===chosen;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))})}
  ['.role','.urgent'].forEach(function(sel){var active=document.querySelector(sel+'.active');if(active)setChoice(sel,active)});
  all('.nav-btn,.bottom-btn').forEach(function(b){b.setAttribute('aria-label',b.textContent.trim())});
  document.addEventListener('click',function(e){
    var scenario=e.target.closest('[data-scenario]');
    if(scenario){loadScenario(scenario.dataset.scenario);return}
    var nav=e.target.closest('[data-screen]');if(nav){navigate(nav.dataset.screen);return}
    var role=e.target.closest('.role');if(role){setChoice('.role',role);return}
    var urgent=e.target.closest('.urgent');if(urgent){setChoice('.urgent',urgent);return}
    var filter=e.target.closest('[data-filter]');if(filter){selectedFilter=filter.dataset.filter;renderResults();return}
    var send=e.target.closest('.response-btn');if(send&&!send.disabled){send.textContent='Simulated';send.disabled=true;toast('Demo action recorded. No donor was contacted.');return}
    var mini=e.target.closest('.mini');
    if(mini&&mini.closest('.incoming-card')){
      var accepted=mini.classList.contains('accept'),status=document.createElement('span');status.className='status'+(accepted?' good':'');status.textContent=accepted?'Accepted (demo)':'Declined (demo)';mini.closest('.inline-actions').replaceChildren(status);toast('Sample response updated.');return;
    }
    if(mini&&mini.closest('.report')){mini.textContent='Reviewed (demo)';mini.disabled=true;toast('Sample report marked reviewed.')}
  });
  $('enterApp').addEventListener('click',function(){var role=document.querySelector('.role.active').dataset.role;$('contact').value='';navigate(role==='donor'?'profile':role==='admin'?'admin':'home')});
  function loadScenario(scenario){
    $('requestForm').reset();
    Object.entries(defaultDraft).forEach(function(entry){$(entry[0]).value=entry[1]});
    if(scenario==='empty')$('group').value='AB−';
    setChoice('.urgent',all('.urgent')[1]);
    $('rankOrder').value=model?'model':'nearest';
    sortResults();
    $('requestForm').requestSubmit();
  }

  $('requestForm').addEventListener('submit',function(e){
    e.preventDefault();
    var nextDraft={group:$('group').value,component:$('component').value,area:$('area').value.trim(),hospital:$('hospital').value.trim(),date:$('date').value,units:$('units').value};
    if(!nextDraft.hospital||!nextDraft.area){
      toast('Enter a sample hospital and area.');
      (!nextDraft.hospital?$('hospital'):$('area')).focus();
      return;
    }
    draft=nextDraft;
    $('contact').value='';selectedFilter='all';
    cards.forEach(function(card){var b=card.querySelector('.response-btn');b.textContent='Simulate request';b.disabled=false});
    var line=document.createElement('div');line.className='request-line';
    var group=document.createElement('div');group.className='group-badge';group.textContent=draft.group;
    var details=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small');name.textContent=draft.hospital;meta.textContent=draft.units+' · '+draft.component+' · '+draft.date;details.append(name,meta);
    var state=document.createElement('span');state.className='status';state.textContent='Demo draft';line.append(group,details,state);$('draftHistory').replaceChildren(line);$('draftHistory').hidden=false;
    navigate('results');toast('Sample draft prepared. Nothing has been shared.');
  });
  function wireToggle(id,label){var el=$(id);el.addEventListener('click',function(){var on=el.classList.toggle('on');el.setAttribute('aria-pressed',String(on));if(id==='availabilityToggle')el.parentElement.querySelector('div div').textContent=on?'Demo visibility enabled':'Demo visibility paused';toast(label+' '+(on?'enabled':'paused')+' in this demo')})}
  wireToggle('availabilityToggle','Donor availability');wireToggle('notifyToggle','Notifications');
  $('themeToggle').addEventListener('click',function(){var current=document.documentElement.dataset.theme|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var next=current==='dark'?'light':'dark';document.documentElement.dataset.theme=next;this.setAttribute('aria-label','Switch to '+(next==='dark'?'light':'dark')+' theme');toast((next==='dark'?'Dark':'Light')+' theme')});
  var toastTimer;function toast(msg){var t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove('show')},2600)}
  fromLocation();
})();
