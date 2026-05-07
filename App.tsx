import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  FlatList, TextInput, Switch, KeyboardAvoidingView,
  Platform, Dimensions, Animated, Alert, StatusBar,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';

const { width: W, height: H } = Dimensions.get('window');

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  bg: '#0C0E13', bgCard: '#151820', bgEl: '#1C2130',
  border: '#232B3A', borderL: '#2A3448',
  primary: '#F5A623', accent: '#00C2FF',
  green: '#27AE60', red: '#E74C3C', yellow: '#F5A623',
  text: '#EDF0F7', sub: '#8896B0', muted: '#454F63',
};

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const FUEL_STATIONS = [
  { id:'f1', name:'Pilot Flying J', addr:'Exit 44 · I-80', dist:2.1, diesel:3.89, def:4.20, rating:4.2, reviews:1247, scales:true, wash:true, open:true, amenities:['Subway','Cinnabon','Shower','ATM','WiFi','DEF'] },
  { id:'f2', name:"Love's Travel Stop", addr:'US-30 · Nebraska', dist:5.8, diesel:3.95, def:null, rating:4.0, reviews:892, scales:false, wash:false, open:true, amenities:["McDonald's",'Shower','Dog Park'] },
  { id:'f3', name:'TA Petro Center', addr:'I-76 · Colorado', dist:9.3, diesel:4.01, def:4.35, rating:3.8, reviews:563, scales:true, wash:true, open:false, amenities:['Iron Skillet','Shower','Laundry','Scales'] },
  { id:'f4', name:'Kwik Trip #441', addr:'WI-35 · Wisconsin', dist:14.7, diesel:3.84, def:null, rating:4.4, reviews:2103, scales:false, wash:false, open:true, amenities:['Deli','Shower','WiFi'] },
];

const EV_STATIONS = [
  { id:'e1', name:'Tesla Megacharger', addr:'Pilot Exit 44', dist:2.1, network:'Tesla', kw:350, avail:4, total:6, price:0.42, open:true, connectors:['Tesla','CCS'] },
  { id:'e2', name:'Electrify America', addr:'Rest Area I-80', dist:7.2, network:'Electrify America', kw:150, avail:2, total:4, price:0.48, open:true, connectors:['CCS','CHAdeMO'] },
  { id:'e3', name:'ChargePoint DC Fast', addr:'Walmart Supercenter', dist:12.4, network:'ChargePoint', kw:62, avail:0, total:2, price:0.35, open:true, connectors:['CCS'] },
];

const REST_STOPS = [
  { id:'r1', name:'Iowa 80 Truck Stop', addr:'I-80 Exit 284 · Walcott, IA', dist:3.4, rating:4.7, reviews:3891, open:true, shower:true, showerCost:16, food:true, laundry:true, sleepover:true, sleeperCost:55, parkAvail:217, parkTotal:900, restaurants:['Iowa 80 Kitchen','Starbucks',"Wendy's",'Dairy Queen'], amenities:['Shower','Laundry','Cinema','Barber','ATM','WiFi','Dog Park','Scales','Chiropractor'] },
  { id:'r2', name:'Pilot Flying J', addr:'Exit 44 · I-80', dist:2.1, rating:4.2, reviews:1247, open:true, shower:true, showerCost:14, food:true, laundry:false, sleepover:false, sleeperCost:null, parkAvail:34, parkTotal:120, restaurants:['Subway','Cinnabon','Dairy Queen'], amenities:['Shower','Scales','ATM','WiFi','DEF'] },
  { id:'r3', name:"Love's Travel Stop", addr:'US-30 · Nebraska', dist:5.8, rating:4.0, reviews:892, open:true, shower:true, showerCost:12, food:true, laundry:false, sleepover:true, sleeperCost:45, parkAvail:8, parkTotal:80, restaurants:["McDonald's",'Chester\'s Chicken'], amenities:['Shower','Food','Parking','Dog Park'] },
  { id:'r4', name:'TA Travel Center', addr:'I-76 Exit 59', dist:11.2, rating:3.9, reviews:654, open:false, shower:true, showerCost:15, food:true, laundry:true, sleepover:false, sleeperCost:null, parkAvail:0, parkTotal:60, restaurants:['Country Pride','Sbarro'], amenities:['Shower','Laundry','Scales','Truck Wash'] },
];

const CHAT_SEED = [
  { id:'c1', text:'Anyone know conditions on I-80 near Cheyenne? Heavy wind reported?', from:'community', user:'BigRig_Dave', loc:'Laramie, WY', time:'28m ago' },
  { id:'c2', text:"Avoid mile marker 300-340, gusts up to 75mph. Portables blown over. Wait it out at the TA in Rawlins.", from:'community', user:'Trucker_Montana', loc:'Rawlins, WY', time:'24m ago' },
  { id:'c3', text:'Diesel at Pilot Exit 44 is $3.89 — cheapest in weeks. Worth the detour!', from:'community', user:'EastCoast_Rick', loc:'Iowa', time:'15m ago' },
  { id:'c4', text:'Construction on I-70 Kansas — 1 lane only, 3-mile backup. Allow 45 min extra.', from:'community', user:'Diesel_Queen', loc:'Salina, KS', time:'8m ago' },
];

const SUPPORT_SEED = [
  { id:'s1', text:'Welcome to TruckerApp Support! Our team is available 24/7. How can we help you today?', from:'support', user:'Support Team', loc:'', time:'2m ago' },
];

// ─── HOS CONFIG ───────────────────────────────────────────────────────────────
const HOS_LIMITS = { driving: 660, onDuty: 840, cycle: 4200 };
const DUTY_STATUS = {
  driving:  { label:'DRIVING',  icon:'🚛', color: C.primary },
  on_duty:  { label:'ON DUTY',  icon:'📋', color: C.yellow },
  sleeper:  { label:'SLEEPER',  icon:'😴', color: C.accent },
  off_duty: { label:'OFF DUTY', icon:'🏠', color: C.green },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmtMin = (m: number) => `${Math.floor(m/60)}h ${(m%60).toString().padStart(2,'0')}m`;
const fmtSec = (s: number) => `${Math.floor(s/3600)}:${Math.floor((s%3600)/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;
const barPct = (u: number, l: number) => Math.min(1, u/l);
const barCol = (p: number) => p < 0.6 ? C.green : p < 0.85 ? C.yellow : C.red;
const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5-Math.round(r));

// ─── MAP SCREEN ───────────────────────────────────────────────────────────────
function MapScreen() {
  const [showFuel, setShowFuel] = useState(true);
  const [showEV, setShowEV] = useState(false);
  const [showRest, setShowRest] = useState(true);
  const [dest, setDest] = useState('');
  const [activeDest, setActiveDest] = useState('');
  const [selPOI, setSelPOI] = useState<any>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue:1.06, duration:1200, useNativeDriver:true }),
      Animated.timing(pulseAnim, { toValue:1, duration:1200, useNativeDriver:true }),
    ])).start();
  }, []);

  // Map grid POIs (demo grid layout)
  const gridPOIs = [
    ...(showFuel ? [
      { id:'f1', icon:'⛽', color:C.yellow, x:0.25, y:0.28, name:'Pilot Flying J', detail:'$3.89/gal · ★4.2' },
      { id:'f2', icon:'⛽', color:C.yellow, x:0.65, y:0.55, name:"Love's Travel Stop", detail:'$3.95/gal · ★4.0' },
    ] : []),
    ...(showEV ? [
      { id:'e1', icon:'⚡', color:C.accent, x:0.42, y:0.38, name:'Tesla Megacharger', detail:'350kW · 4/6 ports' },
    ] : []),
    ...(showRest ? [
      { id:'r1', icon:'🚛', color:C.green, x:0.55, y:0.22, name:'Iowa 80 Truck Stop', detail:'217/900 parking · Shower' },
      { id:'r2', icon:'🚛', color:C.green, x:0.18, y:0.62, name:'TA Travel Center', detail:'0/60 parking · Open' },
    ] : []),
  ];

  return (
    <View style={ms.container}>
      {/* Simulated dark map background */}
      <View style={ms.mapBg}>
        {/* Road lines */}
        {[[0,H*0.4,W,H*0.4],[0,H*0.6,W,H*0.6],[W*0.35,0,W*0.35,H],[W*0.65,0,W*0.65,H]].map((r,i)=>(
          <View key={i} style={[ms.road, { left:r[0], top:r[1], width: i<2?W:2, height: i<2?2:H }]} />
        ))}
        {/* Highway highlight */}
        <View style={[ms.highway, { top: H*0.4-3, left:0, width:W }]} />

        {/* Route line if destination set */}
        {activeDest !== '' && (
          <View style={ms.routeLine} />
        )}

        {/* User location */}
        <Animated.View style={[ms.userDot, { transform:[{ scale: pulseAnim }] }]}>
          <View style={ms.userDotInner} />
          <View style={ms.userDotRing} />
        </Animated.View>

        {/* POI markers */}
        {gridPOIs.map(p => (
          <TouchableOpacity
            key={p.id}
            style={[ms.poi, { left: W * p.x - 19, top: (H-200) * p.y - 19, borderColor: p.color }]}
            onPress={() => setSelPOI(p)}
          >
            <Text style={{ fontSize:18 }}>{p.icon}</Text>
          </TouchableOpacity>
        ))}

        {/* Destination pin */}
        {activeDest !== '' && (
          <View style={[ms.destPin, { left: W*0.72-14, top: (H-200)*0.25-14 }]}>
            <Text style={{ fontSize:24 }}>🏁</Text>
          </View>
        )}
      </View>

      {/* Weather alert */}
      <View style={ms.alertBanner}>
        <Text style={ms.alertTxt}>⚠  WIND 65km/h · I-80 mile 300–340  ·  TAP FOR DETAILS</Text>
      </View>

      {/* Search bar */}
      <View style={ms.searchRow}>
        <View style={ms.searchBox}>
          <Text style={{ fontSize:15, marginRight:8 }}>🔍</Text>
          <TextInput
            style={ms.searchInput}
            placeholder="Where to?"
            placeholderTextColor={C.muted}
            value={dest}
            onChangeText={setDest}
            onSubmitEditing={() => { if(dest.trim()){ setActiveDest(dest.trim()); setDest(''); }}}
            returnKeyType="search"
          />
        </View>
        {activeDest !== '' && (
          <TouchableOpacity style={ms.clearBtn} onPress={() => setActiveDest('')}>
            <Text style={{ color:C.sub }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Route banner */}
      {activeDest !== '' && (
        <View style={ms.routeBanner}>
          <View style={ms.rStat}><Text style={ms.rVal}>247</Text><Text style={ms.rLbl}>KM</Text></View>
          <View style={ms.rDiv} />
          <View style={ms.rStat}><Text style={ms.rVal}>3h 12m</Text><Text style={ms.rLbl}>DRIVE TIME</Text></View>
          <View style={ms.rDiv} />
          <View style={ms.rStat}><Text style={[ms.rVal,{color:C.green,fontSize:12}]}>TRUCK SAFE</Text><Text style={ms.rLbl}>ROUTE</Text></View>
        </View>
      )}

      {/* Layer toggles */}
      <View style={ms.layers}>
        {[
          { icon:'⛽', on:showFuel, press:()=>setShowFuel(v=>!v), col:C.yellow },
          { icon:'⚡', on:showEV,   press:()=>setShowEV(v=>!v),   col:C.accent },
          { icon:'🚛', on:showRest, press:()=>setShowRest(v=>!v), col:C.green },
        ].map((l,i)=>(
          <TouchableOpacity key={i} style={[ms.layerBtn, l.on && { borderColor:l.col, backgroundColor:l.col+'22' }]} onPress={l.press}>
            <Text style={{ fontSize:20 }}>{l.icon}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* POI detail card */}
      {selPOI && (
        <View style={ms.poiCard}>
          <View style={ms.poiTop}>
            <Text style={{ fontSize:32 }}>{selPOI.icon}</Text>
            <View style={{ flex:1 }}>
              <Text style={ms.poiName}>{selPOI.name}</Text>
              <Text style={ms.poiDetail}>{selPOI.detail}</Text>
            </View>
            <TouchableOpacity onPress={()=>setSelPOI(null)} style={ms.poiClose}>
              <Text style={{ color:C.muted, fontSize:14 }}>✕</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={ms.routeBtn} onPress={() => { setActiveDest(selPOI.name); setSelPOI(null); }}>
            <Text style={ms.routeBtnTxt}>🚛  ROUTE HERE</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const ms = StyleSheet.create({
  container: { flex:1, backgroundColor:C.bg },
  mapBg: { flex:1, backgroundColor:'#141820', position:'relative', overflow:'hidden' },
  road: { position:'absolute', backgroundColor:'#232B3A' },
  highway: { position:'absolute', height:8, backgroundColor:'#2A3448' },
  routeLine: { position:'absolute', left:W*0.5-1, top:H*0.5, width:2, height:H*0.25*-1+100, backgroundColor:C.primary, opacity:0.8, transform:[{rotate:'-35deg'}] },
  userDot: { position:'absolute', left:W*0.5-18, top:(H-200)*0.5-18, width:36, height:36, alignItems:'center', justifyContent:'center' },
  userDotInner: { width:14, height:14, borderRadius:7, backgroundColor:C.accent, position:'absolute' },
  userDotRing: { width:36, height:36, borderRadius:18, borderWidth:2, borderColor:C.accent, opacity:0.4, position:'absolute' },
  poi: { position:'absolute', width:38, height:38, borderRadius:19, backgroundColor:C.bgCard, alignItems:'center', justifyContent:'center', borderWidth:2 },
  destPin: { position:'absolute' },

  alertBanner: { position:'absolute', top: Platform.OS==='ios'?54:34, left:16, right:16, backgroundColor:'#C47D0E', borderRadius:10, paddingHorizontal:12, paddingVertical:6, alignItems:'center' },
  alertTxt: { color:'#0C0E13', fontWeight:'700', fontSize:11, letterSpacing:0.5 },

  searchRow: { position:'absolute', top: Platform.OS==='ios'?96:76, left:16, right:16, flexDirection:'row', gap:8 },
  searchBox: { flex:1, flexDirection:'row', alignItems:'center', backgroundColor:C.bgCard, borderRadius:16, paddingHorizontal:14, paddingVertical:10, borderWidth:1, borderColor:C.border },
  searchInput: { flex:1, color:C.text, fontSize:15 },
  clearBtn: { width:44, height:44, backgroundColor:C.bgCard, borderRadius:16, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:C.border },

  routeBanner: { position:'absolute', top: Platform.OS==='ios'?150:130, left:16, right:16, backgroundColor:C.bgCard, borderRadius:16, padding:12, flexDirection:'row', justifyContent:'space-around', borderWidth:1, borderColor:C.primary },
  rStat: { alignItems:'center' },
  rVal: { color:C.text, fontWeight:'800', fontSize:17, letterSpacing:1 },
  rLbl: { color:C.muted, fontSize:9, letterSpacing:2 },
  rDiv: { width:1, backgroundColor:C.border },

  layers: { position:'absolute', right:12, top:'36%', gap:8 },
  layerBtn: { width:46, height:46, borderRadius:10, backgroundColor:C.bgCard, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:C.border },

  poiCard: { position:'absolute', bottom:16, left:12, right:12, backgroundColor:C.bgCard, borderRadius:20, padding:16, borderWidth:1, borderColor:C.border },
  poiTop: { flexDirection:'row', alignItems:'center', gap:12, marginBottom:12 },
  poiName: { color:C.text, fontWeight:'700', fontSize:15 },
  poiDetail: { color:C.sub, fontSize:12, marginTop:2 },
  poiClose: { width:28, height:28, borderRadius:14, backgroundColor:C.bgEl, alignItems:'center', justifyContent:'center' },
  routeBtn: { backgroundColor:C.primary, borderRadius:12, paddingVertical:12, alignItems:'center' },
  routeBtnTxt: { color:C.bg, fontWeight:'800', fontSize:14, letterSpacing:2 },
});

// ─── FUEL SCREEN ──────────────────────────────────────────────────────────────
function FuelScreen() {
  const [tab, setTab] = useState<'diesel'|'ev'>('diesel');
  const [sort, setSort] = useState<'distance'|'price'|'rating'>('distance');

  const diesel = [...FUEL_STATIONS].sort((a,b) => sort==='price'?a.diesel-b.diesel : sort==='rating'?b.rating-a.rating : a.dist-b.dist);
  const ev = [...EV_STATIONS].sort((a,b) => sort==='price'?a.price-b.price : a.dist-b.dist);
  const data: any[] = tab === 'diesel' ? diesel : ev;

  return (
    <View style={{ flex:1, backgroundColor:C.bg }}>
      <View style={fs.header}>
        <Text style={fs.title}>FUEL & CHARGE</Text>
        <Text style={fs.sub}>Diesel · DEF · EV · Prices · Ratings</Text>
      </View>

      <View style={fs.tabs}>
        <TouchableOpacity style={[fs.tab, tab==='diesel' && fs.tabOn]} onPress={()=>setTab('diesel')}>
          <Text style={[fs.tabTxt, tab==='diesel' && fs.tabTxtOn]}>⛽  DIESEL</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[fs.tab, tab==='ev' && { ...fs.tabOn, borderColor:C.accent }]} onPress={()=>setTab('ev')}>
          <Text style={[fs.tabTxt, tab==='ev' && { color:C.accent }]}>⚡  ELECTRIC</Text>
        </TouchableOpacity>
      </View>

      <View style={fs.sortRow}>
        <Text style={fs.sortLbl}>SORT:</Text>
        {(['distance','price','rating'] as const).map(s=>(
          <TouchableOpacity key={s} style={[fs.sortBtn, sort===s && fs.sortBtnOn]} onPress={()=>setSort(s)}>
            <Text style={[fs.sortTxt, sort===s && { color:C.primary }]}>{s.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
        <View style={fs.countBadge}><Text style={{ color:C.sub, fontWeight:'700', fontSize:12 }}>{data.length}</Text></View>
      </View>

      <FlatList
        data={data}
        keyExtractor={i=>i.id}
        contentContainerStyle={{ padding:16, paddingBottom:100 }}
        renderItem={({ item }) => tab==='diesel'
          ? (
            <View style={fs.card}>
              <View style={fs.cardTop}>
                <View style={fs.iconBox}><Text style={{ fontSize:26 }}>⛽</Text></View>
                <View style={{ flex:1 }}>
                  <Text style={fs.name}>{item.name}</Text>
                  <Text style={fs.addr}>{item.addr}</Text>
                  <View style={{ flexDirection:'row', alignItems:'center', gap:6, marginTop:2 }}>
                    <Text style={{ color:C.yellow, fontSize:11 }}>{stars(item.rating)}</Text>
                    <Text style={fs.rTxt}>{item.rating} · {item.reviews.toLocaleString()}</Text>
                  </View>
                </View>
                <View style={{ alignItems:'center' }}>
                  <Text style={fs.distVal}>{item.dist}</Text>
                  <Text style={fs.distUnit}>KM</Text>
                </View>
              </View>
              <View style={fs.priceRow}>
                <PBox label="DIESEL" val={`$${item.diesel.toFixed(2)}`} unit="/gal" col={C.yellow} />
                {item.def ? <PBox label="DEF" val={`$${item.def.toFixed(2)}`} unit="/gal" col={C.accent} /> : <View style={{flex:1}} />}
                <PBox label="STATUS" val={item.open?'OPEN':'CLOSED'} unit="" col={item.open?C.green:C.red} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection:'row', gap:6 }}>
                  {item.scales && <Chip>⚖️ Scales</Chip>}
                  {item.wash && <Chip>🚿 Wash</Chip>}
                  {item.amenities.slice(0,4).map((a:string)=><Chip key={a}>{a}</Chip>)}
                </View>
              </ScrollView>
            </View>
          ) : (
            <View style={fs.card}>
              <View style={fs.cardTop}>
                <View style={[fs.iconBox, { backgroundColor:C.accent+'22' }]}><Text style={{ fontSize:26 }}>⚡</Text></View>
                <View style={{ flex:1 }}>
                  <Text style={fs.name}>{item.name}</Text>
                  <Text style={[fs.addr, { color:C.accent }]}>{item.network}</Text>
                  <Text style={fs.addr}>{item.addr}</Text>
                </View>
                <View style={{ alignItems:'center' }}>
                  <Text style={fs.distVal}>{item.dist}</Text>
                  <Text style={fs.distUnit}>KM</Text>
                </View>
              </View>
              <View style={fs.priceRow}>
                <PBox label="MAX POWER" val={`${item.kw}kW`} unit="" col={C.accent} />
                <PBox label="AVAILABLE" val={`${item.avail}/${item.total}`} unit="ports" col={item.avail>0?C.green:C.red} />
                <PBox label="$/kWh" val={`$${item.price}`} unit="/kWh" col={C.text} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection:'row', gap:6 }}>
                  {item.connectors.map((c:string)=><Chip key={c}>🔌 {c}</Chip>)}
                  <Chip col={item.open?C.green:C.red}>{item.open?'🟢 Open':'🔴 Closed'}</Chip>
                </View>
              </ScrollView>
            </View>
          )
        }
      />
    </View>
  );
}

const PBox = ({ label, val, unit, col }: any) => (
  <View style={fs.pbox}>
    <Text style={fs.pLbl}>{label}</Text>
    <Text style={[fs.pVal, { color:col }]}>{val}</Text>
    {unit ? <Text style={fs.pUnit}>{unit}</Text> : null}
  </View>
);

const Chip = ({ children, col }: any) => (
  <View style={[fs.chip, col && { borderColor:col+'55', backgroundColor:col+'11' }]}>
    <Text style={[fs.chipTxt, col && { color:col }]}>{children}</Text>
  </View>
);

const fs = StyleSheet.create({
  header: { paddingHorizontal:20, paddingTop:16, paddingBottom:12, borderBottomWidth:1, borderColor:C.border },
  title: { color:C.text, fontWeight:'900', fontSize:28, letterSpacing:4 },
  sub: { color:C.muted, fontSize:11, letterSpacing:2, marginTop:2 },
  tabs: { flexDirection:'row', padding:16, gap:8 },
  tab: { flex:1, paddingVertical:10, alignItems:'center', borderRadius:12, borderWidth:1, borderColor:C.border, backgroundColor:C.bgCard },
  tabOn: { borderColor:C.primary, backgroundColor:C.primary+'22' },
  tabTxt: { color:C.muted, fontWeight:'700', fontSize:12, letterSpacing:2 },
  tabTxtOn: { color:C.primary },
  sortRow: { flexDirection:'row', alignItems:'center', paddingHorizontal:16, paddingBottom:10, gap:6 },
  sortLbl: { color:C.muted, fontSize:10, letterSpacing:2 },
  sortBtn: { paddingHorizontal:10, paddingVertical:4, borderRadius:999, borderWidth:1, borderColor:C.border },
  sortBtnOn: { borderColor:C.primary, backgroundColor:C.primary+'22' },
  sortTxt: { color:C.muted, fontSize:10, letterSpacing:1, fontWeight:'600' },
  countBadge: { marginLeft:'auto', width:26, height:26, borderRadius:13, backgroundColor:C.bgEl, alignItems:'center', justifyContent:'center' },
  card: { backgroundColor:C.bgCard, borderRadius:20, padding:16, marginBottom:12, borderWidth:1, borderColor:C.border },
  cardTop: { flexDirection:'row', alignItems:'center', gap:12, marginBottom:12 },
  iconBox: { width:46, height:46, borderRadius:10, backgroundColor:C.yellow+'22', alignItems:'center', justifyContent:'center' },
  name: { color:C.text, fontWeight:'700', fontSize:14 },
  addr: { color:C.sub, fontSize:12, marginTop:1 },
  rTxt: { color:C.muted, fontSize:10 },
  distVal: { color:C.text, fontWeight:'900', fontSize:20 },
  distUnit: { color:C.muted, fontSize:9, letterSpacing:1 },
  priceRow: { flexDirection:'row', gap:6, marginBottom:10 },
  pbox: { flex:1, alignItems:'center', paddingVertical:8, borderRadius:10, borderWidth:1, borderColor:C.border, backgroundColor:C.bgEl },
  pLbl: { color:C.muted, fontSize:8, letterSpacing:1.5, marginBottom:2 },
  pVal: { fontWeight:'800', fontSize:15 },
  pUnit: { color:C.muted, fontSize:8 },
  chip: { paddingHorizontal:10, paddingVertical:4, borderRadius:999, backgroundColor:C.bgEl, borderWidth:1, borderColor:C.border },
  chipTxt: { color:C.sub, fontSize:11 },
});

// ─── REST SCREEN ──────────────────────────────────────────────────────────────
function RestScreen() {
  const [filters, setFilters] = useState<Set<string>>(new Set());
  const [openOnly, setOpenOnly] = useState(false);
  const [expanded, setExpanded] = useState<string|null>(null);

  const FLTRS = [
    { k:'shower', icon:'🚿', label:'Shower' },
    { k:'food', icon:'🍽️', label:'Food' },
    { k:'sleepover', icon:'🛏️', label:'Sleepover' },
    { k:'laundry', icon:'🧺', label:'Laundry' },
  ];

  const toggle = (k: string) => { const n=new Set(filters); n.has(k)?n.delete(k):n.add(k); setFilters(n); };

  const visible = REST_STOPS.filter(s => {
    if (openOnly && !s.open) return false;
    if (filters.has('shower') && !s.shower) return false;
    if (filters.has('food') && !s.food) return false;
    if (filters.has('laundry') && !s.laundry) return false;
    if (filters.has('sleepover') && !s.sleepover) return false;
    return true;
  });

  return (
    <View style={{ flex:1, backgroundColor:C.bg }}>
      <View style={rs.header}>
        <Text style={rs.title}>REST STOPS</Text>
        <Text style={rs.sub}>Showers · Food · Parking · Sleepover</Text>
      </View>

      <View style={rs.filterRow}>
        {FLTRS.map(f=>(
          <TouchableOpacity key={f.k} style={[rs.chip, filters.has(f.k) && rs.chipOn]} onPress={()=>toggle(f.k)}>
            <Text style={{ fontSize:13 }}>{f.icon}</Text>
            <Text style={[rs.chipTxt, filters.has(f.k) && { color:C.primary }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={rs.toggleRow}>
        <Text style={rs.toggleLbl}>OPEN NOW ONLY</Text>
        <Switch value={openOnly} onValueChange={setOpenOnly} trackColor={{ false:C.border, true:C.green+'88' }} thumbColor={openOnly?C.green:C.muted} />
        <Text style={{ color:C.sub, fontSize:12, fontWeight:'600', marginLeft:'auto' }}>{visible.length} stops</Text>
      </View>

      <FlatList
        data={visible}
        keyExtractor={i=>i.id}
        contentContainerStyle={{ padding:16, paddingBottom:100 }}
        renderItem={({ item }) => {
          const isExp = expanded===item.id;
          const pPct = item.parkAvail/item.parkTotal;
          const pCol = pPct>0.3?C.green:pPct>0.1?C.yellow:C.red;
          return (
            <TouchableOpacity style={[rs.card, isExp && rs.cardExp]} onPress={()=>setExpanded(isExp?null:item.id)}>
              <View style={rs.cardTop}>
                <View style={{ flex:1 }}>
                  <Text style={rs.name}>{item.name}</Text>
                  <Text style={rs.addr}>{item.addr} · {item.dist}km</Text>
                  <View style={{ flexDirection:'row', alignItems:'center', gap:6, marginTop:3 }}>
                    <Text style={{ color:C.yellow, fontSize:11 }}>{stars(item.rating)}</Text>
                    <Text style={{ color:C.muted, fontSize:10 }}>{item.rating} · {item.reviews.toLocaleString()}</Text>
                  </View>
                </View>
                <View style={[rs.badge, { borderColor:item.open?C.green:C.red, backgroundColor:(item.open?C.green:C.red)+'22' }]}>
                  <Text style={{ color:item.open?C.green:C.red, fontWeight:'700', fontSize:11 }}>{item.open?'OPEN':'CLOSED'}</Text>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom:10 }}>
                <View style={{ flexDirection:'row', gap:6 }}>
                  {item.shower && <MiniC icon="🚿" val={`$${item.showerCost}`} />}
                  {item.food && <MiniC icon="🍽️" val={`${item.restaurants.length} opt`} />}
                  {item.sleepover && <MiniC icon="🛏️" val={`$${item.sleeperCost}/night`} col={C.accent+'33'} />}
                  {item.laundry && <MiniC icon="🧺" val="Laundry" />}
                </View>
              </ScrollView>

              <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:4 }}>
                <Text style={rs.parkLbl}>🅿️ TRUCK PARKING</Text>
                <Text style={[rs.parkLbl, { color:pCol }]}>{item.parkAvail}/{item.parkTotal} FREE</Text>
              </View>
              <View style={rs.bar}><View style={[rs.barFill, { width:`${pPct*100}%` as any, backgroundColor:pCol }]} /></View>

              {isExp && (
                <View style={rs.expanded}>
                  <Text style={rs.expLbl}>🍔 FOOD OPTIONS</Text>
                  <View style={{ flexDirection:'row', flexWrap:'wrap', gap:6, marginTop:6, marginBottom:12 }}>
                    {item.restaurants.map((r:string)=><View key={r} style={rs.tag}><Text style={{ color:C.sub, fontSize:12 }}>{r}</Text></View>)}
                  </View>
                  <Text style={rs.expLbl}>✅ AMENITIES</Text>
                  <View style={{ flexDirection:'row', flexWrap:'wrap', gap:6, marginTop:6, marginBottom:14 }}>
                    {item.amenities.map((a:string)=><View key={a} style={rs.tag}><Text style={{ color:C.sub, fontSize:12 }}>{a}</Text></View>)}
                  </View>
                  <View style={{ flexDirection:'row', gap:8 }}>
                    <TouchableOpacity style={[rs.actBtn, { backgroundColor:C.primary }]}>
                      <Text style={{ color:C.bg, fontWeight:'800', fontSize:13, letterSpacing:1.5 }}>🚛  ROUTE HERE</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[rs.actBtn, { backgroundColor:C.bgEl, borderWidth:1, borderColor:C.border }]}>
                      <Text style={{ color:C.sub, fontWeight:'700', fontSize:13 }}>⭐  REVIEW</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const MiniC = ({ icon, val, col }: any) => (
  <View style={[rs.mini, col && { backgroundColor:col }]}>
    <Text style={{ fontSize:12 }}>{icon}</Text>
    <Text style={{ color:C.sub, fontSize:11 }}>{val}</Text>
  </View>
);

const rs = StyleSheet.create({
  header: { paddingHorizontal:20, paddingTop:16, paddingBottom:12, borderBottomWidth:1, borderColor:C.border },
  title: { color:C.text, fontWeight:'900', fontSize:28, letterSpacing:4 },
  sub: { color:C.muted, fontSize:11, letterSpacing:2, marginTop:2 },
  filterRow: { flexDirection:'row', flexWrap:'wrap', padding:16, gap:8 },
  chip: { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:12, paddingVertical:6, borderRadius:999, borderWidth:1, borderColor:C.border, backgroundColor:C.bgCard },
  chipOn: { borderColor:C.primary, backgroundColor:C.primary+'22' },
  chipTxt: { color:C.muted, fontSize:12, fontWeight:'600' },
  toggleRow: { flexDirection:'row', alignItems:'center', paddingHorizontal:16, paddingBottom:10, gap:8 },
  toggleLbl: { color:C.muted, fontSize:11, letterSpacing:2 },
  card: { backgroundColor:C.bgCard, borderRadius:20, padding:16, marginBottom:12, borderWidth:1, borderColor:C.border },
  cardExp: { borderColor:C.primary+'55' },
  cardTop: { flexDirection:'row', alignItems:'flex-start', gap:12, marginBottom:10 },
  name: { color:C.text, fontWeight:'700', fontSize:14 },
  addr: { color:C.sub, fontSize:12, marginTop:2 },
  badge: { paddingHorizontal:8, paddingVertical:3, borderRadius:8, borderWidth:1 },
  mini: { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:8, paddingVertical:3, borderRadius:8, backgroundColor:C.bgEl, borderWidth:1, borderColor:C.border },
  parkLbl: { color:C.muted, fontSize:10, letterSpacing:1, fontWeight:'600' },
  bar: { height:6, backgroundColor:C.bgEl, borderRadius:999, overflow:'hidden', marginBottom:2 },
  barFill: { height:'100%', borderRadius:999 },
  expanded: { marginTop:12, paddingTop:12, borderTopWidth:1, borderColor:C.border },
  expLbl: { color:C.muted, fontSize:10, letterSpacing:2, fontWeight:'700' },
  tag: { paddingHorizontal:10, paddingVertical:4, borderRadius:8, backgroundColor:C.bgEl, borderWidth:1, borderColor:C.border },
  actBtn: { flex:1, borderRadius:12, paddingVertical:12, alignItems:'center' },
});

// ─── HOS SCREEN ───────────────────────────────────────────────────────────────
function HOSScreen() {
  const [curStatus, setCurStatus] = useState<keyof typeof DUTY_STATUS>('off_duty');
  const [elapsed, setElapsed] = useState(0);
  const [driveMins, setDriveMins] = useState(387);
  const [onDutyMins, setOnDutyMins] = useState(521);
  const [cycleMins, setCycleMins] = useState(2840);
  const [logs, setLogs] = useState([
    { id:'l1', status:'off_duty', start:'06:00', end:'14:00', dur:'8h 00m' },
    { id:'l2', status:'on_duty', start:'14:00', end:'14:30', dur:'0h 30m' },
    { id:'l3', status:'driving', start:'14:30', end:'21:00', dur:'6h 27m' },
  ]);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const t = setInterval(()=>setElapsed(e=>e+1), 1000);
    return ()=>clearInterval(t);
  }, []);

  useEffect(() => {
    setElapsed(0);
    if (curStatus === 'driving') {
      Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue:1.04, duration:900, useNativeDriver:true }),
        Animated.timing(pulseAnim, { toValue:1, duration:900, useNativeDriver:true }),
      ])).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [curStatus]);

  const changeStatus = (st: keyof typeof DUTY_STATUS) => {
    if (st === curStatus) return;
    Alert.alert(`Switch to ${DUTY_STATUS[st].label}?`, '', [
      { text:'Cancel', style:'cancel' },
      { text:'Confirm', onPress: () => {
        setCurStatus(st);
        setLogs(prev => [...prev, { id:String(Date.now()), status:st, start: new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}), end:'Now', dur:'—' }]);
      }},
    ]);
  };

  const cfg = DUTY_STATUS[curStatus];
  const dPct = barPct(driveMins, HOS_LIMITS.driving);
  const oPct = barPct(onDutyMins, HOS_LIMITS.onDuty);
  const cPct = barPct(cycleMins, HOS_LIMITS.cycle);

  return (
    <ScrollView style={{ flex:1, backgroundColor:C.bg }} contentContainerStyle={{ paddingBottom:120 }}>
      <View style={hs.header}>
        <Text style={hs.title}>HOS TRACKER</Text>
        <Text style={hs.sub}>FMCSA 11 / 14 / 70-Hour Rules</Text>
      </View>

      {/* Hero */}
      <Animated.View style={[hs.hero, { borderColor:cfg.color, transform:[{scale:pulseAnim}] }]}>
        <Text style={{ fontSize:56, marginBottom:8 }}>{cfg.icon}</Text>
        <Text style={[hs.heroLabel, { color:cfg.color }]}>{cfg.label}</Text>
        <Text style={hs.heroTimer}>{fmtSec(elapsed)}</Text>
        <Text style={hs.heroDot}>CURRENT STATUS TIMER</Text>
      </Animated.View>

      {/* Status grid */}
      <View style={hs.grid}>
        {(Object.keys(DUTY_STATUS) as (keyof typeof DUTY_STATUS)[]).map(st=>{
          const c = DUTY_STATUS[st];
          const isOn = curStatus===st;
          return (
            <TouchableOpacity key={st} style={[hs.stBtn, isOn && { borderColor:c.color, backgroundColor:c.color+'22' }]} onPress={()=>changeStatus(st)}>
              <Text style={{ fontSize:26 }}>{c.icon}</Text>
              <Text style={[hs.stLbl, isOn && { color:c.color }]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Gauges */}
      <View style={{ paddingHorizontal:20, marginBottom:20 }}>
        <Text style={hs.secLbl}>HOS LIMITS</Text>
        <HOSGauge label="DRIVING TIME" rule="11-Hour Rule" used={driveMins} limit={HOS_LIMITS.driving} p={dPct} col={barCol(dPct)} />
        <HOSGauge label="ON-DUTY TIME" rule="14-Hour Rule" used={onDutyMins} limit={HOS_LIMITS.onDuty} p={oPct} col={barCol(oPct)} />
        <HOSGauge label="CYCLE TIME" rule="70-Hour / 8-Day" used={cycleMins} limit={HOS_LIMITS.cycle} p={cPct} col={barCol(cPct)} />
      </View>

      {/* Warning */}
      {dPct > 0.5 && (
        <View style={[hs.warn, { borderColor: dPct>0.85?C.red:C.yellow }]}>
          <Text style={{ fontSize:22 }}>{dPct>0.85?'🚨':'⚠️'}</Text>
          <View style={{ flex:1 }}>
            <Text style={hs.warnTitle}>{dPct>0.85?'DRIVING LIMIT CRITICAL':'APPROACHING LIMIT'}</Text>
            <Text style={hs.warnTxt}>Only {fmtMin(Math.max(0,HOS_LIMITS.driving-driveMins))} of drive time remaining.</Text>
          </View>
        </View>
      )}

      {/* Log */}
      <View style={{ paddingHorizontal:20 }}>
        <Text style={hs.secLbl}>TODAY'S LOG</Text>
        {[...logs].reverse().map(l=>{
          const c = DUTY_STATUS[l.status as keyof typeof DUTY_STATUS] ?? DUTY_STATUS.off_duty;
          return (
            <View key={l.id} style={hs.logRow}>
              <View style={[hs.logDot, { backgroundColor:c.color }]} />
              <View style={{ flex:1 }}>
                <Text style={hs.logSt}>{c.icon}  {c.label}</Text>
                <Text style={hs.logTime}>{l.start} → {l.end}</Text>
              </View>
              <Text style={hs.logDur}>{l.dur}</Text>
            </View>
          );
        })}
      </View>

      {/* Reset */}
      <View style={{ paddingHorizontal:20, marginTop:20 }}>
        <Text style={hs.resetNote}>After 10 consecutive hours off duty your 11h/14h clocks reset. Use the button below after a qualifying 34-hour restart.</Text>
        <TouchableOpacity style={hs.resetBtn} onPress={()=>Alert.alert('34-Hour Restart','Clocks reset after qualifying rest.',[ { text:'Cancel', style:'cancel' }, { text:'RESET', style:'destructive', onPress:()=>{ setDriveMins(0); setOnDutyMins(0); setLogs([]); }}])}>
          <Text style={hs.resetTxt}>🔄  34-HOUR RESTART RESET</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const HOSGauge = ({ label, rule, used, limit, p, col }: any) => (
  <View style={hs.gauge}>
    <View style={{ flexDirection:'row', justifyContent:'space-between', marginBottom:10 }}>
      <View><Text style={hs.gLbl}>{label}</Text><Text style={hs.gRule}>{rule}</Text></View>
      <View style={{ alignItems:'flex-end' }}>
        <Text style={[hs.gRem, { color:col }]}>{fmtMin(Math.max(0,limit-used))}</Text>
        <Text style={{ color:C.muted, fontSize:9, letterSpacing:2 }}>REMAINING</Text>
      </View>
    </View>
    <View style={hs.gTrack}><View style={[hs.gFill, { width:`${p*100}%` as any, backgroundColor:col }]} /></View>
    <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop:3 }}>
      <Text style={{ color:C.muted, fontSize:10 }}>{fmtMin(used)} used</Text>
      <Text style={{ color:C.muted, fontSize:10 }}>of {fmtMin(limit)}</Text>
    </View>
  </View>
);

const hs = StyleSheet.create({
  header: { paddingHorizontal:20, paddingTop:16, paddingBottom:12, borderBottomWidth:1, borderColor:C.border },
  title: { color:C.text, fontWeight:'900', fontSize:28, letterSpacing:4 },
  sub: { color:C.muted, fontSize:11, letterSpacing:2, marginTop:2 },
  hero: { margin:20, padding:24, borderRadius:20, backgroundColor:C.bgCard, alignItems:'center', borderWidth:2 },
  heroLabel: { fontWeight:'900', fontSize:22, letterSpacing:4, marginBottom:8 },
  heroTimer: { fontWeight:'900', fontSize:36, color:C.text, letterSpacing:2, fontVariant:['tabular-nums'] },
  heroDot: { color:C.muted, fontSize:10, letterSpacing:3, marginTop:8 },
  grid: { flexDirection:'row', flexWrap:'wrap', paddingHorizontal:16, gap:8, marginBottom:20 },
  stBtn: { flex:1, minWidth:'44%', alignItems:'center', paddingVertical:12, borderRadius:14, borderWidth:1, borderColor:C.border, backgroundColor:C.bgCard, gap:4 },
  stLbl: { color:C.muted, fontWeight:'700', fontSize:10, letterSpacing:1.5 },
  secLbl: { color:C.muted, fontWeight:'700', fontSize:10, letterSpacing:3, marginBottom:12 },
  gauge: { backgroundColor:C.bgCard, borderRadius:14, padding:16, marginBottom:10, borderWidth:1, borderColor:C.border },
  gLbl: { color:C.text, fontWeight:'700', fontSize:14 },
  gRule: { color:C.muted, fontSize:10, letterSpacing:1 },
  gRem: { fontWeight:'800', fontSize:18 },
  gTrack: { height:10, backgroundColor:C.bgEl, borderRadius:999, overflow:'hidden' },
  gFill: { height:'100%', borderRadius:999 },
  warn: { flexDirection:'row', alignItems:'flex-start', marginHorizontal:20, marginBottom:16, padding:16, borderRadius:14, borderWidth:1, backgroundColor:C.bgCard, gap:12 },
  warnTitle: { color:C.text, fontWeight:'700', fontSize:13, letterSpacing:1, marginBottom:3 },
  warnTxt: { color:C.sub, fontSize:12 },
  logRow: { flexDirection:'row', alignItems:'center', paddingVertical:8, gap:12 },
  logDot: { width:10, height:10, borderRadius:5 },
  logSt: { color:C.text, fontWeight:'600', fontSize:13 },
  logTime: { color:C.muted, fontSize:11, fontVariant:['tabular-nums'] },
  logDur: { color:C.sub, fontWeight:'700', fontSize:12 },
  resetNote: { color:C.muted, fontSize:12, lineHeight:18, marginBottom:14 },
  resetBtn: { borderWidth:1, borderColor:C.red, borderRadius:12, paddingVertical:14, alignItems:'center', marginBottom:8 },
  resetTxt: { color:C.red, fontWeight:'800', fontSize:13, letterSpacing:1 },
});

// ─── CHAT SCREEN ──────────────────────────────────────────────────────────────
function ChatScreen() {
  const [tab, setTab] = useState<'community'|'support'>('community');
  const [commMsgs, setCommMsgs] = useState(CHAT_SEED);
  const [suppMsgs, setSuppMsgs] = useState(SUPPORT_SEED);
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const AUTO_C = ['Thanks for the heads up! 🙏','Saving this for my route notes','Same here, saw that earlier','Stay safe out there ✊'];
  const AUTO_S = ["Got it! Looking into that for you now. Our team will follow up shortly.", "Can you share your current location so we can assist faster?", "Checking our database for that — one moment..."];
  const QUICK_C = ['⛽ Fuel prices','🛣️ Road conditions','🅿️ Parking tips','⚠️ Hazard alert','🍔 Food spots'];
  const QUICK_S = ['🗺️ Map not loading','⛽ Wrong price','🅿️ Parking issue','🔒 Account help','📞 Emergency'];

  const msgs = tab==='community' ? commMsgs : suppMsgs;

  const send = () => {
    if (!input.trim()) return;
    const msg: any = { id:String(Date.now()), text:input.trim(), from:'user', user:'You', loc:'', time:'now' };
    if (tab==='community') {
      setCommMsgs(p=>[...p,msg]);
      setTimeout(()=>{
        const r: any = { id:String(Date.now()+1), text:AUTO_C[Math.floor(Math.random()*AUTO_C.length)], from:'community', user:'Road_Runner_87', loc:'On the road', time:'just now' };
        setCommMsgs(p=>[...p,r]);
        scrollRef.current?.scrollToEnd({ animated:true });
      }, 1600);
    } else {
      setSuppMsgs(p=>[...p,msg]);
      setTimeout(()=>{
        const r: any = { id:String(Date.now()+1), text:AUTO_S[Math.floor(Math.random()*AUTO_S.length)], from:'support', user:'Support Team', loc:'', time:'just now' };
        setSuppMsgs(p=>[...p,r]);
        scrollRef.current?.scrollToEnd({ animated:true });
      }, 1400);
    }
    setInput('');
    setTimeout(()=>scrollRef.current?.scrollToEnd({ animated:true }), 100);
  };

  return (
    <KeyboardAvoidingView style={{ flex:1, backgroundColor:C.bg }} behavior={Platform.OS==='ios'?'padding':undefined}>
      <View style={cs.header}>
        <View style={{ flex:1 }}>
          <Text style={cs.title}>CB RADIO</Text>
          <Text style={cs.sub}>Community · Support</Text>
        </View>
        <View style={{ flexDirection:'row', alignItems:'center', gap:6 }}>
          <View style={{ width:8, height:8, borderRadius:4, backgroundColor:C.green }} />
          <Text style={{ color:C.green, fontSize:11, fontWeight:'600' }}>247 online</Text>
        </View>
      </View>

      <View style={cs.tabs}>
        <TouchableOpacity style={[cs.tab, tab==='community' && cs.tabOn]} onPress={()=>setTab('community')}>
          <Text style={[cs.tabTxt, tab==='community' && cs.tabTxtOn]}>📡  COMMUNITY</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[cs.tab, tab==='support' && { ...cs.tabOn, borderColor:C.accent }]} onPress={()=>setTab('support')}>
          <Text style={[cs.tabTxt, tab==='support' && { color:C.accent }]}>🎧  SUPPORT</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight:38, flexGrow:0 }} contentContainerStyle={{ paddingHorizontal:16, gap:8, paddingVertical:4 }}>
        {(tab==='community'?QUICK_C:QUICK_S).map((t,i)=>(
          <TouchableOpacity key={i} style={cs.qchip} onPress={()=>setInput(t.replace(/^[^\s]+\s/,''))}>
            <Text style={{ color:C.sub, fontSize:11 }}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView ref={scrollRef} style={{ flex:1 }} contentContainerStyle={{ padding:16, gap:12 }} onContentSizeChange={()=>scrollRef.current?.scrollToEnd({ animated:true })}>
        {msgs.map(m=>{
          const isUser = m.from==='user';
          const isSup = m.from==='support';
          return (
            <View key={m.id} style={[cs.row, isUser && cs.rowUser]}>
              {!isUser && (
                <View style={[cs.avatar, isSup && { backgroundColor:C.accent+'22', borderColor:C.accent }]}>
                  <Text style={{ fontSize:14 }}>{isSup?'🎧':m.user[0]}</Text>
                </View>
              )}
              <View style={[cs.bubble, isUser && cs.bubbleUser, isSup && cs.bubbleSup]}>
                {!isUser && (
                  <View style={{ flexDirection:'row', flexWrap:'wrap', alignItems:'center', gap:6, marginBottom:3 }}>
                    <Text style={[cs.bubbleUsr, isSup && { color:C.accent }]}>{m.user}</Text>
                    {m.loc ? <Text style={{ color:C.muted, fontSize:10 }}>📍 {m.loc}</Text> : null}
                    <Text style={{ color:C.muted, fontSize:10, marginLeft:'auto' }}>{m.time}</Text>
                  </View>
                )}
                <Text style={[cs.bubbleTxt, isUser && { color:C.text }]}>{m.text}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={cs.inputBar}>
        <TextInput
          style={cs.input}
          value={input}
          onChangeText={setInput}
          placeholder={tab==='community'?'Share road intel...':'Describe your issue...'}
          placeholderTextColor={C.muted}
          multiline
          maxLength={400}
          onSubmitEditing={send}
        />
        <TouchableOpacity style={[cs.sendBtn, !input.trim() && cs.sendOff]} onPress={send} disabled={!input.trim()}>
          <Text style={{ color:input.trim()?C.bg:C.muted, fontWeight:'900', fontSize:16 }}>▶</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const cs = StyleSheet.create({
  header: { flexDirection:'row', alignItems:'flex-end', paddingHorizontal:20, paddingTop:16, paddingBottom:12, borderBottomWidth:1, borderColor:C.border },
  title: { color:C.text, fontWeight:'900', fontSize:28, letterSpacing:4 },
  sub: { color:C.muted, fontSize:11, letterSpacing:2 },
  tabs: { flexDirection:'row', padding:16, gap:8 },
  tab: { flex:1, paddingVertical:10, alignItems:'center', borderRadius:12, borderWidth:1, borderColor:C.border, backgroundColor:C.bgCard },
  tabOn: { borderColor:C.primary, backgroundColor:C.primary+'22' },
  tabTxt: { color:C.muted, fontWeight:'700', fontSize:12, letterSpacing:1.5 },
  tabTxtOn: { color:C.primary },
  qchip: { paddingHorizontal:12, paddingVertical:4, borderRadius:999, borderWidth:1, borderColor:C.border, backgroundColor:C.bgCard },
  row: { flexDirection:'row', alignItems:'flex-end', gap:8 },
  rowUser: { flexDirection:'row-reverse' },
  avatar: { width:32, height:32, borderRadius:16, backgroundColor:C.bgEl, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:C.border, flexShrink:0 },
  bubble: { maxWidth:'80%', padding:12, borderRadius:18, borderTopLeftRadius:4, backgroundColor:C.bgCard, borderWidth:1, borderColor:C.border },
  bubbleUser: { backgroundColor:C.primary+'22', borderColor:C.primary+'55', borderTopLeftRadius:18, borderTopRightRadius:4 },
  bubbleSup: { borderColor:C.accent+'44', backgroundColor:C.accent+'11' },
  bubbleUsr: { color:C.primary, fontWeight:'700', fontSize:11, letterSpacing:0.5 },
  bubbleTxt: { color:C.sub, fontSize:14, lineHeight:20 },
  inputBar: { flexDirection:'row', alignItems:'flex-end', padding:16, paddingBottom: Platform.OS==='ios'?32:16, borderTopWidth:1, borderColor:C.border, backgroundColor:C.bgCard, gap:8 },
  input: { flex:1, backgroundColor:C.bgEl, borderRadius:16, paddingHorizontal:14, paddingVertical:10, color:C.text, fontSize:14, maxHeight:90, borderWidth:1, borderColor:C.border },
  sendBtn: { width:44, height:44, borderRadius:22, backgroundColor:C.primary, alignItems:'center', justifyContent:'center' },
  sendOff: { backgroundColor:C.bgEl },
});

// ─── TAB BAR ──────────────────────────────────────────────────────────────────
const TABS = [
  { id:'map',  label:'NAVIGATE', icon:'🗺️' },
  { id:'fuel', label:'FUEL',     icon:'⛽' },
  { id:'rest', label:'REST',     icon:'🚿' },
  { id:'hos',  label:'HOS',      icon:'⏱' },
  { id:'chat', label:'CB RADIO', icon:'📡' },
];

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState('map');

  const renderScreen = () => {
    switch(activeTab) {
      case 'map':  return <MapScreen />;
      case 'fuel': return <FuelScreen />;
      case 'rest': return <RestScreen />;
      case 'hos':  return <HOSScreen />;
      case 'chat': return <ChatScreen />;
      default: return <MapScreen />;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <SafeAreaView style={{ flex:1, backgroundColor:C.bg }} edges={['top']}>
        <View style={{ flex:1 }}>
          {renderScreen()}
        </View>

        {/* Custom Tab Bar */}
        <SafeAreaView edges={['bottom']} style={{ backgroundColor:C.bgCard, borderTopWidth:1, borderTopColor:C.border }}>
          <View style={ts.bar}>
            {TABS.map(t=>{
              const isOn = activeTab===t.id;
              return (
                <TouchableOpacity key={t.id} style={[ts.item, isOn && ts.itemOn]} onPress={()=>setActiveTab(t.id)} activeOpacity={0.7}>
                  <Text style={[ts.icon, isOn && ts.iconOn]}>{t.icon}</Text>
                  <Text style={[ts.label, isOn && ts.labelOn]}>{t.label}</Text>
                  {isOn && <View style={ts.indicator} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const ts = StyleSheet.create({
  bar: { flexDirection:'row', paddingTop:8, paddingBottom:4, paddingHorizontal:4 },
  item: { flex:1, alignItems:'center', paddingVertical:4, borderRadius:10, position:'relative' },
  itemOn: { backgroundColor:C.primary+'18' },
  icon: { fontSize:20, marginBottom:2 },
  iconOn: {},
  label: { color:C.muted, fontSize:7, fontWeight:'700', letterSpacing:1 },
  labelOn: { color:C.primary },
  indicator: { position:'absolute', bottom:0, left:'20%', right:'20%', height:2, borderRadius:999, backgroundColor:C.primary },
});
