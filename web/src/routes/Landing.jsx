import React from "react";
import { useNavigate } from "react-router-dom";

export default function Landing(){
  const nav = useNavigate();
  return (
    <div style={{padding:20,fontFamily:'Arial, sans-serif'}}>
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1 style={{color:'#0A6FB0'}}>BlueSentinel</h1>
        <div>Demo mode <button onClick={()=>{ localStorage.setItem('demo','1'); alert('Demo mode on')}}>Enable</button></div>
      </header>

      <section style={{display:'flex', gap:20, marginTop:40, justifyContent:'center'}}>
        <div style={tileStyle} onClick={()=>nav('/citizen')}>Citizen Login</div>
        <div style={tileStyle} onClick={()=>nav('/analyst')}>Analyst Login</div>
        <div style={tileStyle} onClick={()=>nav('/admin')}>Admin Login</div>
      </section>

      <p style={{maxWidth:800, margin:'40px auto'}}>BlueSentinel: report coastal hazards, verify incidents and monitor social signals. Use demo credentials if needed.</p>
    </div>
  );
}

const tileStyle = {
  width:220, height:140, borderRadius:8, boxShadow:'0 6px 18px rgba(0,0,0,0.08)', display:'flex',
  alignItems:'center', justifyContent:'center', fontSize:18, cursor:'pointer', background:'#fff'
};
