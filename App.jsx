// App.jsx - PocketBase完全実装版（UIデザイン・レイアウト・色・フォント変更なし）
// .env に REACT_APP_PB_URL=https://your-app.onrender.com を設定してください
import { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { useShifts, getWeekStart, getWeekDates, roundTo15, validateTime } from "./hooks/useShifts";
import { useApproval } from "./hooks/useApproval";
import {
  getAllCasts, createCast, sendVerificationEmail,
  getMonthlySettings, saveMonthlySettings, getShiftsByMonth,
  subscribeNotifications, markNotificationRead,
  logout, resetPassword,
} from "./lib/pb";

const D = {
  pageBg:"#f2f2f0",card:"#ffffff",input:"#f5f5f3",tabBg:"#ebebea",
  t1:"#0f0f0f",t2:"#4a4a4a",t3:"#999999",line:"#e0e0de",lineOn:"#b8b8b8",
  sun:"#c42b2b",sat:"#1d5fd4",green:"#1e5c3a",greenBg:"#e8f5ed",greenBr:"#8ecba8",greenMid:"#2d7a50",
  red:"#8f1c1c",redBg:"#fceeee",redBr:"#dfa0a0",r:7,rCard:10,
  shadowCard:"0 1px 4px rgba(0,0,0,.08)",
};
const FONT="'Hiragino Sans','Hiragino Kaku Gothic ProN',sans-serif";
const DOW=["日","月","火","水","木","金","土"];
const cardS={background:D.card,borderRadius:D.rCard,border:`1px solid ${D.line}`,boxShadow:D.shadowCard};
const css=`@keyframes bp{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.35);opacity:.65}}.bp{animation:bp 1.6s ease-in-out infinite}*{box-sizing:border-box}`;

const Toggle=({on,onChange,disabled})=>(
  <div onClick={()=>!disabled&&onChange(!on)} style={{position:"relative",width:38,height:22,borderRadius:11,background:on?"#1e5c3a":"#ccc",flexShrink:0,transition:"background .15s",cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1}}>
    <div style={{position:"absolute",width:16,height:16,borderRadius:"50%",background:"#fff",top:3,left:on?19:3,transition:"left .15s",boxShadow:"0 1px 4px rgba(0,0,0,.20)"}}/>
  </div>
);
const Chip=({status})=>{
  const m={unsubmitted:{label:"未提出",bg:"#f5f5f3",fg:"#999",br:"#e0e0de"},submitted:{label:"提出済",bg:"#fef3e2",fg:"#92400e",br:"#f6cc80"},resubmitted:{label:"再提出済",bg:"#fef3e2",fg:"#92400e",br:"#f6cc80"},approved:{label:"承認済",bg:"#e8f5ed",fg:"#1e5c3a",br:"#8ecba8"},returned:{label:"差戻し",bg:"#fceeee",fg:"#8f1c1c",br:"#dfa0a0"}}[status];
  if(!m)return null;
  return <span style={{fontSize:11,padding:"2px 9px",borderRadius:D.r,background:m.bg,color:m.fg,border:`1px solid ${m.br}`,whiteSpace:"nowrap",letterSpacing:.1}}>{m.label}</span>;
};
const NavBtn=({children,onClick})=>(<button onClick={onClick} style={{width:40,height:40,border:"none",borderRadius:"50%",background:"rgba(0,0,0,.06)",cursor:"pointer",fontSize:16,color:D.t2,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{children}</button>);
const LogoutBtn=({onLogout})=>(<button onClick={onLogout} style={{width:32,height:32,border:`1px solid ${D.line}`,borderRadius:D.r,background:D.card,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",padding:0,flexShrink:0,boxShadow:D.shadowCard}}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={D.t3} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>);
const Avatar=({name,size=32})=>(<div style={{width:size,height:size,borderRadius:"50%",background:D.input,border:`1px solid ${D.line}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*.375,color:D.t3,flexShrink:0,fontFamily:FONT}}>{(name||"?")[0]}</div>);

function LoginScreen(){
  const [email,setEmail]=useState("");const [pw,setPw]=useState("");const [err,setErr]=useState("");const [msg,setMsg]=useState("");const [reset,setReset]=useState(false);
  const {login:doLogin}=useAuth();
  async function onLogin(e){e.preventDefault();setErr("");try{await doLogin(email,pw);}catch{setErr("メールアドレスまたはパスワードが正しくありません");}}
  async function onReset(){if(!email){setErr("メールアドレスを入力してください");return;}try{await resetPassword(email);setMsg("リセットメールを送信しました");setReset(false);}catch{setErr("送信に失敗しました");}}
  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:D.pageBg,fontFamily:FONT}}>
      <div style={{...cardS,width:320,padding:24}}>
        <div style={{fontSize:10,color:D.t3,letterSpacing:1.2,marginBottom:4}}>綺薇</div>
        <div style={{fontSize:17,color:D.t1,fontWeight:"600",marginBottom:20}}>ログイン</div>
        {err&&<div style={{fontSize:11,color:D.red,background:D.redBg,border:`1px solid ${D.redBr}`,borderRadius:D.r,padding:"6px 10px",marginBottom:12}}>{err}</div>}
        {msg&&<div style={{fontSize:11,color:D.green,background:D.greenBg,border:`1px solid ${D.greenBr}`,borderRadius:D.r,padding:"6px 10px",marginBottom:12}}>{msg}</div>}
        <form onSubmit={onLogin}>
          <div style={{marginBottom:10}}><div style={{fontSize:10,color:D.t3,marginBottom:4}}>メールアドレス</div><input value={email} onChange={e=>setEmail(e.target.value)} type="email" required style={{width:"100%",padding:"8px 10px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.input,fontSize:13,color:D.t1,outline:"none",fontFamily:FONT}}/></div>
          <div style={{marginBottom:16}}><div style={{fontSize:10,color:D.t3,marginBottom:4}}>パスワード</div><input value={pw} onChange={e=>setPw(e.target.value)} type="password" required style={{width:"100%",padding:"8px 10px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.input,fontSize:13,color:D.t1,outline:"none",fontFamily:FONT}}/></div>
          <button type="submit" style={{width:"100%",padding:"11px",border:"none",borderRadius:D.r,background:D.t1,color:"#fff",fontSize:13,cursor:"pointer",fontFamily:FONT,fontWeight:"500"}}>ログイン</button>
        </form>
        <button onClick={()=>setReset(r=>!r)} style={{marginTop:10,fontSize:11,color:D.t3,background:"none",border:"none",cursor:"pointer",fontFamily:FONT,textDecoration:"underline"}}>パスワードをお忘れですか？</button>
        {reset&&<button onClick={onReset} style={{marginTop:8,width:"100%",padding:"8px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.card,color:D.t2,fontSize:12,cursor:"pointer",fontFamily:FONT}}>リセットメールを送信</button>}
      </div>
    </div>
  );
}

function ReturnModal({castName,onConfirm,onCancel}){
  const [c,setC]=useState("");
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.4)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:999,fontFamily:FONT}}>
      <div style={{...cardS,width:300,padding:20}}>
        <div style={{fontSize:13,fontWeight:"500",color:D.t1,marginBottom:4}}>{castName}さんのシフトを差し戻す</div>
        <div style={{fontSize:11,color:D.t3,marginBottom:10}}>差戻しコメントを入力してください</div>
        <textarea value={c} onChange={e=>setC(e.target.value)} style={{width:"100%",padding:"8px 10px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.input,fontSize:12,color:D.t1,outline:"none",fontFamily:FONT,resize:"vertical",minHeight:72,marginBottom:12}} placeholder="例: 26日の早上がり時間を確認してください"/>
        <div style={{display:"flex",gap:8}}>
          <button onClick={onCancel} style={{flex:1,padding:"9px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.card,color:D.t2,fontSize:12,cursor:"pointer",fontFamily:FONT}}>キャンセル</button>
          <button onClick={()=>c.trim()&&onConfirm(c)} style={{flex:1,padding:"9px",border:"none",borderRadius:D.r,background:D.red,color:"#fff",fontSize:12,cursor:"pointer",fontFamily:FONT,fontWeight:"500",opacity:c.trim()?1:.5}}>差し戻す</button>
        </div>
      </div>
    </div>
  );
}

function CastScreen({user}){
  const [wo,setWo]=useState(0);
  const ws=getWeekStart(new Date(Date.now()+wo*7*86400000));
  const wd=getWeekDates(ws);
  const {dailyData,status,locked,settings,loading,saving,updateDay,saveDraft,submit,validateDay}=useShifts(user.uid,ws);
  const [notifs,setNotifs]=useState([]);const [fe,setFe]=useState({});
  useEffect(()=>{const u=subscribeNotifications(user.uid,setNotifs);return u;},[user.uid]);
  const rn=notifs.find(n=>n.type==="returned"&&n.weekStart===ws);
  const rc=rn?.message?.match(/コメント: (.+)/)?.[1]??"";
  const cd=settings?.closedDays??[0,1],sp=settings?.specialDays??[];
  const dl=locked&&status!=="returned";
  const sl=status==="returned"?"修正して再提出する":status==="submitted"||status==="resubmitted"?"再提出する":"提出する";
  const sd=wd[0],ed=wd[6];
  const wl=`${sd.getMonth()+1}/${sd.getDate()}〜${ed.getMonth()+1}/${ed.getDate()}`;
  function ht(ds,v){updateDay(ds,{working:v});saveDraft();}
  function hf(ds,f,v){
    if((f==="start"||f==="end")&&v){v=roundTo15(v);const s=settings||{};if(!validateTime(v,s.openTime||"20:30",s.closeTime||"02:00")){setFe(p=>({...p,[`${ds}_${f}`]:`営業時間外`}));return;}setFe(p=>{const n={...p};delete n[`${ds}_${f}`];return n;});}
    updateDay(ds,{[f]:v});saveDraft();
  }
  async function hs(){
    const e={};let he=false;for(const d of dailyData||[]){const v=validateDay(d);if(!v.valid){e[d.date]=v.message;he=true;}}if(he){setFe(e);return;}
    await submit();for(const n of notifs.filter(n=>n.weekStart===ws))await markNotificationRead(n.id);
  }
  if(loading)return<div style={{padding:20,color:D.t3,fontFamily:FONT,fontSize:12}}>読み込み中...</div>;
  return(
    <div style={{background:D.pageBg,fontFamily:FONT,color:D.t1,WebkitFontSmoothing:"antialiased",paddingBottom:88}}>
      <style>{css}</style>
      <div style={{background:D.card,borderBottom:`1px solid ${D.line}`,padding:"10px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div><div style={{fontSize:10,color:D.t3,letterSpacing:1.0,marginBottom:1}}>綺薇</div><div style={{fontSize:14,color:D.t1,letterSpacing:-.3,fontWeight:"500"}}>{user.name||user.email}</div></div>
        <LogoutBtn onLogout={logout}/>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 12px",background:D.card,borderBottom:`1px solid ${D.line}`}}>
        <NavBtn onClick={()=>setWo(w=>w-7)}>‹</NavBtn>
        <div style={{textAlign:"center",lineHeight:1.3}}><div style={{fontSize:10,color:D.t3,marginBottom:2,letterSpacing:.6}}>{sd.getFullYear()}</div><div style={{fontSize:12,color:D.t3,fontWeight:"400"}}>{wl}</div></div>
        <NavBtn onClick={()=>setWo(w=>w+7)}>›</NavBtn>
      </div>
      {status==="returned"&&(
        <div style={{margin:"9px 14px 0",padding:"7px 11px",background:"#fceeee",borderRadius:D.r,border:`1px solid ${D.redBr}`,fontSize:11.5,color:D.red,lineHeight:1.6}}>
          <span style={{fontWeight:"500"}}>差戻しがあります。</span><br/>{rc&&<>コメント: {rc}<br/></>}<span style={{color:D.t2}}>修正して再提出してください。</span>
        </div>
      )}
      <div style={{margin:"9px 14px 0",background:D.card,borderRadius:D.rCard,border:`1px solid #ececea`,boxShadow:"none"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)"}}>
          {wd.map((date,i)=>{const dow=date.getDay(),ds=date.toISOString().split("T")[0],cl=cd.includes(dow)||sp.includes(ds),day=dailyData?.find(d=>d.date===ds),dc=dow===0?D.sun:dow===6?D.sat:D.t3,datc=dow===0?D.sun:dow===6?D.sat:"#222";
            return(<div key={i} style={{textAlign:"center",padding:"6px 3px",borderRight:i<6?`1px solid #ececea`:"none"}}><div style={{fontSize:12,color:datc,marginBottom:1,fontWeight:"500"}}>{date.getDate()}</div><div style={{fontSize:9,color:dc,marginBottom:3}}>{`(${DOW[dow]})`}</div><div style={{fontSize:10,color:cl?"#c0c0c0":day?.working?D.greenMid:"#c0c0c0",fontWeight:day?.working?"600":"400"}}>{cl?<span style={{fontSize:10,color:dc}}>定休日</span>:day?.working?"○":"×"}</div></div>);
          })}
        </div>
      </div>
      <div style={{display:"flex",gap:6,padding:"8px 14px 3px",alignItems:"center"}}>
        <button disabled={dl} onClick={()=>{dailyData?.forEach(d=>{if(!cd.includes(d.dow))updateDay(d.date,{working:true});});saveDraft();}} style={{fontSize:11,padding:"5px 14px",borderRadius:D.r,background:dl?"#ccc":D.t1,color:"#fff",border:"none",cursor:dl?"not-allowed":"pointer",fontFamily:FONT,fontWeight:"500"}}>フル出勤</button>
        <button disabled={dl} onClick={()=>{dailyData?.forEach(d=>updateDay(d.date,{working:false}));saveDraft();}} style={{fontSize:11,padding:"5px 11px",borderRadius:D.r,background:"transparent",color:D.t3,border:`1px solid ${D.line}`,cursor:dl?"not-allowed":"pointer",fontFamily:FONT}}>クリア</button>
        <Chip status={status}/>{dl&&<span style={{fontSize:10,color:D.t3,marginLeft:"auto"}}>締切済</span>}
      </div>
      <div style={{padding:"4px 14px 0"}}>
        {wd.map((date,i)=>{
          const ds=date.toISOString().split("T")[0],dow=date.getDay(),cl=cd.includes(dow)||sp.includes(ds);
          const day=dailyData?.find(d=>d.date===ds)||{date:ds,dow,working:false};
          const dc=dow===0?D.sun:dow===6?D.sat:D.t1,dowc=dow===0?D.sun:dow===6?D.sat:D.t3;
          if(cl)return(<div key={i} style={{display:"flex",alignItems:"center",padding:"9px 12px",marginBottom:6,borderRadius:D.rCard,border:`1px solid ${D.line}`,background:D.card,boxShadow:D.shadowCard}}><div style={{width:52,flexShrink:0,display:"flex",alignItems:"baseline",gap:3}}><span style={{fontSize:14,color:dc}}>{date.getDate()}</span><span style={{fontSize:10,color:dowc}}>({DOW[dow]})</span></div><span style={{fontSize:11,color:"#bbb"}}>定休日</span></div>);
          return(
            <div key={i} style={{marginBottom:6,borderRadius:D.rCard,overflow:"hidden",border:day.working?`1px solid #a0a0a0`:`1px solid ${D.lineOn}`,background:D.card,boxShadow:day.working?"0 2px 10px rgba(0,0,0,.14)":"0 1px 6px rgba(0,0,0,.10)"}}>
              <div style={{display:"flex",alignItems:"center",padding:"10px 12px"}}><div style={{width:52,flexShrink:0,display:"flex",alignItems:"baseline",gap:3}}><span style={{fontSize:14,color:dc,fontWeight:"500"}}>{date.getDate()}</span><span style={{fontSize:10,color:dowc}}>({DOW[dow]})</span></div><div style={{flex:1}}/><Toggle on={!!day.working} onChange={v=>ht(ds,v)} disabled={dl}/></div>
              {fe[ds]&&<div style={{padding:"0 12px 4px",fontSize:10,color:D.red}}>{fe[ds]}</div>}
              {day.working&&(
                <div style={{borderTop:`1px solid ${D.line}`,padding:"9px 12px 11px"}}>
                  <div style={{display:"flex",gap:10,marginBottom:8}}>
                    {[["start","出勤",false],["end","退勤",!day.earlyLeave]].map(([f,label,dis])=>(
                      <div key={f} style={{flex:1}}><div style={{fontSize:10,color:D.t3,marginBottom:4}}>{label}</div>
                        <input type="time" value={day[f]||"20:30"} disabled={dl||dis} onChange={e=>hf(ds,f,e.target.value)} style={{width:"100%",padding:"7px 10px",border:`1px solid ${fe[`${ds}_${f}`]?D.red:D.line}`,borderRadius:D.r,background:(dl||dis)?"#fafafa":D.input,fontSize:12,color:(dl||dis)?"#ccc":D.t1,fontFamily:FONT}}/>
                        {fe[`${ds}_${f}`]&&<div style={{fontSize:9,color:D.red,marginTop:2}}>{fe[`${ds}_${f}`]}</div>}
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:"5px 12px"}}>
                    {[["earlyLeave","早上がり希望"],["pickup","送迎"],["childcare","託児所"],["carCommute","車通勤"]].map(([f,label])=>(
                      <label key={f} style={{display:"flex",alignItems:"center",gap:4,fontSize:11,color:D.t3,cursor:dl?"not-allowed":"pointer"}}>
                        <input type="checkbox" checked={!!day[f]} disabled={dl} onChange={e=>hf(ds,f,e.target.checked)} style={{accentColor:D.green,width:11,height:11}}/>{label}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{position:"sticky",bottom:0,background:"rgba(255,255,255,.97)",backdropFilter:"blur(14px)",borderTop:`1px solid ${D.line}`,padding:"10px 14px 24px"}}>
        <button disabled={dl||saving} onClick={hs} style={{width:"100%",padding:"12px",border:"none",borderRadius:D.r,background:(dl||saving)?"#ccc":D.t1,color:"#fff",fontSize:13,cursor:(dl||saving)?"not-allowed":"pointer",fontFamily:FONT,letterSpacing:.2,fontWeight:"500"}}>{saving?"送信中...":sl}</button>
      </div>
    </div>
  );
}

function StoreScreen({user}){
  const today=new Date();
  const [tab,setTab]=useState("calendar");const [ym,setYm]=useState({year:today.getFullYear(),month:today.getMonth()+1});
  const [ws,setWs]=useState(getWeekStart());const [settings,setSettings]=useState(null);const [allShifts,setAllShifts]=useState([]);const [rt,setRt]=useState(null);
  const {castStatuses,processing,approve,returnShift,summary}=useApproval(ws);
  useEffect(()=>{getMonthlySettings(ym.year,ym.month).then(setSettings);},[ym]);
  useEffect(()=>{getShiftsByMonth(ym.year,ym.month).then(setAllShifts);},[ym]);
  const pm=()=>setYm(p=>p.month===1?{year:p.year-1,month:12}:{...p,month:p.month-1});
  const nm=()=>setYm(p=>p.month===12?{year:p.year+1,month:1}:{...p,month:p.month+1});
  const sw=n=>setWs(w=>{const d=new Date(w);d.setDate(d.getDate()+n*7);return d.toISOString().split("T")[0];});
  const cd=settings?.closedDays??[0,1],spd=settings?.specialDays??[];
  const dim=new Date(ym.year,ym.month,0).getDate(),fd=new Date(ym.year,ym.month-1,1).getDay();
  const aCS=castStatuses.filter(cs=>cs.status==="approved");
  const isCl=d=>{const dw=new Date(ym.year,ym.month-1,d).getDay();const iso=`${ym.year}-${String(ym.month).padStart(2,"0")}-${String(d).padStart(2,"0")}`;return cd.includes(dw)||spd.includes(iso);};
  const isP=d=>ym.year<today.getFullYear()||(ym.year===today.getFullYear()&&ym.month<today.getMonth()+1)||(ym.year===today.getFullYear()&&ym.month===today.getMonth()+1&&d<today.getDate());
  const isT=d=>d===today.getDate()&&ym.month===today.getMonth()+1&&ym.year===today.getFullYear();
  function exportCsv(){const rows=["名前,日付,出勤,退勤,早上がり,送迎,託児所,車通勤"];for(const s of allShifts){const cast=castStatuses.find(cs=>cs.cast.id===s.castId)?.cast;const name=cast?.name??s.castId;for(const d of s.dailyData??[]){if(!d.working)continue;rows.push([name,d.date,d.start,d.end,d.earlyLeave?1:0,d.pickup?1:0,d.childcare?1:0,d.carCommute?1:0].join(","));}}const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv;charset=utf-8;"}));a.download=`shift_${ym.year}_${ym.month}.csv`;a.click();}
  const TB=({id,label,badge=0})=>(<button onClick={()=>setTab(id)} style={{flex:1,padding:"10px 2px",border:"none",background:"none",cursor:"pointer",fontFamily:FONT,fontSize:11,color:tab===id?D.t1:D.t3,fontWeight:tab===id?"600":"400",borderBottom:tab===id?`3px solid ${D.t1}`:"3px solid transparent",display:"flex",alignItems:"center",justifyContent:"center",gap:3}}>{label}{badge>0&&<span className="bp" style={{width:9,height:9,borderRadius:"50%",background:"#d92b2b",flexShrink:0,display:"inline-block",marginLeft:2,marginBottom:7,boxShadow:"0 0 0 2px #fff"}}/>}</button>);
  return(
    <div style={{background:D.pageBg,fontFamily:FONT,color:D.t1,WebkitFontSmoothing:"antialiased",paddingBottom:48}}>
      <style>{css}</style>
      <div style={{background:D.card,borderBottom:`1px solid ${D.line}`,padding:"10px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div><div style={{fontSize:15,color:D.t1,fontWeight:"600",letterSpacing:-.3}}>{ym.year}年{ym.month}月</div><div style={{fontSize:10,color:D.t3,marginTop:1}}>{today.getMonth()+1}月{today.getDate()}日（{DOW[today.getDay()]}）</div></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{fontSize:10,color:D.t3,letterSpacing:.8}}>MANAGEMENT</div><LogoutBtn onLogout={logout}/></div>
      </div>
      <div style={{background:D.card,borderBottom:`1px solid ${D.line}`,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"5px 12px"}}><NavBtn onClick={pm}>‹</NavBtn><span style={{fontSize:13,color:D.t2,fontWeight:"500"}}>{ym.year}年 {ym.month}月</span><NavBtn onClick={nm}>›</NavBtn></div>
      <div style={{background:D.tabBg,borderBottom:`1px solid ${D.line}`,display:"flex",padding:"0 6px"}}><TB id="calendar" label="カレンダー"/><TB id="status" label="提出状況" badge={summary.pending}/><TB id="shift" label="シフト表"/><TB id="casts" label="キャスト"/><TB id="settings" label="設定"/></div>

      {tab==="calendar"&&(
        <div style={{padding:12}}>
          <div style={{display:"flex",gap:9,marginBottom:10}}>
            {[{label:"申告済",val:summary.submitted+summary.approved+summary.returned,col:D.green,bg:D.greenBg,br:D.greenBr},{label:"未申請",val:summary.unsubmitted,col:D.red,bg:D.redBg,br:D.redBr}].map(({label,val,col,bg,br})=>(<div key={label} style={{flex:1,padding:"9px 12px",borderRadius:D.rCard,border:`1px solid ${br}`,background:bg,display:"flex",alignItems:"center",gap:10,boxShadow:D.shadowCard}}><div style={{fontSize:24,color:col,lineHeight:1,fontWeight:"300",letterSpacing:-.5}}>{val}</div><div style={{fontSize:12,color:col,fontWeight:"500"}}>{label}</div></div>))}
          </div>
          <div style={cardS}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",background:D.input,borderBottom:`1px solid ${D.line}`}}>{DOW.map((d,i)=><div key={d} style={{textAlign:"center",fontSize:10,padding:"6px 0",color:i===0?D.sun:i===6?D.sat:D.t3}}>{d}</div>)}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)"}}>
              {Array.from({length:fd}).map((_,i)=><div key={`e${i}`} style={{borderRight:`1px solid ${D.line}`,borderBottom:`1px solid ${D.line}`}}/>)}
              {Array.from({length:dim},(_,i)=>{const d=i+1,dw=new Date(ym.year,ym.month-1,d).getDay(),cl=isCl(d),past=isP(d),tod=isT(d),datCol=dw===0?D.sun:dw===6?D.sat:D.t1;return(
                <div key={d} style={{borderRight:`1px solid ${D.line}`,borderBottom:`1px solid ${D.line}`,padding:"4px 2px",textAlign:"center",minHeight:46,background:cl?"#eeeeed":past?"#f6f6f5":D.card}}>
                  <div style={{width:20,height:20,borderRadius:"50%",background:tod?D.t1:"transparent",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 2px"}}><span style={{fontSize:11,color:tod?"#fff":datCol,opacity:cl?.45:past?.5:1,fontWeight:tod?"600":"400"}}>{d}</span></div>
                  {cl?<div style={{fontSize:9,color:D.t3,opacity:.55}}>定休日</div>:past?<div style={{fontSize:10,color:D.t3,opacity:.4}}>{aCS.length}人</div>:<div style={{fontSize:10,color:D.green,background:D.greenBg,borderRadius:4,padding:"2px 1px",border:`1px solid ${D.greenBr}`,fontWeight:"600"}}>{aCS.length}人</div>}
                </div>
              );})}
            </div>
          </div>
        </div>
      )}

      {tab==="status"&&(
        <div style={{padding:12}}>
          {rt&&<ReturnModal castName={rt.castName} onConfirm={async c=>{await returnShift(user.uid,rt.castId,c);setRt(null);}} onCancel={()=>setRt(null)}/>}
          <div style={{display:"flex",gap:9,marginBottom:10}}>
            {[{label:"申告済",val:summary.submitted+summary.approved+summary.returned,col:D.green,bg:D.greenBg,br:D.greenBr},{label:"未申請",val:summary.unsubmitted,col:D.red,bg:D.redBg,br:D.redBr}].map(({label,val,col,bg,br})=>(<div key={label} style={{flex:1,padding:"9px 12px",borderRadius:D.rCard,border:`1px solid ${br}`,background:bg,display:"flex",alignItems:"center",gap:10,boxShadow:D.shadowCard}}><div style={{fontSize:24,color:col,lineHeight:1,fontWeight:"300",letterSpacing:-.5}}>{val}</div><div style={{fontSize:12,color:col,fontWeight:"500"}}>{label}</div></div>))}
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,...cardS,padding:"6px 10px"}}><NavBtn onClick={()=>sw(-1)}>‹</NavBtn><span style={{fontSize:12,color:D.t2}}>{ws}週</span><NavBtn onClick={()=>sw(1)}>›</NavBtn></div>
          {castStatuses.filter(cs=>cs.status&&cs.status!=="unsubmitted").map(({cast,status})=>(
            <div key={cast.id} style={{...cardS,marginBottom:6}}>
              <div style={{display:"flex",alignItems:"center",padding:"10px 12px",gap:8}}>
                <Avatar name={cast.name}/><span style={{fontSize:13,color:D.t1,flex:1}}>{cast.name}</span><Chip status={status}/>
                {(status==="submitted"||status==="resubmitted")&&(<div style={{display:"flex",gap:4,marginLeft:12}}><button disabled={processing===cast.id} onClick={()=>approve(user.uid,cast.id)} style={{fontSize:11,color:"#fff",background:D.green,border:"none",borderRadius:D.r,padding:"6px 10px",cursor:"pointer",fontFamily:FONT}}>承認</button><button disabled={processing===cast.id} onClick={()=>setRt({castId:cast.id,castName:cast.name})} style={{fontSize:11,color:D.red,background:D.redBg,border:`1px solid ${D.redBr}`,borderRadius:D.r,padding:"6px 10px",cursor:"pointer",fontFamily:FONT}}>差戻し</button></div>)}
                {status==="approved"&&<span style={{fontSize:11,color:D.green,marginLeft:12}}>✓</span>}
              </div>
            </div>
          ))}
          <div style={{marginTop:12}}><div style={{fontSize:10,color:D.t3,letterSpacing:.6,marginBottom:7}}>未申請</div>
            {castStatuses.filter(cs=>cs.status==="unsubmitted").map(({cast})=>(<div key={cast.id} style={{background:D.redBg,borderRadius:D.rCard,border:`1px solid ${D.redBr}`,marginBottom:6,padding:"10px 12px",display:"flex",alignItems:"center",gap:8,boxShadow:D.shadowCard}}><Avatar name={cast.name}/><span style={{fontSize:13,color:D.red,flex:1}}>{cast.name}</span><span style={{fontSize:11,color:D.red,fontWeight:"500"}}>未申請</span></div>))}
          </div>
        </div>
      )}

      {tab==="shift"&&(
        <div style={{padding:12}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}><span style={{fontSize:12,color:D.t2}}>承認済キャストのシフト一覧</span><div style={{display:"flex",gap:4}}><button onClick={exportCsv} style={{fontSize:11,color:D.t2,background:D.input,border:`1px solid ${D.line}`,borderRadius:D.r,padding:"4px 11px",cursor:"pointer",fontFamily:FONT}}>CSV</button><button onClick={()=>window.print()} style={{fontSize:11,color:D.t2,background:D.input,border:`1px solid ${D.line}`,borderRadius:D.r,padding:"4px 11px",cursor:"pointer",fontFamily:FONT}}>印刷</button></div></div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8,...cardS,padding:"5px 10px"}}><NavBtn onClick={()=>sw(-1)}>‹</NavBtn><span style={{fontSize:12,color:D.t2}}>{ws}週</span><NavBtn onClick={()=>sw(1)}>›</NavBtn></div>
          <div style={{...cardS,overflow:"hidden",marginBottom:12}}>
            <div style={{display:"grid",gridTemplateColumns:"68px repeat(7,1fr)",background:D.input,borderBottom:`1px solid ${D.line}`}}><div style={{padding:"7px 8px",fontSize:11,color:D.t3}}>名前</div>{getWeekDates(ws).map(date=>{const dw=date.getDay();return(<div key={date.toISOString()} style={{padding:"7px 2px",textAlign:"center",fontSize:10,color:dw===0?D.sun:dw===6?D.sat:D.t3,borderLeft:`1px solid ${D.line}`}}>{date.getDate()}<br/>{DOW[dw]}</div>);})}</div>
            {aCS.map(({cast})=>{const sd=allShifts.find(s=>s.castId===cast.id&&s.weekStart===ws);return(
              <div key={cast.id} style={{display:"grid",gridTemplateColumns:"68px repeat(7,1fr)",borderBottom:`1px solid ${D.line}`}}>
                <div style={{padding:"7px 8px",fontSize:12,color:D.t1,display:"flex",alignItems:"center"}}>{cast.name}</div>
                {getWeekDates(ws).map(date=>{const dw=date.getDay(),ds=date.toISOString().split("T")[0],cl=cd.includes(dw)||spd.includes(ds),day=sd?.dailyData?.find(d=>d.date===ds);return(<div key={ds} style={{borderLeft:`1px solid ${D.line}`,minHeight:34,display:"flex",alignItems:"center",justifyContent:"center",background:cl?"#eeeeed":D.card}}><span style={{fontSize:13,color:cl?"#bbb":day?.working?D.greenMid:"#ddd",fontWeight:"700"}}>{cl?"休":day?.working?"○":"×"}</span></div>);})}
              </div>
            );})}
          </div>
          <div style={{fontSize:10,color:D.t3,marginBottom:6,letterSpacing:.5}}>月間出勤数（承認済）</div>
          {aCS.map(({cast})=>{const count=allShifts.filter(s=>s.castId===cast.id).reduce((a,s)=>a+(s.dailyData||[]).filter(d=>d.working).length,0);return(<div key={cast.id} style={{...cardS,marginBottom:6,padding:"9px 12px",display:"flex",alignItems:"center",gap:8}}><Avatar name={cast.name}/><span style={{fontSize:13,color:D.t1,flex:1}}>{cast.name}</span><span style={{fontSize:14,color:D.green,fontWeight:"600"}}>{count}日</span><Chip status="approved"/></div>);})}
        </div>
      )}
      {tab==="casts"&&<CastsTab/>}
      {tab==="settings"&&<SettingsTab settings={settings} ym={ym} onSave={async d=>{await saveMonthlySettings(ym.year,ym.month,d);setSettings(s=>({...s,...d}));}}/>}
    </div>
  );
}

function CastsTab(){
  const [casts,setCasts]=useState([]);const [filter,setFilter]=useState("all");const [name,setName]=useState("");const [email,setEmail]=useState("");const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");
  useEffect(()=>{getAllCasts().then(setCasts);},[]);
  async function onAdd(e){e.preventDefault();if(!name||!email)return;setSaving(true);try{const c=await createCast(name,email);setCasts(p=>[...p,c]);setMsg("追加しました");setName("");setEmail("");}catch(err){setMsg("エラー: "+err.message);}finally{setSaving(false);}}
  const filtered=casts.filter(c=>filter==="all"?true:c.status===filter);
  return(
    <div style={{padding:12}}>
      <div style={{...cardS,padding:12,marginBottom:10}}>
        <div style={{fontSize:11,color:D.t3,marginBottom:8}}>新規キャスト追加</div>
        <form onSubmit={onAdd}>
          {[["名前",name,setName,"例：なな","text"],["メールアドレス",email,setEmail,"例：nana@example.com","email"]].map(([label,val,set,ph,type])=>(<div key={label} style={{marginBottom:9}}><div style={{fontSize:10,color:D.t3,marginBottom:4}}>{label}</div><input value={val} onChange={e=>set(e.target.value)} type={type} placeholder={ph} style={{width:"100%",padding:"8px 11px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.input,fontSize:13,color:D.t1,outline:"none",fontFamily:FONT}}/></div>))}
          {msg&&<div style={{fontSize:11,color:msg.startsWith("エラー")?D.red:D.green,marginBottom:8}}>{msg}</div>}
          <button type="submit" disabled={saving} style={{width:"100%",padding:"11px",border:"none",borderRadius:D.r,background:saving?"#ccc":D.t1,color:"#fff",fontSize:13,cursor:saving?"not-allowed":"pointer",fontFamily:FONT,fontWeight:"500"}}>保存</button>
        </form>
      </div>
      <div style={{display:"flex",gap:4,marginBottom:9}}>{[["all","全員"],["registered","登録完了"],["unregistered","未登録"],["retired","退職"]].map(([id,label])=>(<button key={id} onClick={()=>setFilter(id)} style={{padding:"5px 9px",borderRadius:20,border:`1px solid ${filter===id?D.t1:D.line}`,background:filter===id?D.t1:D.card,color:filter===id?"#fff":D.t3,fontSize:11,cursor:"pointer",fontFamily:FONT}}>{label}</button>))}</div>
      {filtered.map(cast=>{
        const rc={registered:{label:"登録完了",col:D.green,bg:D.greenBg,br:D.greenBr},unregistered:{label:"未登録",col:D.t3,bg:D.input,br:D.line},retired:{label:"退職",col:D.red,bg:D.redBg,br:D.redBr}}[cast.status||"unregistered"];
        return(<div key={cast.id} style={{...cardS,marginBottom:6,opacity:cast.status==="retired"?.5:1}}>
          <div style={{display:"flex",alignItems:"center",padding:"10px 12px",gap:8}}><Avatar name={cast.name}/><div style={{flex:1,minWidth:0}}><div style={{fontSize:13,color:D.t1}}>{cast.name}</div><div style={{fontSize:11,color:D.t3,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{cast.email}</div></div><span style={{fontSize:10,padding:"2px 8px",borderRadius:D.r,background:rc.bg,color:rc.col,border:`1px solid ${rc.br}`,flexShrink:0}}>{rc.label}</span>{cast.status!=="retired"&&<button style={{fontSize:14,color:D.t3,background:"none",border:"none",cursor:"pointer",padding:"0 4px",flexShrink:0,marginLeft:6,lineHeight:1}}>…</button>}</div>
          {cast.status==="unregistered"&&(<div style={{borderTop:`1px solid ${D.line}`,padding:"8px 12px"}}><button onClick={()=>sendVerificationEmail(cast.id).then(()=>alert("送信しました"))} style={{fontSize:11,color:D.green,background:D.greenBg,border:`1px solid ${D.greenBr}`,borderRadius:D.r,padding:"5px 12px",cursor:"pointer",fontFamily:FONT}}>認証メール再送</button></div>)}
        </div>);
      })}
    </div>
  );
}

function SettingsTab({settings,ym,onSave}){
  const [ot,setOt]=useState("20:30");const [ct,setCt]=useState("02:00");const [cl,setCl]=useState([0,1]);const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");
  useEffect(()=>{if(settings){setOt(settings.openTime??"20:30");setCt(settings.closeTime??"02:00");setCl(settings.closedDays??[0,1]);}},[settings]);
  const dim=new Date(ym.year,ym.month,0).getDate(),fd=new Date(ym.year,ym.month-1,1).getDay();
  async function onSaveClick(){setSaving(true);await onSave({openTime:ot,closeTime:ct,closedDays:cl,specialDays:settings?.specialDays??[]});setMsg("保存しました");setSaving(false);setTimeout(()=>setMsg(""),2000);}
  function toggleSp(iso){const sp=settings?.specialDays??[];onSave({openTime:ot,closeTime:ct,closedDays:cl,specialDays:sp.includes(iso)?sp.filter(x=>x!==iso):[...sp,iso]});}
  return(
    <div style={{padding:12}}>
      <div style={cardS}>
        <div style={{padding:"12px 14px",borderBottom:`1px solid ${D.line}`}}><div style={{fontSize:13,color:D.t1,fontWeight:"500"}}>月別設定</div><div style={{fontSize:11,color:D.t3,marginTop:2}}>{ym.year}年{ym.month}月</div></div>
        <div style={{padding:"12px 14px",borderBottom:`1px solid ${D.line}`}}>
          <div style={{fontSize:11,color:D.t3,marginBottom:8}}>営業時間</div>
          <div style={{display:"flex",gap:10}}>
            {[["開始",ot,setOt],["終了",ct,setCt]].map(([label,val,set])=>(<div key={label} style={{flex:1}}><div style={{fontSize:10,color:D.t3,marginBottom:4}}>{label}</div><div style={{padding:"8px 10px",border:`1px solid ${D.line}`,borderRadius:D.r,background:D.input,display:"flex",alignItems:"center"}}><input type="time" value={val} onChange={e=>set(e.target.value)} style={{border:"none",background:"transparent",fontSize:13,color:D.t1,fontFamily:FONT,outline:"none",width:"100%"}}/></div></div>))}
          </div>
        </div>
        <div style={{padding:"12px 14px"}}>
          <div style={{fontSize:11,color:D.t3,marginBottom:8}}>定休日（曜日）</div>
          <div style={{display:"flex",gap:4,marginBottom:12}}>{DOW.map((d,i)=>{const a=cl.includes(i);return(<button key={i} onClick={()=>setCl(p=>p.includes(i)?p.filter(x=>x!==i):[...p,i])} style={{flex:1,height:33,border:`1px solid ${a?"#2d7a50":D.line}`,borderRadius:D.r,fontFamily:FONT,fontSize:12,background:a?"#2d7a50":D.card,color:a?"#fff":i===0?D.sun:i===6?D.sat:D.t3,cursor:"pointer"}}>{d}</button>);})}</div>
          <div style={{fontSize:11,color:D.t3,marginBottom:7}}>特別休業日</div>
          <div style={{border:`2px solid #d0d4dc`,borderRadius:D.r,overflow:"hidden",background:"#f0f1f5"}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",background:"#e4e6ed",borderBottom:`1px solid #cdd0d9`}}>{DOW.map((d,i)=><div key={d} style={{textAlign:"center",fontSize:9,padding:"5px 0",color:i===0?D.sun:i===6?D.sat:D.t3}}>{d}</div>)}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)"}}>
              {Array.from({length:fd}).map((_,i)=><div key={`e${i}`} style={{borderRight:`1px solid #d8dae0`,borderBottom:`1px solid #d8dae0`,minHeight:28}}/>)}
              {Array.from({length:dim},(_,i)=>{const d=i+1,dw=new Date(ym.year,ym.month-1,d).getDay(),iso=`${ym.year}-${String(ym.month).padStart(2,"0")}-${String(d).padStart(2,"0")}`,isCl2=cl.includes(dw),isSp=(settings?.specialDays??[]).includes(iso),datCol=dw===0?D.sun:dw===6?D.sat:D.t1;return(<div key={d} onClick={()=>!isCl2&&toggleSp(iso)} style={{borderRight:`1px solid #d8dae0`,borderBottom:`1px solid #d8dae0`,minHeight:28,display:"flex",alignItems:"center",justifyContent:"center",background:isCl2?"#dddfe8":isSp?"#fde8e8":"#f0f1f5",cursor:isCl2?"default":"pointer"}}><span style={{fontSize:10,color:isSp?D.red:datCol,opacity:isCl2?.3:1,fontWeight:isSp?"600":"400"}}>{d}</span></div>);})}
            </div>
          </div>
        </div>
        {msg&&<div style={{padding:"0 14px",fontSize:11,color:D.green}}>{msg}</div>}
        <div style={{padding:`${msg?6:0}px 14px 14px`}}><button onClick={onSaveClick} disabled={saving} style={{width:"100%",padding:"11px",border:"none",borderRadius:D.r,background:saving?"#ccc":D.t1,color:"#fff",fontSize:13,cursor:saving?"not-allowed":"pointer",fontFamily:FONT,fontWeight:"500"}}>{saving?"保存中...":"設定を変更する"}</button></div>
      </div>
    </div>
  );
}

function AppInner(){
  const {user,loading}=useAuth();
  if(loading)return(<div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:D.pageBg,fontFamily:FONT}}><div style={{fontSize:12,color:D.t3}}>読み込み中...</div></div>);
  if(!user)return<LoginScreen/>;
  if(user.role==="cast")return(<div style={{fontFamily:FONT,background:"#ddddd9",minHeight:"100vh"}}><div style={{maxWidth:390,margin:"0 auto",background:D.pageBg,minHeight:"100vh"}}><CastScreen user={user}/></div></div>);
  if(user.role==="admin")return(<div style={{fontFamily:FONT,background:"#ddddd9",minHeight:"100vh"}}><div style={{maxWidth:390,margin:"14px auto",background:D.pageBg,borderRadius:16,overflow:"hidden",boxShadow:"0 6px 36px rgba(0,0,0,.20)",minHeight:"calc(100vh - 28px)"}}><StoreScreen user={user}/></div></div>);
  logout();return<LoginScreen/>;
}

export default function App(){return<AuthProvider><AppInner/></AuthProvider>;}
