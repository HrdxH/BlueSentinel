import React, {useEffect, useState} from "react";
import MapView from "../components/MapView";
import { db } from "../firebase";
import { collection, onSnapshot, query, where } from "firebase/firestore";

export default function AdminDashboard(){
  const [counts, setCounts] = useState({verified:0, pending:0, rejected:0});

  useEffect(()=>{
    const unsub = onSnapshot(collection(db,"reports"), snap=>{
      const docs = snap.docs.map(d=>d.data());
      setCounts({
        verified: docs.filter(x=>x.status==='verified').length,
        pending: docs.filter(x=>x.status==='pending').length,
        rejected: docs.filter(x=>x.status==='rejected').length
      });
    });
    return ()=>unsub();
  },[]);

  return (
    <div style={{padding:16}}>
      <h2 style={{color:'#0A6FB0'}}>Admin Console</h2>
      <div style={{display:'flex', gap:12}}>
        <div style={cardStyle}>Verified: {counts.verified}</div>
        <div style={cardStyle}>Pending: {counts.pending}</div>
        <div style={cardStyle}>Rejected: {counts.rejected}</div>
      </div>

      <div style={{marginTop:16}}>
        <MapView role="admin" showVerifiedOnly={false} />
      </div>

      <div style={{marginTop:16}}>
        <h3>Social Analytics (mock)</h3>
        <p>Top keywords: high tide, flooding, evacuate</p>
        <p>AI Summary: <i>In the last 3 hours, rising reports near Chennai — urgency high.</i></p>
      </div>
    </div>
  );
}

const cardStyle = {padding:12, borderRadius:8, background:'#fff', boxShadow:'0 4px 12px rgba(0,0,0,0.06)'}
