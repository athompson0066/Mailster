
import React, { useState, useEffect } from 'react';
import Editor from './components/Editor';
import Preview from './components/Preview';
import ExportModal from './components/ExportModal';
import SaveModal from './components/SaveModal';
import TemplatesModal from './components/TemplatesModal';
import CampaignManager from './components/CampaignManager';
import { useEmailGenerator } from './hooks/useEmailGenerator';
import type { EmailData, Template } from './types';
import { fetchTemplates, saveTemplate, deleteTemplate } from './services/supabaseService';


const initialEmailData: EmailData = {
  subject: 'Your Staging Work is Stunning (One Small Fix)',
  branding: {
    logoType: 'text',
    logoUrl: 'https://i.imgur.com/sC3sTEb.png',
    logoImageWidth: 140,
    logoText: 'Aiolos Media',
    logoFontFamily: 'Georgia, serif',
    logoFontSize: 28,
    logoFontWeight: 'bold',
    logoColor: '#374151',
    companyName: 'Aiolos Media',
    primaryColor: '#4F46E5',
    secondaryColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
    textColor: '#374151',
    headerBackgroundColor: '#FFFFFF',
    menuTextColor: '#374151',
    headerAlignment: 'left',
    footerText: '123 Business Way, Tech City\n© 2024 Aiolos Media. All rights reserved.',
    footerBackgroundColor: '#1F2937',
    footerTextColor: '#9CA3AF',
    menuItems: [
      { id: 'menu-1', text: 'Services', url: '#' },
      { id: 'menu-2', text: 'Portfolio', url: '#' },
      { id: 'menu-3', text: 'Contact', url: '#' },
    ],
    socialMediaLinks: [
      { id: 'social-1', platform: 'Website', url: 'https://www.aiolosmedia.com', color: '#4F46E5' },
      { id: 'social-3', platform: 'LinkedIn', url: '#', color: '#0A66C2' },
    ],
    designBarEnabled: true,
    designBarColor1: '#4F46E5',
    designBarColor2: '#818CF8',
    designBarColor3: '#E0E7FF',
    designBarHeight: 6,
    bannerEnabled: false,
    bannerUrl: '',
    bannerAltText: '',
    bannerLink: '#',
    bannerHeight: 350,
    
    // Left Overlay
    bannerOverlayEnabled: false,
    bannerOverlayTitle: '',
    bannerOverlayDescription: '',
    bannerOverlayWidth: 280,
    bannerOverlayTitleFont: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    bannerOverlayTitleColor: '#FFFFFF',
    bannerOverlayDescriptionFont: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    bannerOverlayDescriptionColor: '#EEEEEE',
    bannerOverlayButtonText: '',
    bannerOverlayButtonColor: '#6366F1',
    bannerOverlayButtonTextColor: '#FFFFFF',

    // Right Overlay
    bannerOverlayRightEnabled: false,
    bannerOverlayRightTitle: '',
    bannerOverlayRightDescription: '',
    bannerOverlayRightWidth: 280,
    bannerOverlayRightTitleFont: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    bannerOverlayRightTitleColor: '#FFFFFF',
    bannerOverlayRightDescriptionFont: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    bannerOverlayRightDescriptionColor: '#EEEEEE',
    bannerOverlayRightButtonText: '',
    bannerOverlayRightButtonUrl: '#',
    bannerOverlayRightButtonColor: '#6366F1',
    bannerOverlayRightButtonTextColor: '#FFFFFF',

    promoStripEnabled: false,
    promoStripTitle: '',
    promoStripDescription: '',
    promoStripBackgroundColor: '#F3F4F6',
    promoStripTextColor: '#1F2937',
    promoStripHeight: 100,
    promoStripFontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    promoStripAlignment: 'center',
    promoStripButtonText: '',
    promoStripButtonUrl: '#',
    promoStripButtonColor: '#6366F1',
    promoStripButtonTextColor: '#FFFFFF',
  },
  contentBlocks: [
    {
      id: '1',
      type: 'text',
      backgroundColor: '#FFFFFF',
      content: `Hi Rena,

I just finished admiring the "Before & After" work on the **RW Staging & Design** website—the transformations you achieve are stunning.

It highlights a small but critical disconnect: Your emails are likely professional, but they aren't visually branded. A plain email immediately undercuts the premium image you've worked so hard to build.`,
    },
    {
      id: '2',
      type: 'text',
      backgroundColor: '#FFFFFF',
      content: `### We solved that problem for you.

Attached is a no-obligation visual sample of a custom **Branded Email Template**, designed specifically using your logo and the colors of RW Staging.

**Look at the difference.**`,
    },
    {
      id: '3',
      type: 'spacer',
      height: 10,
      backgroundColor: '#FFFFFF',
      content: '',
    },
    {
      id: '4',
      type: 'text',
      backgroundColor: '#FFFFFF',
      content: `If this is the instant credibility your communications need, you can activate the full, functional template for a **one-time investment of $249 CAD**.

**✅ Activation is Simple (48-Hour Delivery):**
Our React HTML template is compatible with Gmail, Outlook, Apple Mail, and others—ready to use instantly.`,
    },
    {
      id: '5',
      type: 'spacer',
      height: 10,
      backgroundColor: '#FFFFFF',
      content: '',
    },
    {
      id: '6',
      type: 'text',
      backgroundColor: '#F0FDF4',
      content: `### To secure your template:

1. Reply **"I'm Ready."**
2. Send **$249 CAD** via Interac e-Transfer.

**Recipient:** rootsafrikiko@gmail.com

We accept e-Transfer from all major Canadian banks for quick, low-fee payments.`,
      ctaText: "🚀 REQUEST A DETAILED PROPOSAL AND PRICING BREAKDOWN",
      ctaUrl: "mailto:rootsafrikiko@gmail.com?subject=I'm Ready - RW Staging Template",
      ctaColor: '#15803d'
    },
    {
      id: '7',
      type: 'text',
      backgroundColor: '#FFFFFF',
      content: `If you don't feel the visual upgrade is necessary, simply reply "No thanks."

Best,
**Albert Thompson**
Aiolos Media 
[aiolosmedia.com](https://www.aiolosmedia.com)`,
    },
  ],
};

const App: React.FC = () => {
  const [emailData, setEmailData] = useState<EmailData>(initialEmailData);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showCampaignManager, setShowCampaignManager] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState<Record<string, Template[]>>({});
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  const { generateEmailHtml } = useEmailGenerator();

  const loadTemplates = async () => {
    setIsLoadingTemplates(true);
    try {
        const templates = await fetchTemplates();
        setSavedTemplates(templates);
    } catch (error) {
        console.error("Failed to load templates from Supabase", error);
        alert("Error: Could not load templates from the database.");
    } finally {
        setIsLoadingTemplates(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleSaveTemplate = async (details: { name: string, category: string }) => {
    if (!details.name || !details.category) return;
    try {
      await saveTemplate({ ...details, data: emailData });
      setShowSaveModal(false);
      await loadTemplates(); // Refresh the list
    } catch (error) {
      console.error("Failed to save template to Supabase", error);
      alert("Error: Could not save template.");
    }
  };

  const handleLoadTemplate = (data: EmailData) => {
    setEmailData(data);
    setShowTemplatesModal(false);
  };

  const handleDeleteTemplate = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this template? This action cannot be undone.")) {
        try {
            await deleteTemplate(id);
            await loadTemplates(); // Refresh the list
        } catch (error) {
            console.error("Failed to delete template from Supabase", error);
            alert("Error: Could not delete template.");
        }
    }
  };

  const emailHtml = generateEmailHtml(emailData);

  return (
    <div className="h-screen w-screen flex flex-col font-sans">
      <header className="bg-white shadow-md p-4 flex justify-between items-center z-10 flex-shrink-0">
        <h1 className="text-2xl font-bold text-indigo-600">Branded Email Designer</h1>
        <div className="flex items-center space-x-2">
            <div className="flex items-center bg-slate-100 rounded-lg p-1 mr-4">
                 <button 
                    onClick={() => setPreviewMode('desktop')} 
                    className={`px-3 py-1 text-sm font-medium rounded-md ${previewMode === 'desktop' ? 'bg-white shadow text-indigo-600' : 'text-slate-500'}`}
                >
                    Desktop
                </button>
                <button 
                    onClick={() => setPreviewMode('mobile')} 
                    className={`px-3 py-1 text-sm font-medium rounded-md ${previewMode === 'mobile' ? 'bg-white shadow text-indigo-600' : 'text-slate-500'}`}
                >
                    Mobile
                </button>
            </div>
          
          <button
            onClick={() => setShowSaveModal(true)}
            className="bg-slate-500 text-white font-bold py-2 px-4 rounded-md hover:bg-slate-600 transition"
          >
            Save
          </button>
           <button
            onClick={() => setShowTemplatesModal(true)}
            className="bg-slate-500 text-white font-bold py-2 px-4 rounded-md hover:bg-slate-600 transition"
          >
            My Templates
          </button>

          <button
            onClick={() => setShowCampaignManager(true)}
            className="bg-emerald-600 text-white font-bold py-2 px-4 rounded-md hover:bg-emerald-700 transition flex items-center"
          >
            <span className="mr-2">🚀</span>
            Send Bulk
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 transition"
          >
            Export HTML
          </button>
        </div>
      </header>
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <Editor emailData={emailData} setEmailData={setEmailData} />
        <Preview emailData={emailData} previewMode={previewMode} />
      </main>
      {showExportModal && <ExportModal htmlContent={emailHtml} onClose={() => setShowExportModal(false)} />}
      {showSaveModal && (
        <SaveModal 
          onClose={() => setShowSaveModal(false)}
          onSave={handleSaveTemplate}
          templates={savedTemplates}
        />
      )}
      {showTemplatesModal && (
        <TemplatesModal 
          onClose={() => setShowTemplatesModal(false)}
          onLoad={handleLoadTemplate}
          onDelete={handleDeleteTemplate}
          templates={savedTemplates}
          isLoading={isLoadingTemplates}
        />
      )}
      {showCampaignManager && (
        <CampaignManager 
          currentEmailData={emailData}
          onClose={() => setShowCampaignManager(false)}
        />
      )}
    </div>
  );
};

export default App;
