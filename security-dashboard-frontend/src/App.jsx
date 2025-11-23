import { useState, useEffect } from 'react'
import axios from 'axios'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from 'recharts'
import { Activity, ArrowDown, ArrowUp, Shield, CheckCircle, Lock, FileWarning, Save, FileText, Terminal } from 'lucide-react'
import { CartesianGrid } from 'recharts'

function App() {
  // --- STATE ---
  const [stats, setStats] = useState({ upload_speed_kbps: 0, download_speed_kbps: 0 })
  const [graphData, setGraphData] = useState([])

  const [scanResult, setScanResult] = useState(null)
  const [isScanning, setIsScanning] = useState(false)

  const [monitorActive, setMonitorActive] = useState(false)
  const [fileLogs, setFileLogs] = useState([])

  const [notes, setNotes] = useState([])
  const [newNote, setNewNote] = useState({ title: '', content: '' })

  // --- INIT LOOPS ---
  useEffect(() => {
    fetchNotes()
    fetchFileLogs()
    const interval = setInterval(() => {
      fetchTraffic()
      if (monitorActive) fetchFileLogs()
    }, 1000)
    return () => clearInterval(interval)
  }, [monitorActive])

  // --- API FUNCTIONS ---
  const fetchTraffic = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/network')
      setStats(res.data)
      setGraphData(prev => [...prev, { name: new Date().toLocaleTimeString(), upload: res.data.upload_speed_kbps, download: res.data.download_speed_kbps }].slice(-20))
    } catch (e) {}
  }

  const fetchFileLogs = async () => {
    try { const res = await axios.get('http://localhost:8000/api/monitor/logs'); setFileLogs(res.data); } catch (e) {}
  }

  const runScan = async () => {
    setIsScanning(true)
    try { const res = await axios.get('http://localhost:8000/api/scan'); setScanResult(res.data); }
    catch (e) { alert("Scan Failed") } finally { setIsScanning(false) }
  }

  const toggleMonitor = async () => {
    const endpoint = monitorActive ? 'stop' : 'start'
    try { await axios.get(`http://localhost:8000/api/monitor/${endpoint}`); setMonitorActive(!monitorActive); fetchFileLogs(); }
    catch (e) { alert("Monitor Error") }
  }

  const fetchNotes = async () => { try { const res = await axios.get('http://localhost:8000/api/notes'); setNotes(res.data); } catch (e) {} }

  const saveNote = async (e) => {
    e.preventDefault()
    if(!newNote.title || !newNote.content) return;
    try { await axios.post('http://localhost:8000/api/notes', newNote); setNewNote({ title: '', content: '' }); fetchNotes(); }
    catch (e) { alert("Save Failed") }
  }

  // --- HELPER: Color for Logs ---
  const getLogColor = (type) => {
    if (type === "Deleted") return "#ef4444";
    if (type === "Created") return "#4ade80";
    return "#fbbf24";
  }

  return (
    <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>

      {/* === HEADER === */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem' }}>🛡️ Sentinel Dashboard</h1>
          <p style={{ color: '#64748b', margin: '5px 0 0 0' }}>Real-time System Overwatch</p>
        </div>
        <div style={{
          background: 'rgba(74, 222, 128, 0.1)',
          color: '#4ade80',
          border: '1px solid #4ade80',
          padding: '8px 16px',
          borderRadius: '30px',
          fontSize: '0.9rem',
          fontWeight: 'bold',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <div className="pulse" style={{ width: '8px', height: '8px', background: '#4ade80', borderRadius: '50%' }}></div>
          System Online
        </div>
      </div>

      {/* === GRID LAYOUT: INCREASED GAPS HERE === */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '80px' }}>

        {/* === LEFT COLUMN: MONITORING === */}
        {/* GAP INCREASED TO 40px BELOW */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>

          {/* CARD 1: NETWORK TRAFFIC */}
          <div className="card">
            <div style={{display: 'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '20px'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                <div style={{ background: 'rgba(56, 189, 248, 0.1)', padding: '8px', borderRadius: '8px' }}>
                  <Activity color="#38bdf8" size={24} />
                </div>
                <h2 style={{ margin: 0 }}>Network Traffic</h2>
              </div>
              <div style={{textAlign: 'right'}}>
                <div style={{color:'#4ade80', fontWeight:'bold', fontSize:'1.1rem'}}><ArrowDown size={16}/> {stats.download_speed_kbps} KB/s</div>
                <div style={{color:'#f472b6', fontWeight:'bold', fontSize:'1.1rem'}}><ArrowUp size={16}/> {stats.upload_speed_kbps} KB/s</div>
              </div>
            </div>

            <div style={{ width: '100%', height: 220, background: '#0f172a', borderRadius: '12px', padding: '10px' }}>
  <ResponsiveContainer>
    <LineChart data={graphData}>

      {/* THIS ADDS THE GRID */}
      <CartesianGrid
        strokeDasharray="3 3"
        stroke="#334155"
        opacity={0.5}
        vertical={false} /* Set to true if you want vertical lines too */
      />

      <XAxis
        dataKey="name"
        tick={{ fill: '#94a3b8', fontSize: 10 }}
        interval={4}
        stroke="#334155"
        tickLine={false}
        axisLine={false}
      />

      <YAxis
        tick={{ fill: '#94a3b8', fontSize: 10 }}
        stroke="#334155"
        tickLine={false}
        axisLine={false}
        tickFormatter={(value) => `${value} KB`} /* Adds 'KB' to the number */
        width={50} /* Reserves space for the text so it doesn't overlap */
      />

      <Line type="monotone" dataKey="download" stroke="#4ade80" strokeWidth={3} dot={false} />
      <Line type="monotone" dataKey="upload" stroke="#f472b6" strokeWidth={3} dot={false} />
    </LineChart>
  </ResponsiveContainer>
</div>
          </div>

          {/* CARD 2: RANSOMWARE WATCHDOG */}
          <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{display: 'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '20px'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                 <div style={{ background: monitorActive ? 'rgba(239, 68, 68, 0.1)' : 'rgba(148, 163, 184, 0.1)', padding: '8px', borderRadius: '8px' }}>
                    <Terminal color={monitorActive ? "#ef4444" : "#94a3b8"} size={24} />
                 </div>
                 <h2 style={{ margin: 0 }}>File Watchdog</h2>
              </div>
              <button
                onClick={toggleMonitor}
                style={{
                  padding: '8px 20px',
                  background: monitorActive ? '#ef4444' : '#1e293b',
                  color: 'white',
                  border: monitorActive ? 'none' : '1px solid #475569',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  transition: 'all 0.2s'
                }}
              >
                {monitorActive ? "STOP MONITOR" : "START MONITOR"}
              </button>
            </div>

            {/* LOG FEED */}
            <div style={{
                background: '#020617',
                borderRadius: '8px',
                padding: '15px',
                flex: 1,
                minHeight: '250px',
                maxHeight: '400px',
                overflowY: 'auto',
                fontFamily: 'monospace',
                border: '1px solid #1e293b'
            }}>
                {fileLogs.length === 0 ? (
                    <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#475569'}}>
                        <FileWarning size={40} style={{marginBottom: '10px', opacity: 0.5}}/>
                        No suspicious activity detected.
                    </div>
                ) : (
                    fileLogs.map((log, i) => (
                        <div key={i} style={{ marginBottom: '12px', borderBottom: '1px solid #1e293b', paddingBottom: '8px', fontSize: '0.9rem' }}>
                            <div style={{display:'flex', justifyContent:'space-between', marginBottom: '4px'}}>
                                <span style={{color: getLogColor(log.event_type), fontWeight:'bold'}}>{log.event_type.toUpperCase()}</span>
                                <span style={{color: '#64748b', fontSize: '0.8rem'}}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <div style={{color: '#e2e8f0', wordBreak: 'break-all'}}>{log.file_path}</div>
                        </div>
                    ))
                )}
            </div>
          </div>

        </div>

        {/* === RIGHT COLUMN: TOOLS === */}
        {/* GAP INCREASED TO 40px BELOW */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>

          {/* CARD 3: PORT SCANNER */}
          <div className="card">
            <div style={{display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px'}}>
              <div style={{ background: 'rgba(251, 191, 36, 0.1)', padding: '8px', borderRadius: '8px' }}>
                <Shield color="#fbbf24" size={24} />
              </div>
              <h2 style={{ margin: 0 }}>Vulnerability Scan</h2>
            </div>

            <button
              onClick={runScan}
              disabled={isScanning}
              style={{
                width: '100%',
                background: isScanning ? '#334155' : '#3b82f6',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '8px',
                cursor: isScanning ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
                marginBottom: '20px'
              }}
            >
              {isScanning ? "Scanning System..." : "Run Diagnostics"}
            </button>

            <div style={{ background: '#0f172a', borderRadius: '8px', padding: '10px', minHeight: '100px', border: '1px solid #1e293b' }}>
                {scanResult ? (
                    scanResult.scan_data.scan_summary.length > 0 ? (
                        <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                             {scanResult.scan_data.scan_summary.map((p, i) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                                    <span style={{color: '#f87171', fontWeight:'bold'}}>PORT {p.port}</span>
                                    <span style={{color:'#cbd5e1'}}>{p.service}</span>
                                </div>
                            ))}
                        </div>
                    ) : ( <div style={{ color: '#4ade80', display: 'flex', alignItems: 'center', gap: '10px', padding: '20px' }}><CheckCircle /> System Secure. No open ports.</div> )
                ) : (
                    <div style={{color: '#64748b', textAlign: 'center', padding: '30px'}}>Ready to scan.</div>
                )}
            </div>
          </div>

          {/* CARD 4: SECURE VAULT */}
          <div className="card" style={{flex: 1, display:'flex', flexDirection:'column'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px'}}>
              <div style={{ background: 'rgba(192, 132, 252, 0.1)', padding: '8px', borderRadius: '8px' }}>
                <Lock color="#c084fc" size={24} />
              </div>
              <h2 style={{ margin: 0 }}>Secure Vault (AES)</h2>
            </div>

            <form onSubmit={saveNote} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <input type="text" placeholder="Title" value={newNote.title} onChange={e => setNewNote({...newNote, title: e.target.value})}
                  style={{background: '#0f172a', border: '1px solid #334155', color: 'white', padding: '12px', borderRadius: '8px', width: '35%'}} />
                <input type="text" placeholder="Secret Content" value={newNote.content} onChange={e => setNewNote({...newNote, content: e.target.value})}
                  style={{background: '#0f172a', border: '1px solid #334155', color: 'white', padding: '12px', borderRadius: '8px', flex: 1}} />
                <button type="submit" style={{background: '#c084fc', border: 'none', borderRadius: '8px', padding: '0 20px', cursor:'pointer'}}>
                  <Save size={20} color="white"/>
                </button>
            </form>

            <div style={{ flex: 1, overflowY: 'auto', minHeight: '200px' }}>
                {notes.map(note => (
                    <div key={note.id} style={{ background: '#1e293b', padding: '15px', borderRadius: '8px', marginBottom: '10px', border: '1px solid #334155', transition: 'transform 0.2s' }}>
                        <div style={{ fontWeight: 'bold', color: '#e2e8f0', display:'flex', alignItems:'center', gap:'8px', marginBottom:'5px' }}>
                           <FileText size={16} color="#c084fc"/> {note.title}
                        </div>
                        <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginLeft: '24px' }}>{note.content}</div>
                    </div>
                ))}
            </div>
          </div>

        </div>
      </div>

    </div>
  )
}

export default App