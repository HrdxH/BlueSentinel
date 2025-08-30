import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from "react-leaflet";
import { db } from "../firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import L from 'leaflet';

export default function MapView({role='citizen', showVerifiedOnly=false}){
  const [reports, setReports] = useState([]);
  useEffect(()=>{
    const q = query(collection(db, "reports"));
    const unsub = onSnapshot(q, snap=>{
      setReports(snap.docs.map(d=>({id:d.id, ...d.data()})));
    });
    return ()=>unsub();
  },[]);

  const filtered = reports.filter(r => {
    if(showVerifiedOnly) return r.status === 'verified';
    return true;
  });

  return (
    <MapContainer center={[20.0,78.0]} zoom={5} style={{height:500, width:'100%'}}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {filtered.map(r=>(
        <Marker key={r.id} position={[r.lat || 20, r.lng || 78]}>
          <Popup>
            <div style={{maxWidth:220}}>
              <b>{r.type}</b><br/>
              {r.description && <div>{r.description}</div>}
              {r.media && r.media[0] && <img src={r.media[0]} style={{width:'100%', marginTop:8}}/>}
              <div style={{fontSize:12, marginTop:6}}>Status: {r.status}</div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
