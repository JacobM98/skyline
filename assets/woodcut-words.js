/* Woodcut's words, and which day gets which. Used by the game (woodcut/index.html) and by Fill my time (assets/fill.js), which needs
   to know whether today's word suits a session's theme. Adding or removing a word here changes the daily order: words for
   themes go in content/tags/words.tsv instead. */
(function(){
function hashStr(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^=h>>>16)>>>0}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,rnd){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* Hand-checked six-letter words with six different letters, each one an anagram of at least one other everyday word, so
   the hidden row has to be worked out from the grid rather than guessed from the letters (GARDEN: DANGER, RANGED, GANDER).
   No names, places or anything unpleasant. The order is shuffled once by a fixed seed; Christmas has its own list. */
const WORDS=['united','source','friend','piston','replay','rustle','design','stifle','region','direct','fresco','despot','arches','wonder','stream','lament','marine','afield','silver','spread','dynamo','garden','seldom','forest','escort','worsen','lights','ideals','beings','denial','nebula','sacred','wander','detail','kindle','steady','reigns','caring','barley','fringe','strove','brakes','hearts','thread','flower','struck','towels','castor','phased','darken','sprite','duties','trails','burden','aspire','paltry','divers','stoker','optics','strain','margin','hostel','pastel','routes','presto','strode','layers','cinema','panels','retina','starch','solver','portal','scream','pilots','hornet','salted','sprint','bustle','outlay','skater','maiden','ascent','saline','wolves','timber','covert','slower','unreal','damsel','ramble','brainy','rustic','amidst','debris','ransom','farmed','bedlam','plains','crates','misled','repaid','debuts','insect','squeal','shrine','sleuth','timers','depart','briefs','oyster','rumble','hoarse','nectar','blower','ordeal','chaste','stride','lemons','hurdle','detour','scrape','mashed','earthy','umpire','binder','carton','bistro','dangle','rewind','pedals','joiner','cavern','garnet','livery','glider','impart','damper','docile','signet','pathos','lather'];
const XMAS=['tinsel','manger','angels','stable','trifle','parcel','sprout','antler'];
const ORDER=shuffle(WORDS.slice(),mulberry(hashStr('woodcut-words-1')));
/* Woodcut joins the rotation on WOOD_FROM (Strivium No. 22, Sun 20 Dec 2026) – keep in step with the home page,
   assets/session.js, send_daily_email.py and build_articles.py. From then on: Woodcut, Lamplight, Skyline, Woodcut… (Jacob, 19 Dec) */
const WOOD_FROM=22;
function wordFor(no,d){const wood=no>=WOOD_FROM&&(no-WOOD_FROM)%3===0,k=wood?(no-WOOD_FROM)/3:1000+no;
  const m=d.getMonth(),dd=d.getDate();if(m===11&&dd>=18||m===0&&dd<=1)return XMAS[(k%XMAS.length+XMAS.length)%XMAS.length];
  return ORDER[(k%ORDER.length+ORDER.length)%ORDER.length]}
window.WOODCUT={WORDS,XMAS,ORDER,WOOD_FROM,wordFor};
})();
