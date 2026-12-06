(()=>{
  let governorates={
  "all": {
    "name": "إجمالي المحافظات",
    "staff": 169,
    "phone": "",
    "total": 361147,
    "transactions": 223042,
    "community": 446,
    "field": 38058,
    "proactive": 5262,
    "selfService": 27695,
    "appointments": 139546,
    "whatsapp": 66644,
    "qr": 170246
  },
  "muscat": {
    "name": "مسقط",
    "staff": 30,
    "phone": "92826502",
    "total": 86313,
    "transactions": 66266,
    "community": 12,
    "field": 1775,
    "proactive": 106,
    "selfService": 4573,
    "appointments": 31602,
    "whatsapp": 13581,
    "qr": 31953
  },
  "dhofar": {
    "name": "ظفار",
    "staff": 31,
    "phone": "91411529",
    "total": 38477,
    "transactions": 20989,
    "community": 53,
    "field": 7591,
    "proactive": 1144,
    "selfService": 2598,
    "appointments": 15308,
    "whatsapp": 6102,
    "qr": 19241
  },
  "north_batinah": {
    "name": "شمال الباطنة",
    "staff": 25,
    "phone": "91405009",
    "total": 48614,
    "transactions": 31348,
    "community": 43,
    "field": 6176,
    "proactive": 74,
    "selfService": 3354,
    "appointments": 21913,
    "whatsapp": 7619,
    "qr": 21521
  },
  "south_batinah": {
    "name": "جنوب الباطنة",
    "staff": 16,
    "phone": "97875819",
    "total": 47444,
    "transactions": 24853,
    "community": 71,
    "field": 8099,
    "proactive": 616,
    "selfService": 4872,
    "appointments": 13721,
    "whatsapp": 8933,
    "qr": 27302
  },
  "dakhiliyah": {
    "name": "الداخلية",
    "staff": 13,
    "phone": "98247110",
    "total": 24346,
    "transactions": 14087,
    "community": 42,
    "field": 3319,
    "proactive": 475,
    "selfService": 1251,
    "appointments": 12321,
    "whatsapp": 5172,
    "qr": 10982
  },
  "north_sharqiyah": {
    "name": "شمال الشرقية",
    "staff": 13,
    "phone": "79374268",
    "total": 19106,
    "transactions": 12642,
    "community": 60,
    "field": 1724,
    "proactive": 32,
    "selfService": 940,
    "appointments": 7538,
    "whatsapp": 3708,
    "qr": 8361
  },
  "south_sharqiyah": {
    "name": "جنوب الشرقية",
    "staff": 10,
    "phone": "98064862",
    "total": 25125,
    "transactions": 11827,
    "community": 27,
    "field": 1873,
    "proactive": 1618,
    "selfService": 1497,
    "appointments": 10255,
    "whatsapp": 8283,
    "qr": 16390
  },
  "dhahirah": {
    "name": "الظاهرة",
    "staff": 9,
    "phone": "97875695",
    "total": 24286,
    "transactions": 14331,
    "community": 39,
    "field": 1739,
    "proactive": 723,
    "selfService": 3078,
    "appointments": 9813,
    "whatsapp": 4376,
    "qr": 11557
  },
  "buraimi": {
    "name": "البريمي",
    "staff": 11,
    "phone": "99375880",
    "total": 29402,
    "transactions": 18118,
    "community": 26,
    "field": 3860,
    "proactive": 38,
    "selfService": 3420,
    "appointments": 9730,
    "whatsapp": 3940,
    "qr": 12680
  },
  "musandam": {
    "name": "مسندم",
    "staff": 7,
    "phone": "97875635",
    "total": 9595,
    "transactions": 5623,
    "community": 19,
    "field": 692,
    "proactive": 180,
    "selfService": 1679,
    "appointments": 3314,
    "whatsapp": 1402,
    "qr": 5703
  },
  "wusta": {
    "name": "الوسطى",
    "staff": 4,
    "phone": "92008589",
    "total": 8439,
    "transactions": 2958,
    "community": 54,
    "field": 1210,
    "proactive": 256,
    "selfService": 433,
    "appointments": 4031,
    "whatsapp": 3528,
    "qr": 4556
  }
};
  const totalStaff=governorates.all.staff,averageStaff=totalStaff/11,maxStaff=Math.max(...Object.entries(governorates).filter(([key])=>key!=="all").map(([,item])=>item.staff));
  const mapButtons=[...document.querySelectorAll("button.map-label[data-governorate]")];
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
