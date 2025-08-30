import React, {useEffect, useState} from "react";
import MapView from "../components/MapView";
import { db } from "../firebase";
import { collection, onSnapshot } from "firebase/firestore";

export default function AnalystDashboard(){
  const [reports, setReports] = useState([]);
  useEffect(()=>{
    const unsub = onSnapshot(collection(db, "reports"), snap=>{
      setReports(snap.docs.map(d=>({id:d.id, ...d.data()})));
    });
    return ()=>unsub();
  },[]);

  return (
    <div style={{padding:16}}>
      <header style={{display:'flex', justifyContent:'space-between'}}>
        <h2 style={{color:'#0A6FB0'}}>Analyst Portal</h2>
        <div>Demo Analyst</div>
      </header>

      <div style={{display:'flex', gap:12, marginTop:12}}>
        <div style={{flex:1}}>
          <MapView role="analyst" showVerifiedOnly={false} />
        </div>
        <div style={{width:360}}>
          <h3>Reports ({reports.length})</h3>
          <div style={{maxHeight:520, overflow:'auto'}}>
            {reports.map(r=>(
              <div key={r.id} style={{padding:8, borderBottom:'1px solid #eee'}}>
                <b>{r.type}</b> — {r.status}<br/>
                <small>{r.description}</small>
                <div style={{marginTop:6}}>
                  <button onClick={()=>verify(r.id)}>Verify</button>
                  <button onClick={()=>reject(r.id)} style={{marginLeft:8}}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  function verify(id){
    db.collection = undefined; // placeholder to avoid lint error in editor
    // Implementation: call PATCH via cloud function or update doc directly
    // For simplicity in this starter we'll update directly:
    import("firebase/firestore").then(({doc, updateDoc})=>{
      const d = doc(db, "reports", id);
      updateDoc(d, {status:'verified', verifiedBy:'analyst-demo', verifiedAt:new Date()});
    });
  }
  function reject(id){
    import("firebase/firestore").then(({doc, updateDoc})=>{
      const d = doc(db, "reports", id);
      updateDoc(d, {status:'rejected', verifiedBy:'analyst-demo', verifiedAt:new Date()});
    });
  }
}
