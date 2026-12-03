/* Masters FC content. Replace provisional contact details, fixtures and claims with club-confirmed information. */
const COACH = "coach.jpg";
const PH = {
  hero:"hero.jpg", about:"team.jpg", stadium:"fans.jpg", train:"training.jpg",
  celebrate:"mitundu.jpg", act:"warmup-portrait.jpg", act2:"action-player.jpg",
  team16:"team.jpg", mitundu:"mitundu.jpg", coach16:"coach-wide.jpg"
};
const GALLERY = [
  {f:"match-1.jpg", a:"Masters FC player on the ball"},
  {f:"match-2.jpg", a:"Masters FC in action against LUANAR Mitundu"},
  {f:"warmup-portrait.jpg", a:"Masters FC players warming up"},
  {f:"training-hurdles.jpg", a:"Masters FC training session"}
];
const D = {
  club: {
    name:"Masters FC", logo:"masters_fc_logo.svg", city:"Lilongwe, Malawi", league:"FDH Bank Premiership", season:"2026/27",
    tagline:"My People, My Football", motto:"My People, My Football",
    intro:"Masters FC are a Lilongwe-based club competing in Malawi's top flight and the FDH Bank Premiership.",
    ground:"Nankhaka Stadium, Lilongwe (please confirm)", email:"info@example.com (TBC)", phone:"+265 000 000 000 (TBC)",
    social:{Facebook:"#", X:"#", Instagram:"#"}
  },
  photos:PH,
  sheetUrl:"",
  results:[
    {d:"2026-11-22",opp:"LUANAR Mitundu FC",ha:"A",gf:1,ga:2,v:"Dedza Stadium",c:"League"},
    {d:"2026-08-09",opp:"Civo Service United",ha:"H",gf:1,ga:0,v:"Nankhaka Stadium, Lilongwe",c:"League"},
    {d:"2026-05-17",opp:"Silver Strikers",ha:"A",gf:0,ga:3,v:"Away",c:"League"},
    {d:"2026-05-11",opp:"LUANAR Mitundu FC",ha:"H",gf:2,ga:0,v:"Home",c:"League"},
    {d:"2026-04-26",opp:"Chitipa United",ha:"H",gf:1,ga:0,v:"Home",c:"League"}
  ],
  upcoming:[],
  squad:[
    {name:"Williams",number:1,role:"Goalkeeper"},{name:"Mpirisi",number:8,role:"Midfielder"},
    {name:"Saidi",number:9,role:"Forward"},{name:"Ali",number:10,role:"Midfielder"},
    {name:"Majuti",number:11,role:"Midfielder"},{name:"M'Madi",number:12,role:"Midfielder"},
    {name:"Tseteka",number:13,role:"Midfielder"},{name:"Chinjoka",number:15,role:"Defender"},
    {name:"Butawo",number:17,role:"Player (Captain — 15 Nov)"},{name:"Machira",number:26,role:"Player"},
    {name:"Mlenga",number:30,role:"Player"},
    {name:"Banda Rashid",role:"Substitute"},{name:"Mapila Hassan",role:"Substitute"},
    {name:"Precious Sambani",role:"Player (reported captain)"},{name:"Hastings Ndau",role:"Winger, 21"},
    {name:"Luke Chima",role:"Forward"},{name:"Enock Kaunga",role:"Forward"},
    {name:"Hassan Kajoke",role:"Player"},{name:"Abraham Makumba",role:"Player"},
    {name:"Frank Sanudi",role:"Player"},{name:"Khuda Muyaba",role:"Striker"},
    {name:"Mike Mkwate",role:"Player"},{name:"Mclean Mwale",role:"Goalkeeper"}
  ],
  sponsors:[
    {n:"Chibiso Motors", logo:"chibiso-motors-logo.png", url:""},
    {n:"MWOS — Moors World of Sport", logo:"mwos-logo.png", url:"https://mwos.bet"},
    {n:"Masters Finance", logo:"masters-finance-logo.png", url:""},
    {n:"Chisomo Electronics Malawi", logo:"chisomo-electronics-logo.png", url:""},
    {n:"Karls Solutions", logo:"karls-solutions-logo.png", url:"https://www.facebook.com/karlsolutions/"},
    {n:"First Capital Bank", logo:"first-capital-bank-logo.png", url:"https://www.firstcapitalbank.co.mw/"},
    {n:"Master Group of Companies", logo:"", url:"https://www.facebook.com/MSGROUPMW/"}
  ],
  staff:[
    {name:"Peter Mponda",role:"Head Coach",photo:COACH},
    {name:"Amidu Mustafa",role:"Assistant Coach",photo:""},
    {name:"Albert Tseka",role:"Tech Manager",photo:""},
    {name:"Dustin Mzokomela",role:"Tech Director",photo:""},
    {name:"Francis Songo",role:"Youth Director",photo:""}
  ],
  news:[
    {d:"2026-11-22",cat:"Match Report",t:"Red card turns the tide as Mitundu come from behind",b:"Masters FC went ahead at Dedza Stadium through Luke Chima in the 48th minute, set up by Hassan Kajoke, before LUANAR Mitundu FC completed a comeback after Masters were reduced to ten men.",img:"mitundu.jpg",u:""},
    {d:"2026-10-16",cat:"Community",t:"Masters FC partner with Chibiso Motors to train players for life after football",b:"Eligible players will receive three months of practical automotive training in a club partnership designed to prepare them for life after football.",img:"team.jpg",u:""},
    {d:"2026-08-09",cat:"Match Report",t:"Narrow win over Civo Service lifts Masters FC into the top five",b:"A 1–0 victory at Nankhaka Stadium in Lilongwe moved Masters FC into the top five of the FDH Bank Premiership.",img:"match-1.jpg",u:""},
    {d:"2026-07-01",cat:"Player Spotlight",t:"Hastings Ndau scores the Premiership's first hat-trick",b:"The 21-year-old winger was named Man of the Match after scoring a hat-trick for Masters FC.",img:"action-player.jpg",u:""},
    {d:"2026-09-01",cat:"Transfers",t:"Masters FC confirm signings of Khuda Muyaba and Mike Mkwate",b:"The club announced both signings; the date shown is approximate and should be confirmed.",img:"team.jpg",u:""}
  ],
  about:[
    "Masters FC entered Malawi's top flight after taking over the trading rights of NDL side Baka City, according to published reports. Please confirm this history with the club.",
    "Early results were strong, with wins in the opening matches putting Masters FC near the top of the table.",
    "The club has reported investing in players' futures through a vocational training partnership with Chibiso Motors.",
    "Before the rebrand the club played as Masters Security FC, which is reported to have won the Carlsberg Cup in 2018. Historical details should be verified with the club."
  ],
  stats:[]
};
