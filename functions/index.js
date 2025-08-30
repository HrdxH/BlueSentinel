const functions = require("firebase-functions");
const admin = require("firebase-admin");
const Sentiment = require("sentiment");
const ngeohash = require("ngeohash");

admin.initializeApp();
const db = admin.firestore();
const sentiment = new Sentiment();

/**
 * onReportCreate - triggered when a new report is added.
 * Computes sentiment score (simple), extracts top words (simple),
 * computes geohash, updates the report doc.
 */
exports.onReportCreate = functions.firestore
  .document('reports/{reportId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    const text = (data.description || "") + " " + (data.type || "");
    const sent = sentiment.analyze(text);
    const score = sent.score;
    const keywords = Array.from(new Set(sent.words)).slice(0,6);
    const lat = data.lat || 0;
    const lng = data.lng || 0;
    const geohash = ngeohash.encode(lat, lng, 7);

    await db.collection('reports').doc(context.params.reportId).update({
      sentimentScore: score,
      keywords: keywords,
      geohash: geohash
    });

    return null;
  });

/**
 * aggregateHotspots - scheduled every 5 minutes.
 * Groups recent reports by geohash and writes hotspots collection.
 */
exports.aggregateHotspots = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
  const since = admin.firestore.Timestamp.fromMillis(Date.now() - 3 * 60 * 60 * 1000); // 3 hours
  const snaps = await db.collection('reports').where('createdAt','>',since).get();
  const groups = {};
  snaps.forEach(doc => {
    const d = doc.data();
    const gh = d.geohash || ngeohash.encode(d.lat||0, d.lng||0, 7);
    if(!groups[gh]) groups[gh] = {reportCount:0, verifiedCount:0, latSum:0, lngSum:0};
    groups[gh].reportCount++;
    if(d.status === 'verified') groups[gh].verifiedCount++;
    groups[gh].latSum += (d.lat || 0);
    groups[gh].lngSum += (d.lng || 0);
  });

  const batch = db.batch();
  Object.keys(groups).forEach(gh => {
    const g = groups[gh];
    const centroidLat = g.latSum / g.reportCount;
    const centroidLng = g.lngSum / g.reportCount;
    const severityScore = Math.round((g.reportCount * (0.6 + 0.4 * (g.verifiedCount / Math.max(1,g.reportCount)))) * 10);
    const ref = db.collection('hotspots').doc(gh);
    batch.set(ref, {
      geohash: gh,
      reportCount: g.reportCount,
      verifiedCount: g.verifiedCount,
      socialUrgencyIndex: 0, // to be filled by social ingest
      severityScore,
      centroidLat,
      centroidLng,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, {merge:true});
  });
  await batch.commit();
  return null;
});

/**
 * socialIngest - for MVP we read a local mock JSON (or external API) and write social_posts documents.
 * For hackathon you can call this manually or schedule via pubsub as needed.
 */
exports.socialIngest = functions.https.onRequest(async (req, res) => {
  // Example mock data: in production, fetch from Twitter API
  const mock = [
    { platform: 'twitter', text: 'High tide at Marina Beach, water entering', lat:13.0456, lng:80.2812, createdAt: admin.firestore.Timestamp.now() },
    { platform: 'twitter', text: 'Huge waves near Visakhapatnam shore', lat:17.6868, lng:83.2185, createdAt: admin.firestore.Timestamp.now() }
  ];

  const batch = db.batch();
  mock.forEach((p, i) => {
    const docRef = db.collection('social_posts').doc();
    const s = sentiment.analyze(p.text);
    batch.set(docRef, {
      platform: p.platform,
      text: p.text,
      lat: p.lat,
      lng: p.lng,
      is_disaster_prob: Math.min(1, Math.abs(s.score) / 3), // simple heuristic
      sentiment: s.score > 0 ? 'positive' : (s.score === 0 ? 'neutral' : 'negative'),
      sentimentScore: s.score,
      urgencyScore: Math.min(1, Math.abs(s.score)/4),
      keywords: Array.from(new Set(s.words)).slice(0,6),
      createdAt: p.createdAt
    });
  });

  await batch.commit();
  res.json({ok:true, inserted: mock.length});
});

/**
 * nlpSummarize - aggregates hotspots & social_posts for a region/time and returns a short summary.
 * For MVP it's rule-based.
 */
exports.nlpSummarize = functions.https.onRequest(async (req, res) => {
  // expected query params: ?geohash=...&hours=3
  const hours = parseInt(req.query.hours || '3', 10);
  const since = admin.firestore.Timestamp.fromMillis(Date.now() - hours * 60 * 60 * 1000);
  const hotspotsSnap = await db.collection('hotspots').get();
  const hotspots = hotspotsSnap.docs.map(d=>d.data()).sort((a,b)=>b.severityScore - a.severityScore).slice(0,5);
  const socialSnap = await db.collection('social_posts').where('createdAt','>', since).get();
  const socialCount = socialSnap.size;
  // craft summary
  let summary = `In the last ${hours} hours, there are ${hotspots.length} hotspots detected. `;
  if(socialCount > 0) summary += `Social posts mentioning hazards: ${socialCount}. `;
  if(hotspots.length>0){
    summary += `Top hotspot severity ${hotspots[0].severityScore} at approx (${hotspots[0].centroidLat.toFixed(2)}, ${hotspots[0].centroidLng.toFixed(2)}). `;
  }
  summary += "Recommend monitoring and verifying reports in top hotspot areas.";
  res.json({summary, hotspotsCount:hotspots.length, socialCount});
});

/**
 * grantAnalyst - admin-only: grant custom claim 'analyst' to user by email.
 * In production this should be protected.
 */
exports.grantAnalyst = functions.https.onRequest(async (req, res) => {
  const email = req.body && req.body.email;
  if(!email) return res.status(400).json({error:"email required"});
  const user = await admin.auth().getUserByEmail(email).catch(()=>null);
  if(!user) return res.status(404).json({error:"user not found"});
  await admin.auth().setCustomUserClaims(user.uid, {role: 'analyst'});
  res.json({ok:true, uid:user.uid});
});
