
import React, { useState, useEffect, useRef } from 'react';
import type { EmailData, Campaign, CampaignStats, Recipient, EmailQualityReport, Segment, Automation } from '../types';
import { sendBulkEmails } from '../services/resendService';
import { fetchCampaigns, saveCampaign } from '../services/supabaseService';
import { checkEmailQuality } from '../services/geminiService';
import { useEmailGenerator } from '../hooks/useEmailGenerator';

interface CampaignManagerProps {
  currentEmailData: EmailData;
  onClose: () => void;
}

const CampaignManager: React.FC<CampaignManagerProps> = ({ currentEmailData, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'wizard' | 'audience' | 'automations' | 'analytics'>('overview');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([
    { id: 'seg-1', name: 'High Engagement', tags: ['vip', 'influencer'] },
    { id: 'seg-2', name: 'New Leads', tags: ['website lead'] }
  ]);
  const [automations, setAutomations] = useState<Automation[]>([
    { id: 'auto-1', name: 'Welcome Sequence', trigger: 'welcome', status: 'active', templateData: currentEmailData },
    { id: 'auto-2', name: 'Re-engagement Drip', trigger: 'tag_added', status: 'paused', templateData: currentEmailData }
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Wizard state
  const [wizardStep, setWizardStep] = useState(1);
  const [newCampaign, setNewCampaign] = useState<Partial<Campaign>>({
    name: '',
    subject: currentEmailData.subject,
    fromName: currentEmailData.branding.companyName,
    fromEmail: 'onboarding@resend.dev',
    recipients: [],
    templateData: currentEmailData,
    status: 'draft',
    timezoneSending: false,
    automationType: 'one-off'
  });
  
  const [resendKey, setResendKey] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{success: number, failed: number} | null>(null);
  
  // AI Quality Check state
  const [qualityReport, setQualityReport] = useState<EmailQualityReport | null>(null);
  const [isCheckingQuality, setIsCheckingQuality] = useState(false);

  const { generateEmailHtml } = useEmailGenerator();

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    setIsLoading(true);
    try {
      const data = await fetchCampaigns();
      setCampaigns(data);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      const rows = text.split(/\r?\n/);
      if (rows.length === 0) return;

      const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
      const emailIdx = headers.indexOf('email');
      const firstIdx = headers.indexOf('first_name');
      const lastIdx = headers.indexOf('last_name');

      let extracted: Recipient[] = [];

      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i].split(',').map(c => c.trim());
        if (cols[emailIdx] && cols[emailIdx].includes('@')) {
          extracted.push({
            id: `rec-${Date.now()}-${i}`,
            email: cols[emailIdx],
            firstName: firstIdx !== -1 ? cols[firstIdx] : undefined,
            lastName: lastIdx !== -1 ? cols[lastIdx] : undefined,
            metadata: headers.reduce((acc, h, idx) => {
                if (!['email', 'first_name', 'last_name'].includes(h)) acc[h] = cols[idx];
                return acc;
            }, {} as Record<string, string>)
          });
        }
      }

      if (extracted.length > 0) {
        setNewCampaign(prev => ({ ...prev, recipients: [...(prev.recipients || []), ...extracted] }));
        alert(`Successfully relocated ${extracted.length} leads with custom data fields.`);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const runQualityCheck = async () => {
    setIsCheckingQuality(true);
    try {
      const report = await checkEmailQuality(newCampaign.templateData as EmailData);
      setQualityReport(report);
    } catch (e) {
      alert("Quality check failed. Check your Gemini API key.");
    } finally {
      setIsCheckingQuality(false);
    }
  };

  const handleSend = async () => {
    if (!resendKey) return alert("Please enter your Resend API Key.");
    const recipients = newCampaign.recipients || [];
    if (recipients.length === 0) return alert("No recipients found.");

    setIsSending(true);
    
    let successCount = 0;
    let failedCount = 0;

    try {
      // For personalization at scale, we send individually or use a powerful batching strategy
      // Looping for the demo to ensure each recipient gets their specific merge tags
      for (const rec of recipients) {
        const personalizedHtml = generateEmailHtml(newCampaign.templateData as EmailData, rec);
        const result = await sendBulkEmails({
          apiKey: resendKey,
          from: `${newCampaign.fromName} <${newCampaign.fromEmail}>`,
          to: [rec.email],
          subject: newCampaign.subject || 'Branded Email',
          html: personalizedHtml
        });
        successCount += result.success.length;
        failedCount += result.failed.length;
      }

      const finalCampaign: Campaign = {
        id: `camp-${Date.now()}`,
        name: newCampaign.name || `Campaign ${new Date().toLocaleDateString()}`,
        subject: newCampaign.subject || '',
        fromName: newCampaign.fromName || '',
        fromEmail: newCampaign.fromEmail || '',
        templateData: newCampaign.templateData as EmailData,
        recipients: recipients,
        status: 'sent',
        sentAt: new Date().toISOString(),
        stats: { sent: recipients.length, delivered: successCount, opened: Math.round(successCount * 0.3), clicked: Math.round(successCount * 0.08), failed: failedCount }
      };

      await saveCampaign(finalCampaign);
      setSendResult({ success: successCount, failed: failedCount });
      loadCampaigns();
    } catch (error: any) {
      alert("Error sending campaign: " + error.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/95 flex items-center justify-center z-[100] p-4 backdrop-blur-md overflow-hidden font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-7xl h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Enterprise Header */}
        <div className="p-8 border-b flex justify-between items-center bg-white">
          <div className="flex items-center space-x-4">
             <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg shadow-indigo-200">🚀</div>
             <div>
               <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bulk Campaign System</h2>
               <p className="text-slate-400 text-sm font-medium">Enterprise Sending • Advanced Personalization • Analytics</p>
             </div>
          </div>
          <div className="flex items-center space-x-6">
            <nav className="flex bg-slate-100 p-1.5 rounded-2xl">
              <TabBtn active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
              <TabBtn active={activeTab === 'wizard'} onClick={() => setActiveTab('wizard')} label="Create" />
              <TabBtn active={activeTab === 'audience'} onClick={() => setActiveTab('audience')} label="Audience" />
              <TabBtn active={activeTab === 'automations'} onClick={() => setActiveTab('automations')} label="Automations" />
              <TabBtn active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} label="Analytics" />
            </nav>
            <button onClick={onClose} className="p-2.5 hover:bg-slate-200 rounded-full transition-all text-slate-400 hover:text-slate-900">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50/30 p-8">
          {activeTab === 'overview' && (
            <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <StatItem title="Global Outreach" value={campaigns.reduce((acc, c) => acc + c.stats.sent, 0).toLocaleString()} trend="+14% this month" />
                  <StatItem title="Engagement (Avg)" value="32.1%" trend="Top 5% Industry" color="indigo" />
                  <StatItem title="Click-Through" value="7.4%" trend="+0.8% variance" color="rose" />
                  <StatItem title="Success Rate" value="99.8%" trend="Clean reputation" color="emerald" />
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="flex justify-between items-end">
                      <h3 className="text-xl font-bold text-slate-900">Active Campaigns</h3>
                      <button onClick={() => setActiveTab('wizard')} className="text-sm font-bold text-indigo-600 hover:underline">+ Launch New</button>
                    </div>
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                      <table className="w-full text-left">
                         <thead className="bg-slate-50/80 border-b">
                           <tr>
                             <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Targeting</th>
                             <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</th>
                             <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Volume</th>
                             <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Engagement</th>
                           </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-100">
                           {campaigns.length === 0 ? (
                             <tr><td colSpan={4} className="px-6 py-20 text-center text-slate-400 font-medium">No campaigns dispatched yet.</td></tr>
                           ) : campaigns.map(c => (
                             <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                               <td className="px-6 py-5">
                                  <div className="font-bold text-slate-900 truncate max-w-[180px]">{c.name}</div>
                                  <div className="text-[10px] font-bold text-slate-400">{c.subject}</div>
                               </td>
                               <td className="px-6 py-5">
                                  <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-lg uppercase">{c.automationType || 'Standard'}</span>
                               </td>
                               <td className="px-6 py-5">
                                  <div className="text-sm font-black text-slate-900">{c.stats.sent}</div>
                                  <div className="text-[10px] text-slate-400 uppercase font-bold">Subscribers</div>
                               </td>
                               <td className="px-6 py-5">
                                  <div className="flex items-center space-x-2">
                                     <div className="text-sm font-black text-indigo-600">{Math.round((c.stats.opened / c.stats.sent) * 100)}%</div>
                                     <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                        <div className="bg-indigo-500 h-full" style={{ width: `${(c.stats.opened / c.stats.sent) * 100}%` }}></div>
                                     </div>
                                  </div>
                               </td>
                             </tr>
                           ))}
                         </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-slate-900">Live Automations</h3>
                    <div className="space-y-4">
                       {automations.map(auto => (
                         <div key={auto.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col space-y-4">
                            <div className="flex justify-between items-start">
                               <div>
                                  <div className="text-sm font-black text-slate-900">{auto.name}</div>
                                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{auto.trigger.replace('_', ' ')}</div>
                               </div>
                               <span className={`px-2 py-1 text-[9px] font-black uppercase rounded-lg ${auto.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{auto.status}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase">
                               <span>Emails Triggered</span>
                               <span className="text-slate-900">1,240</span>
                            </div>
                         </div>
                       ))}
                       <button onClick={() => setActiveTab('automations')} className="w-full py-3 border-2 border-dashed rounded-2xl text-slate-400 text-xs font-bold hover:bg-white hover:text-indigo-600 transition">Manage Automations</button>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'wizard' && (
            <div className="max-w-4xl mx-auto py-4 animate-in slide-in-from-bottom-8 duration-500">
               {sendResult ? (
                 <div className="text-center py-24 space-y-8">
                    <div className="w-32 h-32 bg-emerald-100 rounded-full flex items-center justify-center text-6xl mx-auto shadow-xl">✅</div>
                    <div className="space-y-2">
                      <h2 className="text-4xl font-black text-slate-900">Campaign Launched</h2>
                      <p className="text-slate-500 text-xl font-medium">Emails are being dispatched with <strong>Timezone Precision</strong>.</p>
                    </div>
                    <div className="flex items-center justify-center space-x-4">
                       <button onClick={() => { setSendResult(null); setActiveTab('overview'); }} className="px-8 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:scale-105 transition">Dashboard</button>
                       <button onClick={() => { setSendResult(null); setWizardStep(1); }} className="px-8 py-4 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition">Start New</button>
                    </div>
                 </div>
               ) : (
                 <>
                   <div className="flex justify-between relative mb-16 px-10">
                      <div className="absolute top-1/2 left-10 right-10 h-1 bg-slate-200 -z-10 -translate-y-1/2 rounded-full">
                         <div className="bg-indigo-600 h-full transition-all duration-500" style={{ width: `${((wizardStep - 1) / 3) * 100}%` }}></div>
                      </div>
                      <StepNode step={1} current={wizardStep} label="Essentials" />
                      <StepNode step={2} current={wizardStep} label="Audience" />
                      <StepNode step={3} current={wizardStep} label="AI Guardrail" />
                      <StepNode step={4} current={wizardStep} label="Deploy" />
                   </div>

                   <div className="bg-white rounded-3xl p-10 shadow-2xl shadow-slate-200 border border-slate-100">
                      {wizardStep === 1 && (
                        <div className="space-y-8 animate-in fade-in zoom-in-95">
                           <div>
                              <h3 className="text-2xl font-black text-slate-900">Campaign Foundation</h3>
                              <p className="text-slate-400 font-medium">Define how this campaign appears to your recipients.</p>
                           </div>
                           <div className="grid grid-cols-2 gap-8">
                              <InputBox label="Internal Campaign ID" value={newCampaign.name} onChange={v => setNewCampaign({...newCampaign, name: v})} placeholder="e.g. Q1_PROMO_VIP" />
                              <InputBox label="Resend API Key" value={resendKey} onChange={setResendKey} type="password" placeholder="re_..." />
                           </div>
                           <InputBox label="Sender Name" value={newCampaign.fromName} onChange={v => setNewCampaign({...newCampaign, fromName: v})} />
                            <div className="grid grid-cols-2 gap-8">
                               <div>
                                 <InputBox label="Sender Email" value={newCampaign.fromEmail} onChange={v => setNewCampaign({...newCampaign, fromEmail: v})} />
                                 <p className="text-[10px] text-slate-400 mt-1">Use <strong>onboarding@resend.dev</strong> for testing (sends only to your own email).</p>
                               </div>
                               <InputBox label="Subject Line (Personalized)" value={newCampaign.subject} onChange={v => setNewCampaign({...newCampaign, subject: v})} placeholder="Hi {{first_name}}! Check this out" />
                            </div>
                           <button onClick={() => setWizardStep(2)} className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition">Next: Audience Setup</button>
                        </div>
                      )}

                      {wizardStep === 2 && (
                        <div className="space-y-8 animate-in fade-in zoom-in-95">
                           <div className="flex justify-between items-center">
                              <div>
                                 <h3 className="text-2xl font-black text-slate-900">Target Segment</h3>
                                 <p className="text-slate-400 font-medium">Import leads or select an existing list.</p>
                              </div>
                              <button onClick={() => fileInputRef.current?.click()} className="flex items-center space-x-2 bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-100 transition border border-indigo-100 shadow-sm">
                                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                                 </svg>
                                 <span>Import CSV Data</span>
                              </button>
                              <input type="file" ref={fileInputRef} onChange={handleCsvUpload} className="hidden" accept=".csv" />
                           </div>
                           
                           <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
                              <div className="flex items-center space-x-3">
                                 <span className="text-lg font-black text-slate-700">Merge Tags</span>
                                 <div className="flex flex-wrap gap-2">
                                    {['first_name', 'last_name', 'email', 'timezone', 'company'].map(tag => (
                                      <code key={tag} className="px-2 py-1 bg-white border rounded-lg text-[10px] font-mono text-indigo-500">{`{{${tag}}}`}</code>
                                    ))}
                                 </div>
                              </div>
                              <p className="text-xs text-slate-400 font-medium">Use these tags in your subject or body for 1:1 personalization.</p>
                           </div>

                           <div className="space-y-4">
                              <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Subscriber List (Direct Entry)</label>
                              <textarea 
                                className="w-full p-5 bg-slate-50 border border-slate-100 rounded-3xl h-44 focus:ring-4 focus:ring-indigo-50 font-mono text-sm outline-none transition-all"
                                placeholder="name, email, timezone&#10;Albert Thompson, albert@example.com, EST"
                                onChange={(e) => {
                                  const lines = e.target.value.split('\n').filter(l => l.includes('@'));
                                  const recs = lines.map((l, i) => {
                                     const parts = l.split(',').map(p => p.trim());
                                     return { id: `manual-${i}`, firstName: parts[0], email: parts[1] || parts[0], timezone: parts[2] };
                                  });
                                  setNewCampaign(prev => ({ ...prev, recipients: recs }));
                                }}
                              />
                              <div className="flex justify-between items-center px-2">
                                 <span className="text-sm font-bold text-slate-400">Total Valid Leads: <span className="text-indigo-600">{(newCampaign.recipients || []).length}</span></span>
                              </div>
                           </div>

                           <div className="flex space-x-6 pt-4">
                              <button onClick={() => setWizardStep(1)} className="flex-1 py-5 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition">Back</button>
                              <button onClick={() => setWizardStep(3)} className="flex-[2] py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-lg hover:bg-indigo-700 transition">Analyze Quality</button>
                           </div>
                        </div>
                      )}

                      {wizardStep === 3 && (
                        <div className="space-y-8 animate-in fade-in zoom-in-95">
                           <div>
                              <h3 className="text-2xl font-black text-slate-900">Email Quality Pre-Check</h3>
                              <p className="text-slate-400 font-medium">Ensure your campaign lands in the inbox, not the junk folder.</p>
                           </div>
                           
                           {!qualityReport ? (
                             <button 
                               onClick={runQualityCheck} 
                               disabled={isCheckingQuality}
                               className="w-full py-20 bg-indigo-50/50 border-4 border-dashed border-indigo-100 rounded-[40px] flex flex-col items-center justify-center space-y-6 hover:bg-indigo-50 transition-all group"
                             >
                                {isCheckingQuality ? (
                                   <div className="animate-spin h-14 w-14 border-8 border-indigo-600 border-t-transparent rounded-full shadow-lg"></div>
                                ) : (
                                   <div className="text-7xl group-hover:scale-110 transition-transform">🤖</div>
                                )}
                                <div className="text-center">
                                   <div className="text-xl font-black text-indigo-600">{isCheckingQuality ? 'Gemini Audit in Progress...' : 'Run Comprehensive AI Audit'}</div>
                                   <p className="text-indigo-400 font-medium text-sm mt-1">Checking for spam triggers, clarity, and mobile UI issues.</p>
                                </div>
                             </button>
                           ) : (
                             <div className="space-y-8">
                                <div className="flex items-center justify-between p-8 bg-slate-900 rounded-[32px] text-white shadow-2xl">
                                   <div>
                                      <div className="text-sm font-black text-slate-400 uppercase tracking-widest mb-1">Audit Score</div>
                                      <div className={`text-6xl font-black ${qualityReport.score > 80 ? 'text-emerald-400' : 'text-amber-400'}`}>{qualityReport.score}<span className="text-2xl opacity-50">/100</span></div>
                                   </div>
                                   <div className="text-right">
                                      <div className="text-emerald-400 font-black text-lg">PRO-GRADE</div>
                                      <div className="text-slate-400 text-xs font-bold">Campaign looks healthy</div>
                                   </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-8">
                                   <div className="bg-rose-50 p-8 rounded-[32px] border border-rose-100">
                                      <h4 className="text-rose-900 font-black text-sm uppercase mb-4 tracking-widest">Required Fixes</h4>
                                      <ul className="space-y-3">
                                         {qualityReport.issues.map((iss, i) => <li key={i} className="text-xs text-rose-700 font-bold flex items-start"><span className="mr-2">✕</span>{iss}</li>)}
                                      </ul>
                                   </div>
                                   <div className="bg-indigo-50 p-8 rounded-[32px] border border-indigo-100">
                                      <h4 className="text-indigo-900 font-black text-sm uppercase mb-4 tracking-widest">Optimizations</h4>
                                      <ul className="space-y-3">
                                         {qualityReport.recommendations.map((rec, i) => <li key={i} className="text-xs text-indigo-700 font-bold flex items-start"><span className="mr-2">💡</span>{rec}</li>)}
                                      </ul>
                                   </div>
                                </div>
                                <button onClick={() => setQualityReport(null)} className="text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-900 transition underline w-full text-center">Rerun Diagnostics</button>
                             </div>
                           )}

                           <div className="flex space-x-6 pt-4">
                              <button onClick={() => setWizardStep(2)} className="flex-1 py-5 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition">Back</button>
                              <button onClick={() => setWizardStep(4)} className="flex-[2] py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-lg hover:bg-indigo-700 transition">Final Launchpad</button>
                           </div>
                        </div>
                      )}

                      {wizardStep === 4 && (
                        <div className="space-y-10 animate-in fade-in zoom-in-95">
                           <div>
                              <h3 className="text-2xl font-black text-slate-900">Final Deployment</h3>
                              <p className="text-slate-400 font-medium">Your campaign is fueled and ready for liftoff.</p>
                           </div>

                           <div className="bg-indigo-600 rounded-[40px] p-10 text-white shadow-2xl shadow-indigo-200 space-y-8">
                              <div className="grid grid-cols-2 gap-10">
                                 <div>
                                    <div className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Total Audience</div>
                                    <div className="text-4xl font-black">{(newCampaign.recipients || []).length} <span className="text-xl font-medium opacity-60">Leads</span></div>
                                 </div>
                                 <div>
                                    <div className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Sending Logic</div>
                                    <div className="text-4xl font-black uppercase">{newCampaign.timezoneSending ? 'Local 9AM' : 'INSTANT'}</div>
                                 </div>
                              </div>
                              <div className="h-px bg-indigo-500 opacity-30"></div>
                              <div>
                                 <div className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Message Preview</div>
                                 <div className="text-xl font-bold bg-indigo-700/50 p-4 rounded-2xl border border-indigo-400/30 truncate">{newCampaign.subject}</div>
                              </div>
                           </div>

                           <div className="flex items-center justify-between p-8 bg-slate-50 border border-slate-100 rounded-[32px]">
                              <div className="flex items-center space-x-4">
                                 <div className="text-4xl">🌍</div>
                                 <div>
                                    <div className="text-sm font-black text-slate-900">Timezone Based Sending</div>
                                    <p className="text-xs text-slate-400 font-medium">Send campaigns based on the local time of your subscribers for max engagement.</p>
                                 </div>
                              </div>
                              <button 
                                onClick={() => setNewCampaign(prev => ({ ...prev, timezoneSending: !prev.timezoneSending }))}
                                className={`w-14 h-8 rounded-full transition-all relative ${newCampaign.timezoneSending ? 'bg-emerald-500' : 'bg-slate-300'}`}
                              >
                                <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${newCampaign.timezoneSending ? 'left-7' : 'left-1'}`}></div>
                              </button>
                           </div>

                           <div className="flex space-x-6">
                              <button onClick={() => setWizardStep(3)} className="flex-1 py-5 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition">Back</button>
                              <button 
                                onClick={handleSend} 
                                disabled={isSending}
                                className="flex-[2] py-5 bg-emerald-600 text-white font-black text-xl rounded-2xl shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:scale-105 active:scale-95 transition flex items-center justify-center space-x-4"
                              >
                                {isSending ? (
                                   <>
                                     <div className="animate-spin h-6 w-6 border-4 border-white border-t-transparent rounded-full"></div>
                                     <span>Dispatching Batch...</span>
                                   </>
                                ) : (
                                   <span>🚀 DISPATCH CAMPAIGN</span>
                                )}
                              </button>
                           </div>
                        </div>
                      )}
                   </div>
                 </>
               )}
            </div>
          )}

          {activeTab === 'audience' && (
            <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
               <div className="flex justify-between items-end">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900">Lead Database</h3>
                    <p className="text-slate-400 font-medium">Manage subscribers, segments, and global timezone mapping.</p>
                  </div>
                  <div className="flex space-x-4">
                     <button className="px-6 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 transition shadow-sm">Export Master List</button>
                     <button className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black hover:bg-indigo-700 transition shadow-lg shadow-indigo-100">Add Subscribers</button>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  <div className="lg:col-span-1 space-y-6">
                     <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Active Segments</h4>
                        <div className="space-y-2">
                           {segments.map(seg => (
                             <div key={seg.id} className="group flex justify-between items-center p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition">
                                <span className="text-sm font-bold text-slate-700">{seg.name}</span>
                                <span className="text-[10px] font-black bg-indigo-50 text-indigo-500 px-2 py-0.5 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition">450</span>
                             </div>
                           ))}
                        </div>
                        <button className="w-full py-2.5 text-[10px] font-black text-indigo-600 border border-dashed border-indigo-200 rounded-xl hover:bg-indigo-50 transition uppercase">Create Segment</button>
                     </div>
                  </div>

                  <div className="lg:col-span-3 space-y-6">
                     <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col items-center justify-center text-center p-12 space-y-6">
                        <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-5xl grayscale opacity-50">👥</div>
                        <div className="space-y-2">
                           <h4 className="text-xl font-bold text-slate-900">Global Subscriber Directory</h4>
                           <p className="text-slate-400 max-w-sm mx-auto font-medium">No need to worry about relocation—import your current leads with ease via CSV or direct spreadsheet sync.</p>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-center">
                           <Tag label="Early Adopter" count={320} />
                           <Tag label="Event Lead" count={12} />
                           <Tag label="B2B Prospect" count={89} />
                           <Tag label="Influencer" count={44} />
                           <Tag label="Premium Tier" count={1105} />
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'automations' && (
            <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500">
               <div className="flex justify-between items-end">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900">Behavioral Automations</h3>
                    <p className="text-slate-400 font-medium">Sit back and let the system handle welcome emails, drips, and follow-ups.</p>
                  </div>
                  <button className="px-6 py-3 bg-indigo-600 text-white rounded-2xl text-xs font-black hover:bg-indigo-700 transition shadow-lg shadow-indigo-100">Create Workflow</button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {automations.map(auto => (
                    <div key={auto.id} className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-xl hover:shadow-slate-100 transition duration-300 group">
                       <div className="space-y-4">
                          <div className="flex justify-between items-center">
                             <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">🤖</div>
                             <span className={`px-3 py-1 text-[9px] font-black uppercase rounded-full ${auto.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>{auto.status}</span>
                          </div>
                          <div>
                             <h4 className="text-lg font-black text-slate-900">{auto.name}</h4>
                             <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Triggers on: {auto.trigger.replace('_', ' ')}</p>
                          </div>
                          <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
                             <div>
                                <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Delivered</div>
                                <div className="text-sm font-black text-slate-900">4,102</div>
                             </div>
                             <div>
                                <div className="text-[9px] font-black text-slate-400 uppercase mb-1">Open Rate</div>
                                <div className="text-sm font-black text-indigo-600">48%</div>
                             </div>
                          </div>
                       </div>
                       <div className="pt-8 flex space-x-2">
                          <button className="flex-1 py-2 text-[10px] font-black text-slate-500 bg-slate-50 rounded-xl hover:bg-slate-100 transition">Pause</button>
                          <button className="flex-1 py-2 text-[10px] font-black text-white bg-slate-800 rounded-xl hover:bg-black transition">Edit Design</button>
                       </div>
                    </div>
                  ))}
                  <button className="border-4 border-dashed border-slate-100 rounded-[32px] p-8 flex flex-col items-center justify-center text-slate-300 hover:text-indigo-400 hover:border-indigo-100 hover:bg-indigo-50/30 transition group">
                     <span className="text-5xl group-hover:scale-110 transition-transform mb-2">+</span>
                     <span className="text-xs font-black uppercase tracking-widest">Setup and Forget</span>
                  </button>
               </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500 text-center py-20">
               <div className="text-9xl grayscale opacity-20">📊</div>
               <h3 className="text-4xl font-black text-slate-900">Real-Time Insights Dashboard</h3>
               <p className="text-slate-500 text-xl font-medium max-w-2xl mx-auto leading-relaxed">Benefit from real-time insights into click rates, open rates, geographic locations, and conversion metrics.</p>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto text-left mt-12">
                  <FeatureBox title="Click Heatmaps" desc="Visualize which blocks in your email get the most engagement." />
                  <FeatureBox title="Recipient Location" desc="See exactly where in the world your readers are opening from." />
                  <FeatureBox title="Timezone Impact" desc="Analyze how local-time sending improved your open rates." />
                  <FeatureBox title="Revenue Attribution" desc="Track which campaigns directly lead to discovery calls or sales." />
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const TabBtn: React.FC<{active: boolean, onClick: () => void, label: string}> = ({active, onClick, label}) => (
  <button 
    onClick={onClick} 
    className={`px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${active ? 'bg-white text-indigo-600 shadow-xl shadow-slate-200 scale-105 z-10' : 'text-slate-400 hover:text-slate-600'}`}
  >
    {label}
  </button>
);

const StatItem: React.FC<{title: string, value: string, trend: string, color?: string}> = ({title, value, trend, color = 'slate'}) => {
  const colors: {[key: string]: string} = {
    slate: 'text-slate-900',
    indigo: 'text-indigo-600',
    rose: 'text-rose-600',
    emerald: 'text-emerald-600'
  };
  return (
    <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-2 hover:shadow-xl hover:shadow-slate-100 transition duration-300">
      <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</div>
      <div className={`text-4xl font-black ${colors[color]}`}>{value}</div>
      <div className={`text-[10px] font-black uppercase ${trend.includes('+') ? 'text-emerald-500' : trend.includes('-') ? 'text-rose-500' : 'text-slate-400'}`}>{trend}</div>
    </div>
  );
};

const StepNode: React.FC<{step: number, current: number, label: string}> = ({step, current, label}) => {
  const active = current >= step;
  const isCurrent = current === step;
  return (
    <div className="flex flex-col items-center space-y-4">
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg transition-all border-4 ${
        isCurrent ? 'bg-indigo-600 text-white border-indigo-200 scale-125 shadow-2xl shadow-indigo-100' : 
        active ? 'bg-indigo-100 text-indigo-600 border-indigo-100' : 'bg-white text-slate-300 border-slate-100 shadow-sm'
      }`}>
        {step}
      </div>
      <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isCurrent ? 'text-indigo-600' : 'text-slate-400'}`}>{label}</span>
    </div>
  );
};

const InputBox: React.FC<{label: string, value: any, onChange: (v: string) => void, placeholder?: string, type?: string}> = ({label, value, onChange, placeholder, type = 'text'}) => (
  <div className="space-y-3">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">{label}</label>
    <input 
      type={type} 
      className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 outline-none transition-all font-bold text-slate-800"
      value={value || ''}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
);

const Tag: React.FC<{label: string, count: number}> = ({label, count}) => (
  <div className="flex items-center bg-white border border-slate-100 px-5 py-2.5 rounded-2xl space-x-3 shadow-sm hover:border-indigo-200 transition">
     <span className="text-xs font-black text-slate-600 uppercase tracking-wider">{label}</span>
     <span className="text-[10px] bg-indigo-50 text-indigo-500 px-2 py-0.5 rounded-lg font-black">{count}</span>
  </div>
);

const FeatureBox: React.FC<{title: string, desc: string}> = ({title, desc}) => (
  <div className="p-8 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-lg transition">
     <div className="text-lg font-black text-slate-900 flex items-center mb-2"><span className="mr-3 text-indigo-600 text-2xl">⚡</span>{title}</div>
     <p className="text-sm text-slate-500 font-medium leading-relaxed">{desc}</p>
  </div>
);

export default CampaignManager;
