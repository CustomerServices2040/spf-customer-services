(()=>{
  let governorates={
  "all": {
    "name": "إجمالي المحافظات",
    "staff": 169,
    "phone": "",
    "total": 358448,
    "transactions": 245917,
    "community": 483,
    "field": 40136,
    "proactive": 5549,
    "selfService": 29788,
    "appointments": 183158,
    "whatsapp": 36575,
    "qr": 48165
  },
  "muscat": {
    "name": "مسقط",
    "staff": 30,
    "phone": "92826502",
    "total": 89086,
    "transactions": 73348,
    "community": 12,
    "field": 1777,
    "proactive": 107,
    "selfService": 4732,
    "appointments": 41100,
    "whatsapp": 9110,
    "qr": 4749
  },
  "dhofar": {
    "name": "ظفار",
    "staff": 31,
    "phone": "91411529",
    "total": 37076,
    "transactions": 23210,
    "community": 63,
    "field": 7843,
    "proactive": 1309,
    "selfService": 2879,
    "appointments": 19950,
    "whatsapp": 1772,
    "qr": 4232
  },
  "north_batinah": {
    "name": "شمال الباطنة",
    "staff": 25,
    "phone": "91405009",
    "total": 46487,
    "transactions": 34689,
    "community": 48,
    "field": 6324,
    "proactive": 74,
    "selfService": 3492,
    "appointments": 31025,
    "whatsapp": 1860,
    "qr": 3399
  },
  "south_batinah": {
    "name": "جنوب الباطنة",
    "staff": 16,
    "phone": "97875819",
    "total": 47495,
    "transactions": 27089,
    "community": 79,
    "field": 8208,
    "proactive": 620,
    "selfService": 5076,
    "appointments": 17846,
    "whatsapp": 6423,
    "qr": 11708
  },
  "dakhiliyah": {
    "name": "الداخلية",
    "staff": 13,
    "phone": "98247110",
    "total": 22660,
    "transactions": 15716,
    "community": 44,
    "field": 3773,
    "proactive": 482,
    "selfService": 1417,
    "appointments": 16995,
    "whatsapp": 1228,
    "qr": 2556
  },
  "north_sharqiyah": {
    "name": "شمال الشرقية",
    "staff": 13,
    "phone": "79374268",
    "total": 23215,
    "transactions": 13942,
    "community": 61,
    "field": 1920,
    "proactive": 34,
    "selfService": 1071,
    "appointments": 8611,
    "whatsapp": 6187,
    "qr": 1642
  },
  "south_sharqiyah": {
    "name": "جنوب الشرقية",
    "staff": 10,
    "phone": "98064862",
    "total": 21181,
    "transactions": 13219,
    "community": 30,
    "field": 1994,
    "proactive": 1652,
    "selfService": 1732,
    "appointments": 13389,
    "whatsapp": 2554,
    "qr": 7920
  },
  "dhahirah": {
    "name": "الظاهرة",
    "staff": 9,
    "phone": "97875695",
    "total": 23089,
    "transactions": 16006,
    "community": 42,
    "field": 1878,
    "proactive": 751,
    "selfService": 3430,
    "appointments": 13021,
    "whatsapp": 982,
    "qr": 4023
  },
  "buraimi": {
    "name": "البريمي",
    "staff": 11,
    "phone": "99375880",
    "total": 28323,
    "transactions": 19690,
    "community": 27,
    "field": 4327,
    "proactive": 60,
    "selfService": 3735,
    "appointments": 13072,
    "whatsapp": 484,
    "qr": 3260
  },
  "musandam": {
    "name": "مسندم",
    "staff": 7,
    "phone": "97875635",
    "total": 8991,
    "transactions": 5881,
    "community": 19,
    "field": 769,
    "proactive": 189,
    "selfService": 1739,
    "appointments": 4125,
    "whatsapp": 394,
    "qr": 2709
  },
  "wusta": {
    "name": "الوسطى",
    "staff": 4,
    "phone": "92008589",
    "total": 10845,
    "transactions": 3127,
    "community": 58,
    "field": 1323,
    "proactive": 271,
    "selfService": 485,
    "appointments": 4024,
    "whatsapp": 5581,
    "qr": 1967
  }
};
  const totalStaff=governorates.all.staff,averageStaff=totalStaff/11,maxStaff=Math.max(...Object.entries(governorates).filter(([key])=>key!=="all").map(([,item])=>item.staff));
  const mapButtons=[...document.querySelectorAll("[data-governorate]")];
  const governorateSelect=document.getElementById("governorateSelect");
  const formatPhone=value=>"+968 "+value.slice(0,4)+" "+value.slice(4);

  function showGovernorate(key,focusInspector=false){
    const item=governorates[key];if(!item)return;
    const isAll=key==="all";
    const difference=Math.round(Math.abs((item.staff-averageStaff)/averageStaff)*100);
    const comparison=isAll?"شبكة المحافظات كاملة":difference<5?"قريب من المتوسط":item.staff>averageStaff?"أعلى بـ "+difference+"%":"أقل بـ "+difference+"%";
    document.querySelector(".inspector-title small").textContent=isAll?"شبكة دوائر الحماية الاجتماعية":"دائرة الحماية الاجتماعية";
    document.getElementById("governorateName").textContent=isAll?item.name:"محافظة "+item.name;
    document.getElementById("governorateStaff").textContent=item.staff.toLocaleString("en-US");
    document.getElementById("governorateShare").textContent=isAll?"100%":(item.staff/totalStaff*100).toFixed(1)+"%";
    document.getElementById("governorateComparison").textContent=comparison;
    document.getElementById("governorateBar").style.width=isAll?"100%":Math.max(13,item.staff/maxStaff*100)+"%";
    const contact=document.getElementById("governorateWhatsapp");
    contact.hidden=isAll;
    if(!isAll){document.getElementById("governoratePhone").textContent=formatPhone(item.phone);contact.href="https://wa.me/968"+item.phone;contact.setAttribute("aria-label","فتح واتساب محافظة "+item.name)}
    document.getElementById("governorateTotalWork").textContent=item.total.toLocaleString("en-US");
    document.getElementById("govTransactions").textContent=item.transactions.toLocaleString("en-US");
    document.getElementById("govAppointments").textContent=item.appointments.toLocaleString("en-US");
    document.getElementById("govWhatsapp").textContent=item.whatsapp.toLocaleString("en-US");
    document.getElementById("govField").textContent=item.field.toLocaleString("en-US");
    document.getElementById("govProactive").textContent=item.proactive.toLocaleString("en-US");
    document.getElementById("govSelfService").textContent=item.selfService.toLocaleString("en-US");
    document.getElementById("govCommunity").textContent=item.community.toLocaleString("en-US");
    document.getElementById("govQr").textContent=item.qr.toLocaleString("en-US");
    governorateSelect.value=key;
    mapButtons.forEach(button=>{
      const active=button.dataset.governorate===key;
      button.classList.toggle("active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    if(focusInspector&&window.innerWidth<900)document.getElementById("governorateInspector").scrollIntoView({behavior:"smooth",block:"start"});
  }
  mapButtons.forEach(button=>button.addEventListener("click",()=>showGovernorate(button.dataset.governorate,true)));
  governorateSelect.addEventListener("change",()=>showGovernorate(governorateSelect.value));
  showGovernorate("all");

  const panel=document.getElementById("boardModePanel");
  const appShell=document.querySelector(".app-shell");
  const openButton=document.getElementById("boardModeButton");
  const closeButton=document.getElementById("exitBoardMode");
  if(!panel||!openButton||!closeButton)return;
  const slides=[...panel.querySelectorAll(".board-slide")];
  const progress=document.getElementById("boardProgress");
  const position=document.getElementById("boardPosition");
  const previous=document.getElementById("boardPrevious");
  const next=document.getElementById("boardNext");
  let boardIndex=0;

  progress.innerHTML=slides.map((slide,index)=>'<button type="button" aria-label="فتح الشريحة '+(index+1)+': '+slide.dataset.boardTitle+'"></button>').join("");
  const progressButtons=[...progress.querySelectorAll("button")];

  function showBoardSlide(index){
    boardIndex=Math.max(0,Math.min(index,slides.length-1));
    slides.forEach((slide,i)=>{
      const active=i===boardIndex;
      slide.classList.toggle("active",active);
      slide.hidden=!active;
    });
    progressButtons.forEach((button,i)=>{
      button.classList.toggle("active",i===boardIndex);
      button.setAttribute("aria-current",i===boardIndex?"step":"false");
    });
    position.innerHTML='<b dir="ltr">'+String(boardIndex+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0")+"</b><span> · "+slides[boardIndex].dataset.boardTitle+"</span>";
    previous.disabled=boardIndex===0;
    next.disabled=boardIndex===slides.length-1;
  }
  function openBoardMode(){
    if(document.body.classList.contains("editing"))return;
    document.body.classList.add("board-mode");
    document.body.style.overflow="hidden";
    appShell?.setAttribute("inert","");
    panel.setAttribute("aria-hidden","false");
    showBoardSlide(0);
    closeButton.focus();
  }
  function closeBoardMode(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    document.body.classList.remove("board-mode");
    document.body.style.overflow="";
    appShell?.removeAttribute("inert");
    panel.setAttribute("aria-hidden","true");
    openButton.focus();
  }
  openButton.addEventListener("click",openBoardMode);
  closeButton.addEventListener("click",closeBoardMode);
  previous.addEventListener("click",()=>showBoardSlide(boardIndex-1));
  next.addEventListener("click",()=>showBoardSlide(boardIndex+1));
  progressButtons.forEach((button,index)=>button.addEventListener("click",()=>showBoardSlide(index)));
  document.getElementById("boardFullscreen").addEventListener("click",()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else panel.requestFullscreen?.();
  });
  document.getElementById("printBoardMode").addEventListener("click",()=>{
    document.body.classList.add("board-print");
    window.print();
  });
  window.addEventListener("afterprint",()=>document.body.classList.remove("board-print"));
  document.addEventListener("keydown",event=>{
    if(!document.body.classList.contains("board-mode"))return;
    if(event.key==="Escape"){closeBoardMode();return}
    if(event.key==="ArrowLeft")showBoardSlide(boardIndex+1);
    if(event.key==="ArrowRight")showBoardSlide(boardIndex-1);
  });
  showBoardSlide(0);
})();
