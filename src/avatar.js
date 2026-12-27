// AVATAR PROFILE 1/3 · Illustrations
// Everything here is drawn with paths. All pieces share the same 360 x 420 canvas.
// Colour and style are stored as small numbers. Only the renderer builds SVG.
const RacerArt = (() => {
  const skin = [
    ['Porcelain','#ffdbc4'], ['Peach','#f6bd95'], ['Honey','#e8a573'], ['Olive','#cd9764'],
    ['Caramel','#bc784e'], ['Copper','#9e5b37'], ['Umber','#76412e'], ['Ebony','#502c25']
  ];
  const hair = [
    ['Midnight','#211d24'], ['Espresso','#402b23'], ['Chestnut','#74412e'], ['Copper','#b7542e'],
    ['Blonde','#e1b66c'], ['Silver','#c9d1dc'], ['Violet','#8053c9'], ['Ocean','#18758e']
  ];
  const team = [
    ['Velocity red','#ef3847'], ['Solar orange','#ff792e'], ['Sunshine','#ffce38'], ['Electric lime','#b4e92b'],
    ['Lagoon','#12c2b1'], ['Cobalt','#3278ef'], ['Iris','#9355e6'], ['Rose','#f36c9c'],
    ['Glacier','#e6edf5'], ['Carbon','#3d485c']
  ];
  const styles = [
    ['Fade','Quiff','Curls','Side part','Crop','Locs'],
    ['Straight','High pony','Bob','Curls','Twin buns','Waves']
  ];
  const outfits = ['Race suit','Hoodie','Leather','Bomber','Jersey','Windbreaker'];
  const caps = ['No cap','Team cap','Snapback','Backwards','Trucker','Visor','Beanie','Helmet'];

  // Blend RGB channels for highlights and shadows that suit each swatch.
  function mix(a,b,t) {
    let value='#';
    for (let i=1;i<7;i+=2) {
      const start=parseInt(a.slice(i,i+2),16), end=parseInt(b.slice(i,i+2),16);
      value+=Math.round(start+(end-start)*t).toString(16).padStart(2,'0');
    }
    return value;
  }
  const light=(c,t)=>mix(c,'#fff8e8',t);
  const dark=(c,t)=>mix(c,'#170f20',t);
  const path=(d,fill,opacity=1)=>'<path d="'+d+'" fill="'+fill+'" opacity="'+opacity+'"/>';
  const stroke=(d,color,width=1,opacity=1)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';
  const oval=(x,y,rx,ry,c,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" opacity="'+o+'"/>';
  const both=shape=>shape+'<g transform="translate(360 0) scale(-1 1)">'+shape+'</g>';
  const group=(name,contents)=>'<g data-layer="'+name+'">'+contents+'</g>';
  let serial=0;

  function draw(driver,view='full') {
    // Unique prefixes keep gradients and masks local to each thumbnail.
    const prefix='odr'+(++serial)+'-';
    const id=name=>prefix+name;
    const ink=name=>'url(#'+id(name)+')';
    const skinTone=skin[driver.skin][1], hairTone=hair[driver.hairColor][1];
    const suit=team[driver.outfitColor][1], hat=team[driver.capColor][1];
    const female=driver.sex===1, cut=driver.hair, cap=driver.cap;
    const white='#fff', seam='#131d30', pearl='#ebf2f7';
    const contour=dark(mix(skinTone,'#8c3929',.4),.38);
    const brow=dark(hairTone,driver.hairColor>=4?.49:.26);
    let defs='';
    function gradient(name,colors,radial=false,position='') {
      const tag=radial?'radialGradient':'linearGradient';
      const falloff=position||(radial?'cx="47%" cy="39%" r="62%"':'x1="0%" y1="0%" x2="0%" y2="100%"');
      defs+='<'+tag+' id="'+id(name)+'" '+falloff+'>';
      colors.forEach((c,i)=>{
        const [colour,opacity=1]=Array.isArray(c)?c:[c];
        defs+='<stop offset="'+(i/(colors.length-1))+'" stop-color="'+colour+'" stop-opacity="'+opacity+'"/>';
      });
      defs+='</'+tag+'>';
    }
    const across='x1="0%" y1="0%" x2="100%" y2="0%"';
    gradient('face',[light(skinTone,.27),light(skinTone,.15),skinTone,mix(skinTone,'#833720',.23),dark(skinTone,.44)],true,'cx="48%" cy="40%" r="62%"');
    gradient('neck',[dark(skinTone,.5),mix(skinTone,'#732d24',.48),skinTone,dark(skinTone,.5)],false,across);
    gradient('cheek',[['#ed654e',.4],['#d8503c',0]],true);
    gradient('bloom',[[white,.48],[white,0]],true);
    gradient('shadow',[[contour,.72],[contour,0]],true);
    gradient('nose',[mix(skinTone,'#bc6348',.34),light(skinTone,.13),light(skinTone,.28),skinTone,dark(skinTone,.19)],false,across);
    gradient('ivory',['#ad8d83','#fff8ed','#faf2ea']);
    gradient('iris',['#20131b','#512c1d','#b9773e','#693819']);
    gradient('lip',[mix(skinTone,'#b3333a',female?.82:.45),mix(skinTone,'#ff9281',female?.66:.42),mix(skinTone,'#992b2e',.65)]);
    gradient('hair',[light(hairTone,.29),light(hairTone,.1),hairTone,dark(hairTone,.38),dark(hairTone,.74)],true,'cx="36%" cy="23%" r="73%"');
    gradient('strand',[dark(hairTone,.46),light(hairTone,.26),hairTone,dark(hairTone,.55)],false,across);
    gradient('curl',[light(hairTone,.27),hairTone,dark(hairTone,.68)],true,'cx="34%" cy="25%" r="76%"');
    gradient('shine',[[white,.34],[white,.06],[white,0]]);
    for (const [name,tone] of [['fabric',suit],['cap',hat],['snow',pearl],['graphite','#3b4556']]){
      gradient(name,[light(tone,.27),tone,dark(tone,.21),dark(tone,.56)],true,'cx="38%" cy="17%" r="92%"');
      gradient(name+'Band',[dark(tone,.48),tone,light(tone,.26),tone,dark(tone,.45)],false,across);
    }
    gradient('glass',['#0a1428','#2d465e','#54677b','#1b2841','#070f1c']);
    const faceShape=female?
      'M97 140C90 84 130 55 180 55S270 85 263 145L258 193Q256 222 236 243L207 270Q198 279 180 279T153 270L124 243Q104 222 102 193Z':
      'M96 148C91 84 120 54 180 54S269 84 264 148L258 200Q256 233 235 251L211 273Q202 283 180 283T149 273L125 251Q104 233 102 200Z';
    const ear=path('M108 162C95 143 78 147 82 174C85 198 97 213 110 204Z',ink('face'))+
      path('M99 167C88 151 83 168 90 182Q99 173 99 193Q105 196 99 167',contour,.66)+
      stroke('M87 164Q89 151 99 163',light(skinTone,.53),2,.62);
    const neck=path('M137 236H223L229 312L256 326L180 380L104 326L131 312Z',ink('neck'))+
      path('M136 242H224L226 282Q186 312 133 288Z',contour,.4);
    function eye() {
      const almond='M117 163Q137 138 163 162Q145 179 117 163Z';
      const lashes=female?'M114 155Q118 158 123 157Q115 155 114 148Q121 156 128 153L125 158L118 163Z':'';
      return '<g transform="translate(141 162) scale('+(female?'1.085 1.13':'1 1')+') translate(-141 -162)">'+
        oval(140,157,33,22,ink('shadow'),.57)+
        stroke('M119 155Q139 136 160 154',contour,1.6,.54)+
        path(almond,ink('ivory'))+
        oval(141,161,10.8,10.2,'#331f1c')+oval(141,161,9.5,9.45,ink('iris'))+
        oval(141,160,6.15,7.15,'#160f16')+
        stroke('M134 165Q137 170 145 168','#ffc377',1.35,.71)+
        oval(137,157,2.85,2.8,white)+oval(145,163,1.15,1.15,white,.86)+
        path('M114 159Q120 162 127 154Q146 141 164 163Q142 145 119 164Z','#2a151a')+
        stroke('M118 162Q140 139 163 162',dark(brow,.4),female?3.3:2.35)+
        path(lashes,'#251421')+
        stroke('M119 164Q134 178 155 167',contour,.95,.72)+
        stroke('M126 174Q139 178 151 173',light(skinTone,.46),1.3,.72)+'</g>';
    }
    function face(){
      const eyebrows=female?'M111 143Q116 127 132 129L162 136Q164 140 160 143L131 136Q122 135 111 143':
        'M110 144Q116 126 128 128L158 133Q164 134 161 146L130 139Q120 137 110 144';
      const smile=female?'M147 224Q159 224 172 221L180 224L188 221Q205 225 213 224Q181 256 147 224':
        'M145 224Q157 226 171 222L180 224L189 222Q203 226 215 224Q181 248 145 224';
      return both(ear)+path(faceShape,ink('face'))+
        both(stroke('M100 158Q102 212 117 232Q126 246 151 266',light(skinTone,.38),1.4,.38))+
        oval(173,112,58,34,ink('bloom'),.45)+
        both(oval(128,190,36,28,ink('cheek'),female?.95:.52)+
          oval(131,183,23,9,ink('bloom'),.5)+path(eyebrows,brow)+
          stroke('M119 135Q124 130 139 134',light(brow,.48),1.4,.36)+eye())+
        oval(180,204,23,9,ink('shadow'),.97)+
        path('M173 157Q173 176 163 193Q159 204 171 204Q180 210 189 204Q201 204 197 193Q187 176 187 157Q181 149 173 157',ink('nose'),.72)+
        oval(179,191,12,8,ink('bloom'),.7)+
        both(path('M164 201Q166 195 174 203Q166 202 164 201',contour,.88))+
        oval(180,242,27,8,ink('shadow'),.53)+path(smile,ink('lip'))+
        stroke('M145 223C157 229 171 227 180 228C192 228 205 229 215 223',mix(contour,'#63222a',.55),female?2.2:2)+
        stroke('M166 232Q178 236 187 233','#ffd0b1',1.65,.55)+
        both(oval(146,224,3.6,3.2,ink('shadow')))+oval(179,253,28,12,ink('bloom'),.52);
    }
    // Hair has a rear silhouette and a fringe. A cap replaces the crown
    // and the fringe with tucked strands, without squashing the whole head.
    const baseHair=ink('hair'), locks=ink('strand'), edge=dark(hairTone,.71);
    const sheen=light(hairTone,.58);
    const tuft=(shape,glint)=>path(shape,locks)+stroke(glint,sheen,2,.32);
    const detail=(d,w=1.9)=>stroke(d,sheen,w,.35);
    function curls(points){
      return points.map(([x,y,r])=>
        '<g transform="translate('+x+' '+y+') scale('+(r/20)+')">'+
        oval(0,0,20,20,ink('curl'))+
        stroke('M-9 12C-23 -4 -5 -22 9 -10S9 12 0 8Q-7 4 -1 -2',edge,4,.54)+
        detail('M-15 1C-15 -12 -3 -18 8 -13M13 1Q12 10 3 11',2.4)+'</g>').join('');
    }
    function backHair() {
      if(!female){
        if(cut===2||cut===5) return both(curls([[101,125,17],[101,152,13],[98,197,9],[108,211,10]]));
        return '';
      }
      if(cut===1){
        // A ponytail emerges through the rear opening. The helmet hides it.
        const tieY=cap&&cap!==5?104:51;
        return '<g transform="translate(0 '+(tieY-51)+')">'+
          path('M166 64C178 -10 271 -12 287 75C299 145 268 213 311 261C289 255 282 248 276 239Q287 269 264 295Q261 275 252 261L219 66Z',baseHair)+
          detail('M200 30C242 7 280 38 278 97C278 162 254 212 297 251')+
          stroke('M258 112Q273 241 266 274',edge,3,.6)+
          path('M180 58Q207 15 241 56L238 70Q201 39 179 78Z',suit)+'</g>';
      }
      if(cut===2)return path('M87 118Q97 49 176 49Q263 48 275 125C280 225 324 270 216 287L128 286C44 284 81 212 87 118',baseHair);
      if(cut===3){
        // Start the curls with a rounded clump just under each side of the brim.
        // Cropping the full hairstyle here would leave a straight line in mid-air.
        if(cap&&cap!==5)return both(curls([[101,126,20],[85,145,20],[77,168,24],
          [67,196,27],[67,222,29],[73,251,26],[94,272,29],[120,273,24],[87,233,20],
          [93,193,21],[100,150,19],[86,164,16],[70,209,16],[93,254,20],[115,217,20]]));
        const halo=[[119,78,33],[93,107,33],[79,144,29],[69,182,31],[67,219,30],[72,254,28],[94,272,29],[120,273,24],[87,233,20],[93,193,21],[100,150,19],[87,133,18],[105,98,22],[81,165,16],[70,209,16],[93,254,20],[115,217,20]];
        return both(curls(halo));
      }
      if(cut===4){
        const y=cap&&cap!==5?151:57;
        return both(oval(101,y,40,39,ink('curl'))+
          detail('M68 '+y+'q6 -30 34 -29t34 29M76 '+(y+12)+'q-10 -32 19 -35t25 25M93 '+(y+12)+'q-19 -24 10 -28',3)+
          stroke('M83 '+(y+27)+'l37 -39',suit,6));
      }
      return path(cut===5?
        'M89 116Q121 31 193 40Q273 55 275 139C273 185 310 178 291 222Q318 255 286 280Q321 312 300 350L45 350Q71 320 53 290Q39 267 66 249Q43 221 69 197Q58 157 89 116Z':
        'M85 122Q105 28 183 38Q266 39 275 129L287 347L70 347Z',baseHair);
    }
    function strands(){
      if(!female)return '';
      if(cut===0)return both(tuft('M104 110C69 160 101 238 79 304Q71 346 105 376Q93 343 108 310Q120 272 105 211Q95 159 113 116Z',
        'M96 128Q80 160 97 224T91 313Q84 341 98 361')+detail('M92 247Q95 289 85 308'));
      if(cut===1||cut===4)return both(path('M104 116Q92 145 111 213L94 158L85 121Z',locks)+detail('M94 137L102 179'));
      if(cut===2)return both(tuft('M112 96Q87 143 114 219Q126 266 146 275C84 296 70 233 79 163Q84 117 112 96Z',
        'M88 154Q76 257 119 273')+detail('M100 212Q99 252 130 269'));
      if(cut===3)return both(curls([[96,131,15],[91,158,14],[90,187,14],[97,212,17],[100,244,15],[115,267,13]]));
      return both(tuft('M106 112C70 129 79 157 88 183S48 222 78 254C107 287 47 303 82 344Q95 363 94 391Q119 377 102 344C80 307 143 292 105 238C82 208 125 206 102 161Q97 146 110 127Z',
        'M90 136C76 170 113 176 85 210S114 254 95 289S74 329 92 345')+
        stroke('M102 196C58 250 132 241 101 304',edge,4,.43));
    }
    function frontHair(){
      // Visors leave the crown visible.
      const temples=both(path('M87 114Q87 147 103 166Q100 138 114 105Z',locks));
      if(cap && cap!==5){
        let fringe=temples;
        if(cut===2&&!female||female&&cut===3)fringe+=both(curls([[106,121,11],[122,112,11],[143,108,10],[163,106,8]]));
        else if(!female&&cut===5)fringe+=both(path('M105 112Q120 146 126 104M133 103Q142 147 153 103M157 104Q159 137 172 102',locks));
        else if(cut===1&&!female||cut===3&&!female||cut===2&&female||cut===5&&female){
          fringe+=path('M109 123Q113 101 184 96Q153 109 126 131L130 118L114 136Z',locks);
        }
        return fringe;
      }
      const sweep='M84 150C62 89 93 34 164 31Q208 16 235 52Q279 50 275 155L259 166Q261 118 225 97Q198 79 172 92Q135 94 113 129L102 168Z';
      if(female){
        if(cut===3)return curls([[106,92,24],[129,64,25],[156,49,26],[186,49,28],[212,53,26],[240,73,24],[257,100,22],
          [118,101,19],[139,87,20],[160,72,21],[187,80,20],[208,74,22],[226,91,20],[247,111,20],[157,100,15],[139,113,11],[178,91,13]]);
        if(cut===1||cut===4)return path('M89 149C70 82 109 37 152 39Q179 28 211 39Q289 50 268 152L257 162Q261 113 224 97Q206 83 180 97Q149 79 117 116Q102 127 103 164Z',baseHair)+
          both(detail('M97 134Q72 78 155 46M113 107Q94 67 164 45M132 98Q116 73 168 41M153 92Q143 67 172 44M171 90Q163 64 178 43',2.15))+
          path('M133 103Q106 112 110 150Q99 132 109 111Z',locks);
        return path(sweep,baseHair)+
          path('M206 41Q182 56 183 89C131 86 100 111 99 163Q73 112 111 66Q143 29 206 41Z',baseHair)+
          stroke('M209 43Q181 63 185 87',edge,3.3)+
          detail('M194 42Q100 41 96 123M180 61Q135 59 104 105M178 75Q136 73 113 106M220 51Q267 69 266 127M204 61Q248 76 257 118M202 76Q226 81 242 105',2.35)+
          (cut===5?tuft('M190 53Q170 35 125 54Q81 77 93 161Q117 109 173 97Q202 91 190 53Z','M169 57Q122 53 99 115'):'');
      }
      if(cut===0){
        let dots='';
        for(let i=0;i<36;i++){
          const x=104+(i*37)%152,y=64+(i*13)%32;
          dots+=oval(x,y-15*Math.sin((x-100)/160*Math.PI),2.1,1.9,i%2?edge:sheen,.16);
        }
        return path('M93 151L89 97Q85 39 161 40L203 40Q275 40 270 105L265 151L256 158L251 109L241 98Q184 90 119 98L109 109L103 158Z',baseHair)+dots+
          both(stroke('M97 122L103 103',light(hairTone,.52),5,.39));
      }
      if(cut===1)return path('M93 159Q80 132 87 111Q68 95 72 65L100 78Q82 55 106 32Q114 48 129 49Q113 27 129 10Q145 35 170 40L164 9Q187 38 213 44L218 24L239 56L256 39L253 68L281 63L265 93L285 99L269 118L262 165L250 116L230 92L211 111L213 93Q182 110 148 99Q124 96 116 128L113 111L102 162Z',baseHair)+
        tuft('M118 116Q105 73 202 70Q152 58 130 20Q131 52 149 63Q109 57 97 43Q94 66 123 80Q100 85 118 116Z','M107 56Q120 72 154 72M120 100Q130 79 172 80')+
        detail('M166 23Q168 46 211 60M190 88Q228 80 240 55M241 94Q265 89 271 74M85 86L104 96',2.6);
      if(cut===2)return curls([[99,117,19],[100,92,25],[122,63,28],[150,43,25],[181,45,28],[211,43,26],[240,65,27],[258,92,24],[259,120,19],
        [118,97,21],[140,81,22],[171,69,24],[201,73,19],[223,86,21],[243,106,15],[143,102,16],[171,96,19],[198,101,15],[211,114,10],[164,111,11]]);
      if(cut===3)return path(sweep,baseHair)+tuft('M222 48Q211 78 231 99Q208 85 171 101Q119 112 111 139L110 111Q88 121 79 91Q95 93 108 79Q147 23 222 48Z',
        'M103 97Q160 39 211 55')+detail('M112 115Q133 91 179 86T213 58M129 80Q165 47 197 53M233 62Q259 65 263 116',2.2);
      if(cut===4)return temples+path('M82 129L85 88Q97 38 168 41Q282 29 273 132L248 111L239 129L230 109L191 117L201 101L142 119L151 105L110 115L103 139Z',baseHair)+
        detail('M100 94Q133 57 193 57M125 98L195 74M163 102L210 84M229 57L259 94',3);
      let locs=path(sweep,baseHair);
      for(let i=0;i<9;i++){
        const x=97+i*21,y=64-25*Math.sin(i*.39),end=112+12*Math.sin(i*3.2);
        const lock='M'+x+' '+y+' Q'+(x+20)+' 77 '+(x-3)+' '+end;
        locs+=stroke(lock,edge,23)+stroke(lock,baseHair,18)+stroke(lock,sheen,2,.45);
        if(i===1||i===7)locs+=stroke('M'+(x-7)+' '+(end-14)+'l17 7','#f6c75f',5);
      }
      return locs;
    }
    // A shared shoulder line keeps collars in position for every outfit.
    function clothing(){
      const body='M-7 429L9 365Q13 344 40 335L119 308L132 294Q180 339 228 294L241 308L320 335Q347 344 351 365L367 429Z';
      const fabric=ink('fabric'),metal=ink('snow'),rubber=ink('graphite');
      const zip=stroke('M180 335V420',seam,7,.75)+stroke('M180 335V420',pearl,2,.84)+
        path('M176 347H184L186 366L174 366Z',metal)+path('M178 351H182V361H178Z',seam);
      const panel=both(path('M8 370Q11 346 39 336L80 322L78 363Q54 386 59 420H-7Z',fabric)+
        stroke('M77 327Q72 380 54 390L50 420',seam,4,.45)+stroke('M17 366Q31 336 69 337',white,2,.46));
      const stand=path('M119 311L121 284L133 274Q127 303 180 305Q232 303 228 274L239 283L241 314Q231 338 180 338Q128 338 119 311',ink('fabricBand'))+
        stroke('M129 282Q133 310 180 310T231 282',pearl,3,.9)+stroke('M119 311Q127 341 180 338T241 314',seam,3,.59)+
        path('M203 310H171Q164 310 164 318V331Q164 337 171 337H204Z',suit)+
        stroke('M203 310H171Q164 310 164 318V331Q164 337 171 337H204',pearl,2,.81);
      const patch=both(path('M88 345L123 333L135 341L89 359Z',rubber));
      const badge=path('M238 373L248 355H254L244 373ZM248 373L258 355H264L254 373ZM258 373L268 355H274L264 373Z',white,.96);
      const hood=both(path('M135 280Q83 264 72 305Q55 335 93 353L168 384L145 348Q112 310 135 280Z',fabric)+
        path('M132 284Q91 278 98 311Q105 332 171 369Q117 310 132 284Z',rubber)+
        stroke('M87 294Q61 324 113 349L150 364',white,3,.24)+
        oval(127,354,6,6,metal)+oval(127,354,3.8,4, seam)+
        stroke('M127 354Q122 382 128 409',pearl,4)+stroke('M128 402L128 412',seam,4));
      let cloth='';
      switch(driver.outfit){
        case 0:
          cloth=path(body,metal)+panel+path('M52 383L180 399L308 383L310 420H50Z',rubber)+
            both(path('M43 338L123 307L128 321L68 343L63 366L54 366L55 343Z',fabric)+
            stroke('M63 372L180 387',suit,7))+zip+stand+badge;break;
        case 1:
          cloth=path(body,metal)+panel+path('M131 301L180 338L230 301L236 332L180 375L126 331Z',fabric)+hood;break;
        case 2:
          cloth=path(body,rubber)+both(path('M11 367L23 344L81 326L69 369L49 395L25 398Z',ink('graphiteBand'))+
            stroke('M18 358L71 342M15 369L67 353M12 380L62 364',seam,4)+
            stroke('M19 356L71 340M15 367L67 351M12 378L62 362',pearl,1,.48)+
            stroke('M74 371L89 328L125 311',suit,8)+stroke('M85 384L152 397',seam,12)+
            stroke('M85 383L152 396',pearl,2))+stand+zip;break;
        case 3:
          cloth=path(body,fabric)+path('M134 302Q180 329 226 302L222 420H138Z',ink('graphiteBand'))+
            both(path('M123 287L112 311Q115 339 139 343V420H156L151 332Q126 307 133 275Z',ink('fabricBand'))+
              stroke('M130 289Q125 315 148 335L151 420',pearl,3)+
              stroke('M65 337Q58 363 59 420',seam,3,.41)+path('M13 373L44 367L40 405L5 415Z',rubber)+
              stroke('M20 386L37 381',suit,4))+stroke('M139 304Q180 334 221 304',light(suit,.3),8);break;
        case 4:
          cloth=path(body,fabric)+path('M73 322L130 303Q180 354 230 303L287 322L275 340L226 325Q180 367 134 325L85 340Z',rubber)+
            stroke('M130 300Q180 355 230 300',seam,11)+
            path('M61 349L117 371H243L299 349L315 420H45Z',rubber)+
            stroke('M64 358L117 380H243L296 358',light(suit,.23),8)+badge;break;
        case 5:
          cloth=path(body,fabric)+path('M29 389L93 363L180 396L267 363L331 389L341 420H19Z',metal)+
            path('M34 388L95 360L180 392L265 360L326 388L329 400L265 376L180 408L95 376L31 400Z',rubber)+hood+zip;break;
      }
      return cloth+both(path('M7 420L40 373L34 411L85 393L70 420Z',seam,.16));
    }
    function headwear(){
      if(!cap)return '';
      const cloth=ink('cap'), band=ink('capBand');
      const logo=path('M157 81L171 55H180L166 81ZM170 81L184 55H193L179 81ZM183 81L197 55H206L192 81Z',driver.capColor===8?seam:pearl);
      const top='M81 116Q81 19 180 16Q279 19 279 116Q181 89 81 116Z';
      const seams=both(stroke('M180 19Q130 29 130 100',seam,2,.31)+stroke('M182 20Q132 30 132 99',white,1,.34)+
        oval(115,64,3.7,3.2,seam,.59)+stroke('M111 66Q115 69 119 66',white,1.5,.5));
      const dome=oval(180,17,10,5,band)+path(top,cloth)+seams;
      const shade=path('M96 109Q180 89 264 109L254 143Q180 112 106 143Z',contour,.19);
      const brim=path('M82 114Q180 80 278 114Q262 147 243 136Q180 115 117 136Q98 147 82 114Z',seam)+
        path('M80 110Q180 78 280 110Q263 142 243 132Q180 109 117 132Q97 142 80 110Z',band)+
        stroke('M87 114Q95 134 116 127Q180 103 244 127Q263 134 273 114',white,1.4,.63);
      if(cap===1)return shade+dome+logo+brim;
      if(cap===2)return shade+path('M78 112Q79 76 90 48Q180 -2 270 48Q281 76 282 112Z',ink('graphite'))+
        seams+logo+path('M68 106Q180 92 292 106L276 123Q180 115 84 123Z',band)+stroke('M77 115Q180 108 283 115',white,2,.51);
      if(cap===3)return shade+dome+path('M134 100Q133 56 180 56Q227 56 226 100Z',edge)+
        stroke('M133 101Q133 56 180 56Q227 56 227 101',dark(hat,.48),5)+
        path('M83 101Q180 83 277 101L278 120Q180 105 82 120Z',band)+
        path('M135 96Q180 89 226 96V114Q180 108 135 114Z',ink('snow'))+
        [150,163,176,189,202,215].map(x=>oval(x,103,3,3,seam,.88)).join('');
      if(cap===4)return shade+dome+path('M117 106L124 45Q180 4 236 45L243 106Z',ink('snow'))+
        path('M179 43L211 67L179 92L147 67Z',cloth)+path('M159 69H173L182 56L181 67H200L185 72L175 82L176 72Z',seam)+brim;
      if(cap===5)return shade+path('M83 88Q180 61 277 88L278 117Q180 92 82 117Z',ink('snowBand'))+brim+
        stroke('M91 90Q180 67 269 90',hat,4);
      if(cap===6){
        let ribs='';
        for(let i=-10;i<=10;i++)ribs+=stroke('M'+(180+i*9.4)+' '+(118+i*i*.1)+'q-2 -20 -1 -38',seam,1.8,.29);
        return path('M81 122Q67 7 180 8Q293 7 279 122Z',cloth)+
          path('M74 94Q180 69 286 94L284 131Q180 107 76 131Z',band)+ribs+
          path('M154 84H206V119H154Z',seam)+'<g transform="translate(46 55) scale(.74)">'+logo+'</g>';
      }
      return path('M63 153Q56 12 180 11Q304 12 297 153L285 226Q276 258 221 286L180 292L139 286Q84 258 75 226Z',ink('snow'))+
        both(path('M71 126Q76 35 164 18L123 74L101 116L95 219L158 278L95 250L73 214Z',cloth)+
          path('M95 74L143 18L155 18L114 73Z',seam))+
        path('M77 123Q180 84 283 123L275 208Q180 252 85 208Z',seam)+
        path('M84 128Q180 97 276 128L268 202Q180 241 92 202Z',ink('glass'))+
        path('M90 131Q155 110 213 118L145 181L95 191Z',white,.2)+
        stroke('M95 131Q180 106 266 131',white,3,.75)+
        both(path('M107 226L146 241L157 265L114 244Z',seam))+
        path('M149 240L180 247L211 240L201 269H159Z',cloth)+logo;
    }

    const boxes={full:'0 0 360 420', head:'23 0 314 304', small:'32 0 296 333', suit:'0 276 360 144'};
    // Tuck the back hair inside the cap. Only the ponytail may exit at the side.
    defs+='<clipPath id="'+id('tuck')+'"><path d="M0 115Q180 82 360 115V420H0Z"/></clipPath>';
    let rear=backHair();
    if(cap&&cap!==5&&!(female&&[1,3,4].includes(cut)))rear='<g clip-path="'+ink('tuck')+'">'+rear+'</g>';
    let layers=group('hair-back',cap===7?'':rear)+group('neck',neck)+group('outfit',clothing());
    if(view!=='suit'){
      layers+=group('face',face());
      if(cap!==7)layers+=group('hair',frontHair()+strands());
      layers+=group('cap',headwear());
    }
    const alignment=view==='full'?'xMidYMax meet':'xMidYMid meet';
    return '<svg class="od-portrait" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="'+alignment+'" viewBox="'+boxes[view]+'" aria-hidden="true" focusable="false"><defs>'+defs+'</defs>'+layers+'</svg>';
  }
  return {draw,skin,hair,team,styles,outfits,caps};
})();

// AVATAR PROFILE 2/3 · Save data and live controls
// Profile data belongs to this browser. The race save uses its own existing key.
(() => {
  const key='overdrive.avatar.profiles.v1';
  const art=RacerArt;
  const el=id=>document.getElementById(id);
  const studio=el('avatarStudio');
  const panel=el('od-choices');
  const message=el('od-status');
  const nameInput=el('od-name');
  const promptBox=el('od-confirm');
  const controls=studio.querySelector('.od-wrapper');

  const icons={
    back:'M19 12H5M12 5L5 12L12 19',
    random:'M3 6H6C11 6 12 18 18 18H21M18 15L21 18L18 21M3 18H6Q8 18 10 15M14 9Q16 6 18 6H21M18 3L21 6L18 9',
    reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10',
    save:'M4 4H16L20 8V20H4ZM8 4V10H16V4M8 20V14H16V20',
    face:'M4 11Q4 3 12 3T20 11Q20 20 12 21Q4 20 4 11ZM8 11V12M16 11V12M9 15Q12 18 15 15M4 10Q10 10 12 5Q15 9 20 9',
    outfit:'M8 3L2 6L4 12L7 10V21H17V10L20 12L22 6L16 3Q12 9 8 3Z',
    cap:'M3 15V13Q3 5 11 5T19 13V15M3 15Q12 13 19 15L22 18H13L3 15ZM12 5Q8 7 9 14',
    edit:'M4 16L16 4Q18 2 20 4T20 8L8 20L3 21ZM14 6L18 10',
    delete:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
    add:'M12 5V19M5 12H19', tick:'M4 12L10 18L20 6'
  };
  const icon=kind=>'<svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[kind]+'"/></svg>';
  studio.querySelectorAll('[data-icon]').forEach(btn=>btn.insertAdjacentHTML('afterbegin',icon(btn.dataset.icon)));

  function defaults(slot) {
    return {name:'Driver '+(slot+1),sex:0,skin:2,hair:1,hairColor:1,
      outfit:0,outfitColor:0,cap:0,capColor:0};
  }
  function safeName(value) {
    return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,18).trim():'';
  }
  // Discard malformed or out-of-range data before passing it to the SVG renderer.
  function readProfile(p,index) {
    if(!p || !safeName(p.name))return null;
    const data=defaults(index);
    data.name=safeName(p.name);
    data.sex=p.sex===1?1:0;
    const lists={skin:art.skin,hair:art.styles[data.sex],hairColor:art.hair,
      outfit:art.outfits,outfitColor:art.team,cap:art.caps,capColor:art.team};
    for (const [field,list] of Object.entries(lists)){
      if(Number.isInteger(p[field]) && p[field]>=0 && p[field]<list.length)data[field]=p[field];
    }
    return data;
  }
  let slots=[null,null,null], active=-1, editing=0, draft, startValue, tab='look';
  let volatile=false, confirmAction=null, previousFocus=null;
  function readSlots(){
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'null');
      slots=[0,1,2].map(i=>readProfile(saved?.slots?.[i],i));
      active=Number.isInteger(saved?.active)&&slots[saved.active]?saved.active:slots.findIndex(Boolean);
    }catch{volatile=true}
  }
  function persist(){
    try{
      localStorage.setItem(key,JSON.stringify({slots,active}));
      volatile=false;
    }catch{volatile=true}
    updateBadges();
  }
  function note(text=''){
    message.textContent=volatile?'Storage unavailable. Changes last for this session only.':text||'On this device';
    message.classList.toggle('od-alert',volatile);
  }
  function updateBadges(){
    const playerProfile=slots[active]||defaults(0);
    // Names always go through textContent. Player text never becomes markup.
    el('avatarName').textContent=playerProfile.name;
    el('avatarTag').textContent=playerProfile.name;
    el('avatarOpen').title='Profile · '+playerProfile.name;
    el('avatarBadge').innerHTML=art.draw(playerProfile,'small');
    el('avatarMini').innerHTML=art.draw(playerProfile,'small');
  }
  function updateName(){
    const label=safeName(draft.name)||'Your name';
    el('od-plate').textContent=label;
    el('od-preview').setAttribute('aria-label','Live preview of '+label);
  }
  function preview(){
    el('od-preview').innerHTML=art.draw(draft);
    updateName();
    const n=String(editing+1).padStart(2,'0');
    el('od-index').textContent=n;
    studio.querySelector('.od-number').textContent=n;
    studio.querySelectorAll('[data-sex]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sex===draft.sex));
  }
  function create(tag,parent,cls,text){
    const newElement=document.createElement(tag);
    if(cls)newElement.className=cls;
    if(text!==undefined)newElement.textContent=text;
    parent.append(newElement);
    return newElement;
  }
  function button(parent,cls,title,action){
    const b=create('button',parent,cls);
    b.type='button';b.title=title;
    b.setAttribute('aria-label',title);b.onclick=action;
    return b;
  }
  function field(label,fieldName,items,palette=false){
    const row=create('div',panel,'od-field');
    const head=create('div',row,'od-hint',label);
    const current=create('strong',head,'');
    const list=create('div',row,palette?'od-swatches':'od-picks od-'+fieldName);
    list.setAttribute('role','group');
    list.setAttribute('aria-label',label);
    list.style.setProperty('--n',items.length);
    items.forEach((item,i)=>{
      const title=palette?item[0]:item;
      const buttonLabel=palette?label+' · '+title:title;
      const b=button(list,'',buttonLabel,()=>{
        draft[fieldName]=i;
        preview();setSelected();updateThumbnails();note('Unsaved changes');
      });
      b.dataset.choice=fieldName;
      b.dataset.option=i;
      if(palette){
        const s=create('span',b,'od-swatch');
        s.style.backgroundColor=item[1];
        s.innerHTML=icon('tick');
      }else{
        create('div',b,'od-sample');
        create('span',b,'od-title',title);
      }
    });
    function setSelected(){
      const i=draft[fieldName];
      current.textContent=palette?items[i][0]:items[i];
      [...list.children].forEach((item,index)=>item.setAttribute('aria-pressed',index===i));
    }
    setSelected();
  }
  function updateThumbnails(){
    // Uncover hair in the style picker even when a helmet is selected.
    panel.querySelectorAll('.od-sample').forEach(sample=>{
      const data=sample.parentElement.dataset;
      const look={...draft,[data.choice]:Number(data.option)};
      if(data.choice==='hair')look.cap=0;
      sample.innerHTML=art.draw(look,data.choice==='outfit'?'suit':'head');
    });
  }
  function choices(){
    panel.replaceChildren();
    studio.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
    if(tab==='look'){
      field('Skin tone','skin',art.skin,true);
      field('Hairstyle','hair',art.styles[draft.sex]);
      field('Hair colour','hairColor',art.hair,true);
    }else if(tab==='outfit'){
      field('Outfit style','outfit',art.outfits);
      field('Outfit colour','outfitColor',art.team,true);
    }else{
      field('Headwear','cap',art.caps);
      field('Cap colour','capColor',art.team,true);
    }
    updateThumbnails();
  }
  // AVATAR PROFILE 3/3 · Three local slots, each with its own draft
  function drawSlots(){
    const list=el('od-slots');
    list.replaceChildren();
    el('od-count').textContent=slots.filter(Boolean).length+' / 3';
    slots.forEach((p,i)=>{
      const card=create('div',list,'od-slot');
      card.classList.toggle('is-editing',i===editing);
      if(!p){
        const empty=button(card,'od-new','New profile '+(i+1),()=>changeSlot(i,false));
        empty.innerHTML=icon('add')+'<span>New profile</span>';
        return;
      }
      const choose=button(card,'od-select','Select '+p.name,()=>changeSlot(i,true));
      choose.setAttribute('aria-pressed',i===active);
      const face=create('div',choose,'od-small');
      face.innerHTML=art.draw(p,'small');
      const identity=create('div',choose,'od-identity');
      create('b',identity,'',p.name).dir='auto';
      create('small',identity,'',i===active?'Selected':'Select');
      const edit=button(card,'od-edit','Edit '+p.name,()=>changeSlot(i,false));
      edit.innerHTML=icon('edit');
      const remove=button(card,'od-delete','Delete '+p.name,()=>{
        ask('Delete '+p.name+'?','This clears the saved avatar in slot '+(i+1)+'. Your race progress stays safe.','Delete',()=>{
          slots[i]=null;
          if(active===i)active=slots.findIndex(Boolean);
          persist();
          if(i===editing)loadDraft(active>=0?active:i);
          else drawSlots();
          note('Profile deleted');
        });
      });
      remove.innerHTML=icon('delete');
    });
  }
  const changed=()=>JSON.stringify(draft)!==startValue;
  function loadDraft(i){
    editing=i;
    draft={...(slots[i]||defaults(i))};
    startValue=JSON.stringify(draft);nameInput.value=draft.name;
    nameInput.removeAttribute('aria-invalid');
    preview();choices();drawSlots();note();
  }
  function ask(question,detail,confirmText,action){
    previousFocus=document.activeElement;
    confirmAction=action;
    el('od-question').textContent=question;
    el('od-detail').textContent=detail;
    el('od-accept').textContent=confirmText;
    controls.inert=true;
    promptBox.hidden=false;
    el('od-cancel').focus();
  }
  function finishPrompt(accept){
    if(promptBox.hidden)return;
    const action=confirmAction;
    confirmAction=null;promptBox.hidden=true;controls.inert=false;
    previousFocus?.focus({preventScroll:true});
    if(accept&&action)action();
    if(studio.open && !studio.contains(document.activeElement))el('od-back').focus({preventScroll:true});
  }
  function protectDraft(fn){
    if(changed())ask('Discard changes?','Save first if you want to keep this look.','Discard',fn);
    else fn();
  }
  function changeSlot(i,select){
    if(i===editing&&!select){nameInput.focus();nameInput.select();return}
    protectDraft(()=>{
      if(select&&slots[i]){active=i;persist()}
      loadDraft(i);
      if(select){note('Selected for racing');el('od-back').focus({preventScroll:true})}
      else {nameInput.focus();nameInput.select()}
    });
  }
  function saveDraft(){
    const p=readProfile(draft,editing);
    if(!p){
      note('Enter a driver name before saving.');
      nameInput.setAttribute('aria-invalid','true');
      nameInput.focus();return;
    }
    slots[editing]=p;active=editing;
    persist();loadDraft(editing);
    note('Saved and selected');
  }
  function refreshDraft(){
    nameInput.value=draft.name;
    nameInput.removeAttribute('aria-invalid');
    preview();choices();note(changed()?'Unsaved changes':'On this device');
  }
  el('od-random').onclick=()=>{
    const pick=list=>Math.floor(Math.random()*list.length);
    draft.sex=Math.random()<.5?0:1;
    draft.skin=pick(art.skin);draft.hair=pick(art.styles[draft.sex]);draft.hairColor=pick(art.hair);
    draft.outfit=pick(art.outfits);draft.outfitColor=pick(art.team);
    draft.cap=pick(art.caps);draft.capColor=pick(art.team);
    refreshDraft();
  };
  el('od-reset').onclick=()=>{
    draft=defaults(editing);
    refreshDraft();
  };
  studio.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
    tab=b.dataset.tab;
    choices();
  });
  studio.querySelectorAll('[data-sex]').forEach(b=>b.onclick=()=>{
    draft.sex=Number(b.dataset.sex);
    refreshDraft();
  });
  nameInput.oninput=()=>{
    draft.name=nameInput.value;
    nameInput.removeAttribute('aria-invalid');
    updateName();note(changed()?'Unsaved changes':'On this device');
  };
  nameInput.onfocus=()=>nameInput.select();
  el('od-accept').onclick=()=>finishPrompt(true);
  el('od-cancel').onclick=()=>finishPrompt(false);
  el('od-save').onclick=saveDraft;
  function openStudio(){
    if(state!=='home'||dialog)return;
    if(!volatile)readSlots();
    clearInputs();
    dialog='avatar';
    tab='look';
    loadDraft(active>=0?active:0);
    studio.showModal();
    el('od-back').focus({preventScroll:true});
    studio.querySelector('.od-editor').scrollTop=0;
  }
  function closeStudio(){
    if(!promptBox.hidden){finishPrompt(false);return}
    protectDraft(()=>{
      studio.close();
      clearInputs();
      dialog='';
      dirty=true;
      el('avatarOpen').focus({preventScroll:true});
    });
  }
  el('avatarOpen').onclick=openStudio;
  el('od-back').onclick=closeStudio;
  studio.addEventListener('cancel',event=>{event.preventDefault();closeStudio()});
  // Typing W, Space, C, or any other racing shortcut must never affect the game.
  studio.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.isComposing)return;
    if(event.key==='Escape'){
      event.preventDefault();closeStudio();
    }else if(event.key==='Enter'&&event.target===nameInput){
      event.preventDefault();saveDraft();
    }
  });
  studio.addEventListener('keyup',event=>event.stopPropagation());
  readSlots();updateBadges();
})();
