import React, {useState} from "react";
import { db, storage } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { toast } from "react-toastify";

export default function ReportForm({currentUser}){
  const [type, setType] = useState("high_wave");
  const [desc, setDesc] = useState("");
  const [mediaFile, setMediaFile] = useState(null);

  async function handleSubmit(e){
    e.preventDefault();
    let lat=0, lng=0;
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, {timeout:10000}));
      lat = pos.coords.latitude; lng = pos.coords.longitude;
    } catch (err) {
      console.warn("Geolocation failed", err);
    }

    let mediaUrls = [];
    if(mediaFile){
      const blob = await (await fetch(mediaFile)).blob();
      const storageRef = ref(storage, `reports/${Date.now()}_${currentUser.uid}.jpg`);
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);
      mediaUrls.push(url);
    }

    const doc = {
      userId: currentUser.uid,
      type,
      description: desc,
      lat,
      lng,
      media: mediaUrls,
      status: "pending",
      severity: 1,
      createdAt: serverTimestamp()
    };
    await addDoc(collection(db, "reports"), doc);
    toast.success("Report submitted (pending verification)");
    setDesc(""); setMediaFile(null);
  }

  return (
    <form onSubmit={handleSubmit} style={{background:'#fff', padding:16, borderRadius:8, boxShadow:'0 6px 18px rgba(0,0,0,0.06)'}}>
      <h3>Report Hazard</h3>
      <label>Type:
        <select value={type} onChange={e=>setType(e.target.value)}>
          <option value="high_wave">High Wave</option>
          <option value="flood">Flood</option>
          <option value="unusual_tide">Unusual Tide</option>
          <option value="tsunami">Tsunami</option>
          <option value="swell_surge">Swell Surge</option>
          <option value="coastal_damage">Coastal Damage</option>
          <option value="other">Other</option>
        </select>
      </label>

      <label style={{display:'block',marginTop:8}}>Description:
        <textarea value={desc} onChange={e=>setDesc(e.target.value)} rows={3} style={{width:'100%'}}/>
      </label>

      <label style={{display:'block',marginTop:8}}>Photo/Video URL (for demo) :
        <input type="text" placeholder="Paste image URL for demo" value={mediaFile || ""} onChange={e=>setMediaFile(e.target.value)} style={{width:'100%'}}/>
      </label>

      <button type="submit" style={{marginTop:10, background:'#0A6FB0', color:'#fff', padding:'8px 12px', border:'none', borderRadius:6}}>Submit</button>
    </form>
  )
}
