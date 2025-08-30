import React, { useEffect, useState } from "react";
import ReportForm from "../components/ReportForm";
import MapView from "../components/MapView";
import { getAuth } from "firebase/auth";

export default function CitizenDashboard(){
  const [user] = useState(()=> getAuth().currentUser || {email: 'demo@blue.test', uid:'demo-citizen'});
  return (
    <div style={{padding:16}}>
      <header style={{display:'flex',justifyContent:'space-between', alignItems:'center'}}>
        <h2 style={{color:'#0A6FB0'}}>Citizen Portal</h2>
        <div>{user.email}</div>
      </header>

      <main style={{marginTop:16}}>
        <ReportForm currentUser={user} />
        <h3 style={{marginTop:20}}>Verified reports (map)</h3>
        <MapView role="citizen" showVerifiedOnly={true} />
      </main>
    </div>
  );
}
