import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCipheriv,createDecipheriv} from 'node:crypto';
const src=fs.readFileSync(new URL('../scripts/chinamobile.v6.js',import.meta.url),'utf8');
const {default:run}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const iv=Buffer.from('9791027341711819');
function crypt(text,pen,decrypt=false){
 const key=Buffer.from(pen===2?'GS7VelkJl5IT1uwQ':'UVic06tpXgMNiApm');
 const c=(decrypt?createDecipheriv:createCipheriv)('aes-128-cbc',key,iv);
 return Buffer.concat([c.update(text,decrypt?'base64':'utf8'),c.final()]).toString(decrypt?'utf8':'base64');
}
async function process(path,data,pen){
 const cipher=crypt(JSON.stringify(data),pen);
 const body=pen===1?JSON.stringify({body:cipher}):cipher;
 const headers=new Headers({'X-PEN':String(pen),'Content-Length':String(body.length),'X-Keep':'yes'});
 const base=/^(homeArea|navigation)\//.test(path) ? 'h.app.coc.10086.cn/biz-orange/DH/' : 'client.app.coc.10086.cn/biz-orange/DN/';
 const out=await run({request:{url:'https://'+base+path+'/?from=init/startInit'},response:{status:200,headers,text:async()=>body}});
 assert.ok(out?.body);assert.equal(headers.get('X-Keep'),'yes');assert.equal(headers.get('x-pen'),String(pen));
 const enc=pen===1?JSON.parse(out.body).body:out.body;
 return JSON.parse(crypt(enc,pen,true));
}
for(const pen of [1,2]){
 const data={retCode:'000000',rspBody:{startImgurl:'ad.jpg',actionUrl:'https://ad.test',riskSwitch:'0',mZoneSwitchState:'1',appletLogSwitch:'1',gsmIsShow:'1',sdkAdWaitTime:5,account:'keep'}};
 const out=await process('init/startInit',data,pen);
 assert.deepEqual(out.rspBody,{startImgurl:'',actionUrl:'',riskSwitch:'0',mZoneSwitchState:'1',appletLogSwitch:'1',gsmIsShow:'1',sdkAdWaitTime:-1,account:'keep'});
 assert.deepEqual((await process('newTopPullSecond/getNewTopPullList',{retCode:'000000',rspBody:{areaList:[{ad:1}],keep:1}},pen)).rspBody,{areaList:[],keep:1});
 assert.deepEqual((await process('emotionMarket/getEmotionMarketNew',{retCode:'000000',rspBody:{pageList:[{ad:1}],keep:1}},pen)).rspBody,{pageList:[],keep:1});
 assert.deepEqual((await process('friendShake/getShakeList',{retCode:'000000',rspBody:{friendShakeDbs:[1],keep:1}},pen)).rspBody,{friendShakeDbs:[],keep:1});
 const areas={retCode:'000000',rspBody:{areaList:[{areaId:'20230710006',moduleList:[{moduleId:'2'}]},{areaId:'normal',moduleList:[{moduleId:'1'},{moduleId:'2'}]}]}};
 const home=await process('homeArea/getTopAreaList',areas,pen);
 assert.deepEqual(home.rspBody.areaList[0].moduleList,[]);
 assert.deepEqual(home.rspBody.areaList[1].moduleList,[{moduleId:'2'}]);
 const nav=await process('navigation/getNavigationNewInfo',{retCode:'000000',rspBody:{classificationList:[{bannerList:[1],keep:1}]}},pen);
 assert.deepEqual(nav.rspBody.classificationList,[{bannerList:[],keep:1}]);
 const failed={retCode:'999999',rspBody:{startImgurl:'keep'}};
 assert.deepEqual(await process('init/startInit',failed,pen),failed);
 console.log(`x-pen ${pen}: encrypted splash, pull-down, floating ad, popup, homepage areas, navigation and error response passed`);
}
for(const body of ['invalid','{}','']){
 const out=await run({request:{url:'https://client.app.coc.10086.cn/biz-orange/DN/init/startInit'},response:{status:200,headers:new Headers({'x-pen':'2'}),text:async()=>body}});
 assert.equal(out.body,body);
}
let read=false;
assert.equal(await run({request:{url:'x'},response:{status:503,text:async()=>{read=true}}}),undefined);
assert.equal(read,false);
console.log('Malformed, empty and non-200 response checks passed');

for (const pen of ['3']) {
 const response={status:200,headers:new Headers({'x-pen':pen}),text:async()=>{read=true}};
 assert.equal(await run({request:{url:'https://client.app.coc.10086.cn/biz-orange/DN/init/startInit'},response}),undefined);
 assert.equal(read,false);
}
console.log('Unknown x-pen skipped before body read');

// Use the pinned upstream module as an interoperability fixture.
import {createRequire} from 'node:module';
const dd = createRequire(import.meta.url)('./upstream/chinamobile.ads.js');
const dn='https://client.app.coc.10086.cn/biz-orange/DN/';
async function apply(url,body,pen='',method='POST'){
 const headers=new Headers({'Content-Length':'123','x-pen':pen});
 const out=await run({request:{url,method},response:{status:200,headers,text:async()=>body}});
 if(out?.body!==undefined && out.body!==body)assert.equal(headers.has('Content-Length'),false);
 return out?.body??body;
}
const nav=[{navigationId:'CT00033'},{navigationId:'ZF10001'}];
const cases=[
 ['init/startInit',{startImgurl:'ad',videoUrl:'ad',keep:1},{startImgurl:'',videoUrl:'',keep:1}],
 ['homePage/getTopAreaList',{pageCode:'00278',areaList:[{areaId:'20250829006'},{areaId:'ad'}]},{pageCode:'00278',areaList:[{areaId:'20250829006'}]}],
 ['myPageNew/getMyPageNew',{areaList:[{areaId:'20230721012'}]},{areaList:[]}],
 ['mypage/getMyPageWaterFall',[1],[]],
 ['multipleInterfaces/aggregationData',{popUpList:[1],esimPopup:[1]},{popUpList:[],esimPopup:[1]}],
 ['homepagePopup/getSortInfo',{popupSort:[{popupType:'3'}]},{popupSort:[]}],
 ['dropsAdverService/getDropsAdverNew',{iconUrl:'ad',showNum:1},undefined],
 ['titleBar/getMetaverse',{areaList:[{areaId:'20230906002'}]},{areaList:[]}],
 ['explorePage/getAdverListNew',{pageCode:'00134',areaList:[1]},{pageCode:'00134',areaList:[]}],
 ['bottomNavigationService/getNavigationInfo',{configProvinceList:[{navigationList:nav}]}],
 ['init/getNavigation',{bnavigationService:{navigationList:nav}}]
];
for(const [path,input,expected] of cases)for(const pen of ['', '1', '2', '14']){
 const url=(path.startsWith('titleBar')?dn.replace('client.','apm.'):dn)+path+'/?test=1';
 const plain=JSON.stringify({retCode:'000000',rspBody:input});
 const body=pen==='1'?JSON.stringify({body:crypt(plain,1),keep:true}):pen==='2'?crypt(plain,2):pen?dd.b64encode(dd.cbc(dd.utf8encode(plain),false)):plain;
 const out=await apply(url,body,pen);
 if(pen==='1')assert.equal(JSON.parse(out).keep,true);
 const r=JSON.parse(pen==='1'?crypt(JSON.parse(out).body,1,true):pen==='2'?crypt(out,2,true):pen?dd.utf8decode(dd.cbc(dd.b64decode(out),true)):out).rspBody;
 if(path.includes('Navigation')){
   const list=(r.bnavigationService||r.configProvinceList[0]).navigationList;
   assert.deepEqual([list[0],list[3]],nav);
   assert.deepEqual(list.slice(1,3).map(i=>i.navigationUrl),['aigou','entertainment'].map(s=>'https://dev.coc.10086.cn/__egern_chinamobile_blank__/'+s));
 }else assert.deepEqual(r,expected,path);
}
const wallet='https://fintech.12580life.com/fintech/wallet/v1/';
for(const [url,input,expected] of [
 [wallet+'cornerContentQuery',{list:[{angularContent:'ad'},{id:1}]},{list:[{id:1}]}],
 [wallet+'floor/banner',{list:[1],keep:1},{list:[],keep:1}],
 ['https://ad.mcloud.139.com/advertapi/adv-filter/adv-filter/AdInfoFilter/getAdInfos',{body:[{adPosId:66283},{id:2}]},{body:[{id:2}]}]
])assert.deepEqual(JSON.parse(await apply(url,JSON.stringify(input),'','GET')),expected);
assert.equal(await apply(dn+'init/startInit','invalid','14'),'invalid');
assert.equal(await apply(dn+'init/startInit','{}','3'),'{}');
console.log('11 ddgksf2013 routes (JSON and x-pen 1/2/14), 3 JSON filters and fallback passed');
let stats;
const storage={getJSON:()=>stats,setJSON:(_,s)=>{stats=s}};
const probe=async()=>run({request:{url:'https://client.app.coc.10086.cn/__egern_cmcc_v6__'},storage,respond:r=>r});
assert.match((await probe()).body,/已改写 0/);
const url=dn.replace('.cn/','.cn:443/')+'emotionMarket/getEmotionMarketNew?token=test_secret';
const input=JSON.stringify({retCode:'000000',rspBody:{pageList:[1]}});
const changed=await run({storage,request:{url,method:'GET'},response:{status:200,headers:new Headers(),text:async()=>input}});
assert.deepEqual(JSON.parse(changed.body).rspBody.pageList,[]);
assert.match((await probe()).body,/已改写 1/);
assert(!JSON.stringify(stats).includes('test_secret'));
console.log('Local diagnostics and port normalization passed');
