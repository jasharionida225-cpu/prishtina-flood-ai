import { db, usersTable, sensorsTable, floodsTable, alertsTable, predictionsTable, riskZonesTable, drainReportsTable, weatherTable } from "@workspace/db";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("🌱 Seeding database...");

  await db.execute(sql`TRUNCATE TABLE drain_reports, alerts, floods, sensors, predictions, risk_zones, weather, users RESTART IDENTITY CASCADE`);

  const citizenHash = await bcrypt.hash("citizen123", 10);
  const authorityHash = await bcrypt.hash("authority123", 10);

  await db.insert(usersTable).values([
    {
      email: "citizen@flood.prishtina.ks",
      username: "citizen_demo",
      passwordHash: citizenHash,
      displayName: "Ardian Krasniqi",
      role: "citizen",
    },
    {
      email: "authority@flood.prishtina.ks",
      username: "authority_demo",
      passwordHash: authorityHash,
      displayName: "Zyrtar Komune",
      role: "authority",
    },
  ]);
  console.log("✅ Users seeded");

  // Sensor positions are placed at realistic street-level coordinates within their
  // neighbourhood, deliberately offset from zone centroids so they don't appear
  // artificially centred on their own risk circle.
  // Minimum ~350 m between any two sensors to avoid pixel overlap at zoom 13.
  await db.insert(sensorsTable).values([
    // Qendra — UCK runs north-south through the commercial centre (~21.163)
    { name: "Sensor Qendra-1",     street: "Rr. UCK",              district: "Qendra",           lat: 42.6636, lng: 21.1643, type: "water_level", status: "warning",  waterLevelCm: 82,  blockagePercent: 60 },
    { name: "Sensor Qendra-2",     street: "Rr. Garibaldi",        district: "Qendra",           lat: 42.6601, lng: 21.1620, type: "drain",       status: "normal",   waterLevelCm: 30,  blockagePercent: 20 },
    // Dardania — residential area north of centre; Zahir Pajaziti sq ~21.156, Robert Doll ~21.149
    { name: "Sensor Dardania-1",   street: "Sheshi Zahir Pajaziti",district: "Dardania",         lat: 42.6662, lng: 21.1558, type: "rainfall",    status: "normal",   waterLevelCm: 15,  blockagePercent: 10 },
    { name: "Sensor Dardania-2",   street: "Rr. Robert Doll",      district: "Dardania",         lat: 42.6648, lng: 21.1498, type: "water_level", status: "critical", waterLevelCm: 145, blockagePercent: 85 },
    // Arbëria/Dragodan — south-west of centre, Fehmi Agani ~21.149
    { name: "Sensor Arberia-1",    street: "Rr. Fehmi Agani",      district: "Arbëria/Dragodan", lat: 42.6558, lng: 21.1492, type: "drain",       status: "warning",  waterLevelCm: 95,  blockagePercent: 70 },
    // Bregu i Diellit — east of centre along Hivzi Sylejmani
    { name: "Sensor Bregu-1",      street: "Rr. Hivzi Sylejmani",  district: "Bregu i Diellit",  lat: 42.6572, lng: 21.1762, type: "water_level", status: "normal",   waterLevelCm: 40,  blockagePercent: 25 },
    // Kalabria — south of centre, Agim Ramadani ~21.157
    { name: "Sensor Kalabria-1",   street: "Rr. Agim Ramadani",    district: "Kalabria",         lat: 42.6502, lng: 21.1572, type: "drain",       status: "critical", waterLevelCm: 160, blockagePercent: 90 },
    // Matiqan — north-east of Dardania, Adem Jashari ~21.161
    { name: "Sensor Matiqan-1",    street: "Rr. Adem Jashari",     district: "Matiqan",          lat: 42.6712, lng: 21.1610, type: "rainfall",    status: "normal",   waterLevelCm: 20,  blockagePercent:  5 },
    // Tophane — south of centre, Ismail Qemali ~21.165
    { name: "Sensor Tophane-1",    street: "Rr. Ismail Qemali",    district: "Tophane",          lat: 42.6523, lng: 21.1652, type: "water_level", status: "warning",  waterLevelCm: 88,  blockagePercent: 55 },
    // Lakrishte — west of centre, Nëna Terezë ~21.145
    { name: "Sensor Lakrishte-1",  street: "Rr. Nëna Terezë",      district: "Lakrishte",        lat: 42.6618, lng: 21.1448, type: "drain",       status: "offline",  waterLevelCm:  0,  blockagePercent:  0 },
    // Fushë Kosovë — separate municipality, south-west (correct)
    { name: "Sensor Fushe-1",      street: "Rr. Skënderbeu",       district: "Fushë Kosovë",     lat: 42.6470, lng: 21.0990, type: "water_level", status: "normal",   waterLevelCm: 45,  blockagePercent: 30 },
    // River sensor — Pristevka river channel east of centre
    { name: "Sensor Prishtina-Lumi", street: "Lumi Prishtevës",    district: "Qendra",           lat: 42.6592, lng: 21.1712, type: "water_level", status: "warning",  waterLevelCm: 110, blockagePercent:  0 },
  ]);
  console.log("✅ Sensors seeded");

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);

  // Flood event positions are offset ≥250 m from their nearest sensor so the 💧
  // marker and the 📡 sensor dot never overlap on the map tile at zoom 13.
  // (At zoom 13, 250 m ≈ 18 px, safely beyond combined marker widths of ~22 px.)
  await db.insert(floodsTable).values([
    {
      location: "Kalabria - Rr. Agim Ramadani",
      street: "Rr. Agim Ramadani",
      district: "Kalabria",
      // ~270m south-east of Sensor Kalabria-1 (42.6502, 21.1572)
      lat: 42.6477,
      lng: 21.1598,
      severity: "high",
      status: "active",
      waterLevelCm: 62,
      description: "Kanali kryesor i ujërave nuk po funksionon. Rruga e pakalueshme.",
      reportedAt: oneHourAgo,
    },
    {
      location: "Dardania - Rr. Robert Doll",
      street: "Rr. Robert Doll",
      district: "Dardania",
      // ~330m west-south-west of Sensor Dardania-2 (42.6648, 21.1498),
      // also ≥330m from Sensor Lakrishte-1 (42.6618, 21.1448)
      lat: 42.6645,
      lng: 21.1465,
      severity: "critical",
      status: "active",
      waterLevelCm: 95,
      description: "Përmbytje e madhe afër shkollës. Rrezik për banorët.",
      reportedAt: twoHoursAgo,
    },
    {
      location: "Qendra - Rr. UCK",
      street: "Rr. UCK",
      district: "Qendra",
      // ~670m south-west of Sensor Qendra-1 (42.6636, 21.1643),
      // and ≥275m from Sensor Qendra-2 (42.6601, 21.1620)
      lat: 42.6590,
      lng: 21.1590,
      severity: "medium",
      status: "active",
      waterLevelCm: 38,
      description: "Ujë mbi trotuar. Kanalizimi bllokuar pas shiut.",
      reportedAt: threeHoursAgo,
    },
    {
      location: "Tophane - Rr. Ismail Qemali",
      street: "Rr. Ismail Qemali",
      district: "Tophane",
      // ~290m north-west of Sensor Tophane-1 (42.6523, 21.1652)
      lat: 42.6548,
      lng: 21.1619,
      severity: "low",
      status: "resolved",
      waterLevelCm: 18,
      description: "Ujë i lehtë pas shiut. Shërbimi teknik ndërhyri.",
      reportedAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
      resolvedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
    },
  ]);
  console.log("✅ Flood events seeded");

  await db.insert(alertsTable).values([
    {
      title: "Alarm Kritik — Dardania",
      message: "Niveli i ujit ka arritur 95cm në Rr. Robert Doll. Shmangni zonën.",
      severity: "critical",
      district: "Dardania",
      street: "Rr. Robert Doll",
      isActive: true,
    },
    {
      title: "Paralajmërim — Kalabria",
      message: "Kanalizimi i bllokuar në 90%. Rrezik përmbytjeje i lartë.",
      severity: "high",
      district: "Kalabria",
      street: "Rr. Agim Ramadani",
      isActive: true,
    },
    {
      title: "Vëzhgim — Qendra",
      message: "Reshjet e forta parashikohen për 3 orët e ardhshme. Monitorimi aktiv.",
      severity: "medium",
      district: "Qendra",
      isActive: true,
    },
    {
      title: "Njoftim — Sensor Offline",
      message: "Sensori i Lakrishte nuk jep sinjal. Ekipi teknik i njoftuar.",
      severity: "low",
      district: "Lakrishte",
      isActive: true,
    },
  ]);
  console.log("✅ Alerts seeded");

  const nextUpdate = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  await db.insert(predictionsTable).values([
    {
      overallRiskScore: 72,
      riskLevel: "high",
      predictedFloodAreas: JSON.stringify(["Dardania", "Kalabria", "Qendra"]),
      confidencePercent: 84,
      triggerFactors: JSON.stringify([
        "Reshje intensive (18mm/h) — mbi normën sezonale për Kosovën qendrore",
        "Lumi Sitnicës (pellgu kryesor i Fushës së Kosovës) i ngritur 42cm mbi normën historike",
        "Lumi Prishtevës (degë e Sitnicës) ka kapërcyer pragun e paralajmërimit: 110cm",
        "Lumi Drenicës (grumbullim nga Mitrovica drejt Prishtinës) me rritje 28% të prurjes",
        "Sensori Kalabria-1 kritik — kanali kryesor 90% i bllokuar",
        "Sensori Dardania-2 kritik — nivel ujë 145cm, mbi pragun e rrezikut",
        "Kapacitet i ulët drenazhimi urban pas reshjes akumulative 3-ditore (54mm)",
      ]),
      nextUpdateAt: nextUpdate,
    },
  ]);
  console.log("✅ Prediction seeded");

  // Zone riskLevel matches the worst sensor reading inside each zone.
  // Zone centroids (lat/lng) are geographic neighbourhood centres — they are NOT
  // the same as sensor positions (sensors are offset to street-level coordinates).
  // Radii are proportional to risk: critical > high > medium > low,
  // so the circle sizes convey severity at a glance.
  //   critical → 420–500 m   |   high → 320–380 m
  //   medium   → 260 m       |   low  → 190–210 m
  await db.insert(riskZonesTable).values([
    { name: "Qendra e Prishtinës", district: "Qendra",             riskLevel: "high",     riskScore: 68, affectedStreets: JSON.stringify(["Rr. UCK", "Rr. Garibaldi", "Rr. Luan Haradinaj"]),             lat: 42.6629, lng: 21.1655, radius: 500 },
    { name: "Dardania Veri",       district: "Dardania",           riskLevel: "critical", riskScore: 88, affectedStreets: JSON.stringify(["Rr. Robert Doll", "Sheshi Zahir Pajaziti", "Rr. Rexhep Luci"]), lat: 42.6660, lng: 21.1530, radius: 450 },
    { name: "Arbëria / Dragodan",  district: "Arbëria/Dragodan",   riskLevel: "high",     riskScore: 74, affectedStreets: JSON.stringify(["Rr. Fehmi Agani", "Rr. Muharrem Fejza"]),                       lat: 42.6548, lng: 21.1476, radius: 360 },
    { name: "Kalabria Jug",        district: "Kalabria",           riskLevel: "critical", riskScore: 91, affectedStreets: JSON.stringify(["Rr. Agim Ramadani", "Rr. Hamdi Berisha"]),                       lat: 42.6508, lng: 21.1578, radius: 420 },
    { name: "Bregu i Diellit",     district: "Bregu i Diellit",    riskLevel: "low",      riskScore: 22, affectedStreets: JSON.stringify(["Rr. Hivzi Sylejmani"]),                                          lat: 42.6578, lng: 21.1754, radius: 200 },
    { name: "Matiqan",             district: "Matiqan",            riskLevel: "low",      riskScore: 18, affectedStreets: JSON.stringify(["Rr. Adem Jashari"]),                                              lat: 42.6718, lng: 21.1606, radius: 210 },
    { name: "Tophane",             district: "Tophane",            riskLevel: "high",     riskScore: 65, affectedStreets: JSON.stringify(["Rr. Ismail Qemali", "Rr. Nëna Terezë"]),                         lat: 42.6526, lng: 21.1644, radius: 320 },
    { name: "Lakrishte",           district: "Lakrishte",          riskLevel: "medium",   riskScore: 45, affectedStreets: JSON.stringify(["Rr. Nëna Terezë", "Rr. Bardhosh Gervalla"]),                     lat: 42.6614, lng: 21.1442, radius: 260 },
  ]);
  console.log("✅ Risk zones seeded");

  await db.insert(weatherTable).values([
    {
      tempC: 12.3,
      humidity: 82,
      rainfallMmPerHr: 18.4,
      windSpeedKmh: 24,
      condition: "Rain",
      description: "Shi i moderuar me rrezik stuhie",
      recordedAt: new Date(),
    },
  ]);
  console.log("✅ Weather seeded");

  // Citizen report positions are offset ≥350 m from all sensor markers so they
  // appear as visually distinct, clickable points on the map at zoom 13.
  // (~350 m = ~25 px at zoom 13 — comfortably beyond combined icon widths.)
  // They are also kept ≥300 m apart from each other.
  await db.insert(drainReportsTable).values([
    {
      reporterName: "Ardian Krasniqi",
      street: "Rr. UCK",
      district: "Qendra",
      // ~440m north-east of Sensor Qendra-1 (42.6636, 21.1643)
      lat: 42.6656,
      lng: 21.1690,
      description: "Kanalizimi i bllokuar, ujë mbi trotuar. Automjetet s'mund të kalojnë.",
      severity: "high",
      status: "pending",
      photoUrl: null,
    },
    {
      reporterName: "Besa Gashi",
      street: "Rr. Fehmi Agani",
      district: "Arbëria/Dragodan",
      // ~550m south-west of Sensor Arberia-1 (42.6558, 21.1492)
      lat: 42.6524,
      lng: 21.1443,
      description: "Rruga e bllokuar nga uji i shiut. Nevojitet ndërhyrje urgjente.",
      severity: "medium",
      status: "reviewed",
      photoUrl: null,
    },
    {
      reporterName: "Mentor Berisha",
      street: "Rr. Agim Ramadani",
      district: "Kalabria",
      // ~620m north-west of Sensor Kalabria-1 (42.6502, 21.1572)
      lat: 42.6528,
      lng: 21.1505,
      description: "Ujë i lartë 60cm. Bodrumet e ndërtesave të lagura.",
      severity: "high",
      status: "pending",
      photoUrl: null,
    },
    {
      reporterName: "Vlora Morina",
      street: "Rr. Hivzi Sylejmani",
      district: "Bregu i Diellit",
      // ~570m south-east of Sensor Bregu-1 (42.6572, 21.1762)
      lat: 42.6534,
      lng: 21.1808,
      description: "Kanal i mbushur me ujë pas shiut të djeshëm. Nevojitet pastrimi.",
      severity: "low",
      status: "pending",
      photoUrl: null,
    },
  ]);
  console.log("✅ Drain reports seeded");

  console.log("\n✅ Database seeded successfully!");
  console.log("\n📋 Demo accounts:");
  console.log("  Citizen:   citizen@flood.prishtina.ks / citizen123");
  console.log("  Authority: authority@flood.prishtina.ks / authority123");
  console.log("  Authority code: authority2026");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
