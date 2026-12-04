(function(){
  'use strict';
  var titles={welcome:'Choose a role',home:'Request history',create:'New request',results:'Donor shortlist',response:'Record a response',profile:'Donor profile',admin:'Admin overview',lab:'Technical details'};
  var $=function(id){return document.getElementById(id)};
  var all=function(sel){return Array.from(document.querySelectorAll(sel))};
  var date=new Date();
  var localDate=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  $('date').value=localDate;
  var requestForm=$('requestForm');
  var responseForm=$('responseForm');
  var defaultDate=$('date').value;
  var technicalReturn='create';
  var draft=null;
  var selectedDonor=null;
  var responses=new Map();
  var steps=all('[data-step]');
  var selectedFilter='all';
  var model=window.BLOODLINK_MODEL;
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
    var name=card.querySelector('.donor-meta strong').textContent;
    card.querySelector('.response-btn').setAttribute('aria-label','Select '+name);
    return {card:card,name:name,group:parts[0],distance:features.distance_km,available:features.available_now===1,score:score};
  });
  if(!model){
    ['rankOrder','pipelineOrder'].forEach(function(id){
      $(id).value='nearest';
      $(id).querySelector('[value="model"]').disabled=true;
    });
  }

  function orderedDonors(donors,order){
    return donors.slice().sort(function(a,b){
      return (order==='nearest'?0:b.score-a.score)||a.distance-b.distance;
    });
  }

  function sortResults(){
    var ordered=orderedDonors(samples,$('rankOrder').value);
    $('donorList').append(...ordered.map(function(record){return record.card}),empty);
  }
  $('rankOrder').addEventListener('change',sortResults);
  sortResults();

  var topicTabs=all('[data-topic-tab]');
  function selectTopic(topic){
    topicTabs.forEach(function(tab){
      var active=tab.dataset.topicTab===topic;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      $(tab.getAttribute('aria-controls')).hidden=!active;
    });
  }

  topicTabs.forEach(function(tab,index){
    tab.addEventListener('click',function(){selectTopic(tab.dataset.topicTab)});
    tab.addEventListener('keydown',function(event){
      var targets={Home:0,End:topicTabs.length-1,ArrowLeft:index-1,ArrowRight:index+1};
      if(!Object.prototype.hasOwnProperty.call(targets,event.key))return;
      event.preventDefault();
      var next=topicTabs[(targets[event.key]+topicTabs.length)%topicTabs.length];
      selectTopic(next.dataset.topicTab);
      next.focus();
    });
  });

  var pipelineStep='request';
  var pipelineCopy={
    request:['Capture request details','The shortlist uses the blood group, component and area. The request also keeps the hospital, units, deadline and urgency for coordination.'],
    filter:['Filter the available records','Only exact group labels are matched in the supported area and component. A hospital blood bank makes clinical compatibility decisions.'],
    rank:['Order the shortlist','Switch between the model and distance to see what changes. The model estimates a simulated reply within 24 hours.'],
    record:['Save a response','The requester selects a donor and records their response. The saved status appears on the shortlist.']
  };

  function renderPipeline(){
    var input={
      group:$('pipelineGroup').value,
      component:$('pipelineComponent').value,
      area:'Vijay Nagar, Indore'
    };
    var matches=matchingDonors(input);
    var [heading,explanation]=pipelineCopy[pipelineStep];
    var showRank=pipelineStep==='rank'&&matches.length>0;
    var showRecord=pipelineStep==='record'&&matches.length>0;
    $('pipelineHeading').textContent=heading;
    $('pipelineExplanation').textContent=explanation;
    $('pipelineOrderControl').hidden=!showRank;
    $('pipelineDonors').hidden=!showRank;
    $('pipelineStatusControl').hidden=!showRecord;
    var summary;
    if(pipelineStep==='request'){
      summary=[input.group,input.component,input.area].join(' · ');
    }else if(!supportsRequest(input)){
      summary='0 matches. The records here cover whole blood in Vijay Nagar.';
    }else if(pipelineStep==='filter'||!matches.length){
      summary=samples.length+' records checked · '+matches.length+' '+(matches.length===1?'match':'matches');
    }else if(showRecord){
      var donorSelect=$('pipelineDonor');
      var previousDonor=donorSelect.value;
      var candidates=orderedDonors(matches,$('pipelineOrder').value);
      donorSelect.replaceChildren(...candidates.map(function(donor){return new Option(donor.name,donor.name)}));
      if(candidates.some(function(donor){return donor.name===previousDonor}))donorSelect.value=previousDonor;
      summary=donorSelect.value+' · '+$('pipelineStatus').value;
    }else{
      summary=matches.length+' '+(matches.length===1?'donor':'donors')+' in the shortlist';
    }
    $('pipelineSummary').textContent=summary;
    if(showRank){
      $('pipelineDonors').replaceChildren(...orderedDonors(matches,$('pipelineOrder').value).map(function(donor){
        var line=document.createElement('li');
        var name=document.createElement('strong');
        var details=document.createElement('span');
        name.textContent=donor.name;
        details.textContent=donor.distance+' km'+(model?' · '+percent(donor.score)+' estimated reply':'');
        line.append(name,details);
        return line;
      }));
    }
  }

  all('[data-pipeline-step]').forEach(function(button){
    button.addEventListener('click',function(){
      pipelineStep=button.dataset.pipelineStep;
      setChoice('[data-pipeline-step]',button);
      renderPipeline();
    });
  });
  ['pipelineGroup','pipelineComponent','pipelineOrder','pipelineDonor','pipelineStatus'].forEach(function(id){
    $(id).addEventListener('change',renderPipeline);
  });
  renderPipeline();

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

  var rankingMetrics={
    ndcg_at_k:'Rewards putting simulated responders nearer the top of the first five results.',
    precision_at_k:'Measures the share of the first five candidates who replied.',
    recall_at_k:'Measures the share of known responders retrieved in the first five results.',
    hit_at_k:'Measures how often at least one responder appears in the first five results.',
    mrr:'Rewards finding the first responder earlier in the list.'
  };

  function renderRankingComparison(){
    var metric=$('rankingMetric').value;
    $('rankingExplanation').textContent=rankingMetrics[metric];
    var methods=[['model','Predicted reply'],['availability','Availability first'],['nearest','Nearest first']];
    $('rankingBars').replaceChildren(...methods.flatMap(function(method){
      var value=model.ranking[method[0]][metric];
      var label=document.createElement('dt');
      var result=document.createElement('dd');
      var track=document.createElement('span');
      var fill=document.createElement('span');
      var score=document.createElement('strong');
      label.textContent=method[1];
      track.className='ranking-track';
      track.setAttribute('aria-hidden','true');
      fill.style.width=percent(value);
      track.append(fill);
      score.textContent=value.toFixed(3);
      result.append(track,score);
      return [label,result];
    }));
  }

  if(model){
    var numPairs=Object.values(model.pairs_by_split).reduce(function(total,count){return total+count},0);
    $('evaluationContext').textContent=numPairs.toLocaleString('en-IN')+
      ' synthetic pairs across independent train, validation and test cohorts. Ranking evaluated on '+
      model.test_requests+' held-out requests.';
    $('testAuc').textContent=model.test[model.model].roc_auc.toFixed(3);
    $('testLoss').textContent=model.test[model.model].log_loss.toFixed(3);
    $('rankingNdcg').textContent=model.ranking.model.ndcg_at_k.toFixed(3);
    $('nearestNdcg').textContent=model.ranking.nearest.ndcg_at_k.toFixed(3)+' for nearest first';
    $('rankingMetric').addEventListener('change',renderRankingComparison);
    renderRankingComparison();
    [['train','Training'],['validation','Validation'],['test','Test']].forEach(function(cohort){
      var label=document.createElement('dt'), count=document.createElement('dd');
      label.textContent=cohort[1];
      count.textContent=model.pairs_by_split[cohort[0]].toLocaleString('en-IN')+' pairs';
      $('cohortCounts').append(label,count);
    });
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
    $('rankingComparison').hidden=true;
    $('labInputs').querySelectorAll('input,button').forEach(function(control){control.disabled=true});
  }

  function normalize(s){return s.trim().toLowerCase().replace(/\s+/g,' ')}
  function supportsRequest(request){
    return request.component==='Whole blood'&&normalize(request.area)==='vijay nagar, indore';
  }

  function matchingDonors(request){
    return supportsRequest(request)?samples.filter(function(donor){return donor.group===request.group}):[];
  }

  function renderResults(){
    var matched=matchingDonors(draft);
    var visible=0;
    samples.forEach(function(s){
      var show=matched.includes(s)&&(selectedFilter==='all'||selectedFilter==='available'&&s.available||selectedFilter==='nearby'&&s.distance<=5);
      s.card.hidden=!show;if(show)visible++;
    });
    $('resultsTitle').textContent=visible+' '+(visible===1?'match':'matches');
    $('resultsContext').textContent=draft.hospital+' · '+draft.group+' · '+draft.component+' · '+draft.units;
    empty.hidden=visible!==0;
    if(!supportsRequest(draft)){
      empty.textContent='Records are available for whole-blood requests in Vijay Nagar, Indore. Edit the request to change the component or area.';
    }else if(!matched.length){
      empty.textContent='No fictional donor records share this blood group. You can edit the request to review another group.';
    }else{
      empty.textContent='No donors match this filter. Select All matches to see the full shortlist.';
    }
    all('[data-filter]').forEach(function(b){var on=b.dataset.filter===selectedFilter;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
    samples.forEach(function(donor){
      var response=responses.get(donor);
      var button=donor.card.querySelector('.response-btn');
      button.textContent=response||'Select donor';
      button.setAttribute('aria-label',response?'View response from '+donor.name+': '+response:'Select '+donor.name);
      button.classList.toggle('has-response',Boolean(response));
    });
  }

  function updateHistory(){
    var line=document.createElement('div');
    line.className='request-line';
    var group=document.createElement('div');
    group.className='group-badge';
    group.textContent=draft.group;
    var details=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small');
    name.textContent=draft.hospital;
    meta.textContent=draft.units+' · '+draft.component+' · '+draft.date;
    details.append(name,meta);
    var state=document.createElement('span');
    state.className='status';
    state.textContent=responses.size?responses.size+' '+(responses.size===1?'response':'responses')+' logged':'Shortlisted';
    line.append(group,details,state);
    $('draftHistory').replaceChildren(line);
    $('draftHistory').hidden=false;
    $('historyEmpty').hidden=true;
  }

  function showResponseReceipt(response){
    responseForm.hidden=Boolean(response);
    $('responseReceipt').hidden=!response;
    $('receiptStatus').textContent=response?selectedDonor.name+' · '+response:'';
  }

  function renderResponse(){
    var donor=selectedDonor;
    var response=responses.get(donor);
    $('responseInitials').textContent=donor.card.querySelector('.donor-avatar').textContent;
    $('responseName').textContent=donor.name;
    $('responseDonorDetails').textContent=donor.card.querySelector('.donor-meta p').textContent;
    $('responseOutcome').value=response||'Awaiting reply';
    var fields=[
      ['Hospital',draft.hospital],
      ['Blood needed',draft.group+' · '+draft.component+' · '+draft.units],
      ['Required by',draft.date],
      ['Urgency',draft.urgency]
    ];
    if(draft.note)fields.push(['Coordination note',draft.note]);
    $('responseRequestDetails').replaceChildren(...fields.flatMap(function(field){
      var label=document.createElement('dt'),value=document.createElement('dd');
      label.textContent=field[0]; value.textContent=field[1];
      return [label,value];
    }));
    showResponseReceipt(response);
  }

  function availableScreen(id){
    if(!Object.prototype.hasOwnProperty.call(titles,id))return 'create';
    if(id==='results'&&!draft)return 'create';
    if(id==='response'&&!selectedDonor)return draft?'results':'create';
    return id;
  }

  function showScreen(id,focus){
    var currentStep=steps.findIndex(function(step){return step.dataset.step===id});
    $('requestSteps').hidden=currentStep===-1;
    steps.forEach(function(step,index){
      step.classList.toggle('complete',index<currentStep);
      if(index===currentStep)step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    });
    all('.screen').forEach(function(s){var active=s.id===id;s.classList.toggle('active',active);s.hidden=!active});
    var navScreen=currentStep===-1?id:'create';
    all('.nav-btn,.bottom-btn').forEach(function(b){var on=b.dataset.screen===navScreen;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    $('toast').classList.remove('show');
    $('crumb').textContent=titles[id];document.title=titles[id]+' | BloodLink AI';
    if(id==='results')renderResults();
    if(id==='response')renderResponse();
    if(id==='home')$('historyShortlist').hidden=!draft;
    if(id==='lab'){
      var target=availableScreen(technicalReturn);
      $('labBack').dataset.screen=target;
      $('labBack').textContent=target==='results'?'Back to shortlist':'Back to request';
    }
    window.scrollTo({top:0,behavior:'auto'});
    if(focus){var h=$(id).querySelector('h1,h2');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}}
  }

  function navigate(id){
    id=availableScreen(id);
    if(location.hash!=='#'+id){
      var url=new URL(location.href);
      url.hash=id;
      history.pushState(null,'',url.href);
    }
    showScreen(id,true);
  }

  function fromLocation(){
    var requested=location.hash.slice(1)||'create';
    var id=availableScreen(requested);
    if(requested!==id){
      var url=new URL(location.href);
      url.hash=id;
      history.replaceState(null,'',url.href);
    }
    showScreen(id,false);
  }
  window.addEventListener('popstate',fromLocation);window.addEventListener('hashchange',fromLocation);
  function setChoice(selector,chosen){all(selector).forEach(function(b){var on=b===chosen;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))})}
  ['.role','.urgent'].forEach(function(sel){var active=document.querySelector(sel+'.active');if(active)setChoice(sel,active)});
  all('.nav-btn,.bottom-btn').forEach(function(b){if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.textContent.trim())});
  document.addEventListener('click',function(e){
    var nav=e.target.closest('[data-screen]');
    if(nav){
      if(nav.dataset.screen==='lab'){
        technicalReturn=$('results').classList.contains('active')?'results':'create';
        if(nav.dataset.topic)selectTopic(nav.dataset.topic);
      }
      navigate(nav.dataset.screen);
      return;
    }
    var role=e.target.closest('.role');if(role){setChoice('.role',role);return}
    var urgent=e.target.closest('.urgent');if(urgent){setChoice('.urgent',urgent);return}
    var filter=e.target.closest('[data-filter]');if(filter){selectedFilter=filter.dataset.filter;renderResults();return}
    var select=e.target.closest('.response-btn');
    if(select){
      var card=select.closest('.donor-card');
      selectedDonor=samples.find(function(donor){return donor.card===card});
      navigate('response');
      return;
    }
    var mini=e.target.closest('.mini');
    if(mini&&mini.closest('.incoming-card')){
      var accepted=mini.classList.contains('accept'),status=document.createElement('span');status.className='status'+(accepted?' good':'');status.textContent=accepted?'Accepted':'Declined';mini.closest('.inline-actions').replaceChildren(status);toast('Response updated.');return;
    }
    if(mini&&mini.closest('.report')){mini.textContent='Reviewed';mini.disabled=true;toast('Report marked reviewed.')}
  });
  $('enterApp').addEventListener('click',function(){
    var role=document.querySelector('.role.active').dataset.role;
    navigate(role==='donor'?'profile':role==='admin'?'admin':'create');
  });

  requestForm.addEventListener('submit',function(e){
    e.preventDefault();
    var nextDraft={
      group:$('group').value,
      component:$('component').value,
      area:$('area').value.trim(),
      hospital:$('hospital').value.trim(),
      date:$('date').value,
      units:$('units').value,
      urgency:document.querySelector('.urgent.active').textContent,
      note:$('note').value.trim()
    };
    if(!nextDraft.hospital||!nextDraft.area){
      toast('Enter a hospital and area.');
      (!nextDraft.hospital?$('hospital'):$('area')).focus();
      return;
    }
    if(!draft||Object.keys(nextDraft).some(function(key){return nextDraft[key]!==draft[key]})){
      responses.clear();
      selectedDonor=null;
    }
    draft=nextDraft;
    selectedFilter='all';
    $('rankOrder').value=model?'model':'nearest';
    sortResults();
    updateHistory();
    navigate('results');
  });

  responseForm.addEventListener('submit',function(event){
    event.preventDefault();
    var response=$('responseOutcome').value;
    responses.set(selectedDonor,response);
    updateHistory();
    showResponseReceipt(response);
    $('receiptTitle').focus();
  });

  $('editResponse').addEventListener('click',function(){
    showResponseReceipt(null);
    $('responseOutcome').focus();
  });

  $('newRequest').addEventListener('click',function(){
    draft=null;
    selectedDonor=null;
    responses.clear();
    requestForm.reset();
    $('requestExtras').open=false;
    $('date').value=defaultDate;
    setChoice('.urgent',all('.urgent')[1]);
    navigate('create');
  });

  function wireToggle(id,label){var el=$(id);el.addEventListener('click',function(){var on=el.classList.toggle('on');el.setAttribute('aria-pressed',String(on));if(id==='availabilityToggle')el.parentElement.querySelector('div div').textContent=on?'Profile visible':'Profile hidden';toast(label+' '+(on?'enabled':'paused'))})}
  wireToggle('availabilityToggle','Donor availability');wireToggle('notifyToggle','Notifications');
  $('themeToggle').addEventListener('click',function(){var current=document.documentElement.dataset.theme|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var next=current==='dark'?'light':'dark';document.documentElement.dataset.theme=next;this.setAttribute('aria-label','Switch to '+(next==='dark'?'light':'dark')+' theme');toast((next==='dark'?'Dark':'Light')+' theme')});
  var toastTimer;function toast(msg){var t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove('show')},2600)}
  fromLocation();
})();
