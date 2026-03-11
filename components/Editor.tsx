
import React, { useState, useEffect } from 'react';
import type { EmailData, ContentBlock, ContentBlockType, SocialMediaLink, AgentStatus, MenuItem } from '../types';
import { generateEmailCopy, runAgentCrew, generateSubjectLine, generateBodyContent } from '../services/geminiService';

interface EditorProps {
  emailData: EmailData;
  setEmailData: React.Dispatch<React.SetStateAction<EmailData>>;
}

const INITIAL_AGENTS: AgentStatus[] = [
  { id: 'researcher', name: 'Researcher', role: 'Scraping & Analysis', status: 'idle', log: 'Awaiting mission...' },
  { id: 'strategist', name: 'Strategist', role: 'Marketing Strategy', status: 'idle', log: 'Awaiting mission...' },
  { id: 'copywriter', name: 'Copywriter', role: 'Persuasive Copy', status: 'idle', log: 'Awaiting mission...' },
  { id: 'designer', name: 'Layout Designer', role: 'Visual UI & Flow', status: 'idle', log: 'Awaiting mission...' },
  { id: 'architect', name: 'Architect', role: 'Final Structure', status: 'idle', log: 'Awaiting mission...' },
];

const DEFAULT_MISSION_GOAL = `# ==============================================================================
# 1. RESEARCHER TASK: The Audit
# ==============================================================================
website_analysis_task = Task(
    description="""
    Conduct a deep analysis of the client's website: {website_url}.
    
    Your goal is to find 'Operational Friction'—places where the business is likely losing leads.
    1.  **Check Lead Capture:** Is there an instant chat? Is there a booking calendar? Or just a generic "Contact Us" form?
    2.  **Check Hours:** Do they have closing times listed? (This implies they miss leads after hours).
    3.  **Check Complexity:** Do they sell complex services (e.g., roofing, legal, medical) that usually require Q&A?
    
    Compile a bulleted list of these friction points. Do not write the email; just report the raw data on where they are inefficient.
    """,
    expected_output="A brief 'Friction Report' highlighting the top 3 specific operational inefficiencies found on the website.",
    agent=researcher
)

# ==============================================================================
# 2. STRATEGIST TASK: The Angle
# ==============================================================================
positioning_task = Task(
    description="""
    Review the 'Friction Report' from the Researcher. 
    
    Your job is to bridge the gap between "Web issues" and "Lost Revenue."
    1.  Select the SINGLE biggest pain point found (e.g., "They force users to call, but users browse at night").
    2.  Formulate a 'Revenue Argument': How much money are they likely losing because of this?
    3.  Define the 'Solution Hook': How does our Custom AI Demo specifically solve this? (e.g., "Our demo answers the phone 24/7").
    
    Provide clear instructions to the Copywriter on which angle to take to be most persuasive.
    """,
    expected_output="A strategic directive outlining the 'Primary Pain Point' and the 'Revenue Argument' to be used in the email.",
    agent=strategist
)

# ==============================================================================
# 3. COPYWRITER TASK: The Draft
# ==============================================================================
email_drafting_task = Task(
    description="""
    Write a deeply personalized short cold email to the business owner based on the Strategist's directive.
    
    **Instructions:**
    1.  **No Fluff:** Start immediately with the observation. "I was on your site and noticed..."
    2.  **The Pivot:** Quickly explain how the pain point identified by the Strategist is losing them money.
    3.  **The Solution:** Introduce the CUSTOM DEMO. Do not sell "AI"; sell the outcome (e.g., "I built an agent that books appointments while you sleep").
    4.  **The Link:** Insert the demo link: {demo_link}
    5.  **The CTA:** YOU MUST include a strong call to action asking them to "Request a Detailed Proposal and Pricing Breakdown."
    
    **Tone:** Professional, direct, slightly authoritative but helpful. Avoid words like "transform," "revolutionize," or "cutting-edge."
    """,
    expected_output="A draft cold email (under 150 words) pitching the custom solution.",
    agent=copywriter
)

# ==============================================================================
# 4. ARCHITECT TASK: Final Polish & Structure
# ==============================================================================
final_review_task = Task(
    description="""
    Review the email draft from the Copywriter. Ensure it meets the final structural requirements:
    
    1.  **Check CTA:** Does it explicitly ask for a "Detailed Proposal and Pricing"? If not, rewrite the ending.
    2.  **Check Formatting:** Ensure the email looks clean. Use bolding for the Demo Link to make it pop.
    3.  **Check Logic:** Does the email reference specific details from the Researcher's findings? If it feels generic, make it more specific.
    
    Finalize the text for immediate sending.
    """,
    expected_output="The final, polished cold email ready to be sent to the client.",
    agent=architect
)`;

const Accordion: React.FC<{ title: string; icon: string; children: React.ReactNode; defaultOpen?: boolean; }> = ({ title, icon, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);

  const headerStyles: {[key: string]: string} = {
    "AI Agent Crew": "bg-slate-900 text-cyan-400 hover:bg-slate-800 border-b border-cyan-900/50",
    "AI Content Studio": "bg-purple-50 text-purple-800 hover:bg-purple-100",
    "Logo & Branding": "bg-rose-50 text-rose-800 hover:bg-rose-100",
    "Hero & Promo": "bg-amber-50 text-amber-800 hover:bg-amber-100",
    "Content Blocks": "bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  };

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-slate-200">
      <h2>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex justify-between items-center p-4 font-bold text-lg text-left transition-colors duration-200 ${headerStyles[title] || 'bg-slate-100 text-slate-800'} focus:outline-none`}
        >
          <div className="flex items-center">
            <span className="mr-3 text-xl" aria-hidden="true">{icon}</span>
            {title}
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className={`w-5 h-5 transition-transform duration-300 text-slate-500 ${isOpen ? 'rotate-180' : ''}`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </button>
      </h2>
      <div className={`transition-[grid-template-rows] duration-300 ease-in-out grid ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
           <div className={`p-4 border-t border-slate-200 ${title === 'AI Agent Crew' ? 'bg-slate-950 text-slate-300' : ''}`}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Reusable UI Components ---

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Input: React.FC<InputProps> = ({ label, className, ...props }) => (
  <div className="w-full">
    <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
    <input
      className={`w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${className || ''}`}
      {...props}
    />
  </div>
);

const DarkInput: React.FC<InputProps> = ({ label, className, ...props }) => (
  <div className="w-full">
    <label className="block text-xs font-bold text-cyan-500 uppercase tracking-widest mb-1">{label}</label>
    <input
      className={`w-full p-2 bg-slate-900 border border-slate-800 rounded-md text-cyan-50 focus:ring-cyan-500 focus:border-cyan-500 placeholder-slate-700 ${className || ''}`}
      {...props}
    />
  </div>
);

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

const TextArea: React.FC<TextAreaProps> = ({ label, className, ...props }) => (
  <div className="w-full">
    {label && <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>}
    <textarea
      className={`w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 ${className || ''}`}
      {...props}
    />
  </div>
);

const DarkTextArea: React.FC<TextAreaProps> = ({ label, className, ...props }) => (
  <div className="w-full">
    {label && <label className="block text-xs font-bold text-cyan-500 uppercase tracking-widest mb-1">{label}</label>}
    <textarea
      className={`w-full p-2 bg-slate-900 border border-slate-800 rounded-md text-cyan-50 focus:ring-cyan-500 focus:border-cyan-500 placeholder-slate-700 resize-none ${className || ''}`}
      {...props}
    />
  </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
}

const Select: React.FC<SelectProps> = ({ label, children, className, ...props }) => (
  <div className="w-full">
    <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
    <select
      className={`w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white ${className || ''}`}
      {...props}
    >
      {children}
    </select>
  </div>
);

interface ColorInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const ColorInput: React.FC<ColorInputProps> = ({ label, value, onChange, name }) => (
  <div className="flex items-center justify-between">
    <label className="text-sm font-medium text-slate-700">{label}</label>
    <div className="flex items-center space-x-2">
      <input
        type="color"
        name={name}
        value={(value as string) || '#ffffff'}
        onChange={onChange}
        className="h-8 w-8 rounded cursor-pointer border border-slate-300 p-0 overflow-hidden"
      />
      <input
        type="text"
        name={name}
        value={(value as string) || ''}
        onChange={onChange}
        placeholder="Default"
        className="w-24 p-1 text-sm border border-slate-300 rounded uppercase"
      />
    </div>
  </div>
);

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

const IconButton: React.FC<IconButtonProps> = ({ children, className, disabled, ...props }) => (
  <button
    type="button"
    className={`p-1 rounded hover:bg-slate-200 transition-colors ${disabled ? 'opacity-30 cursor-not-allowed' : 'text-slate-600'} ${className || ''}`}
    disabled={disabled}
    {...props}
  >
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      {children}
    </svg>
  </button>
);

const Editor: React.FC<EditorProps> = ({ emailData, setEmailData }) => {
  const [agents, setAgents] = useState<AgentStatus[]>(INITIAL_AGENTS);
  const [isCrewRunning, setIsCrewRunning] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [missionGoal, setMissionGoal] = useState(DEFAULT_MISSION_GOAL);
  const [crewError, setCrewError] = useState<string | null>(null);

  const [subjectPrompt, setSubjectPrompt] = useState('');
  const [subjectUrl, setSubjectUrl] = useState('');
  const [isGeneratingSubjects, setIsGeneratingSubjects] = useState(false);
  const [generatedSubjects, setGeneratedSubjects] = useState<string[]>([]);

  const [bodyPrompt, setBodyPrompt] = useState('');
  const [bodyUrl, setBodyUrl] = useState('');
  const [isGeneratingBody, setIsGeneratingBody] = useState(false);

  const updateAgent = (id: string, updates: Partial<AgentStatus>) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  };

  const launchCrew = async () => {
    if (!websiteUrl) {
      setCrewError('Target URL required for Mission Control.');
      return;
    }
    setCrewError(null);
    setIsCrewRunning(true);
    setAgents(INITIAL_AGENTS.map(a => ({ ...a, status: 'idle', log: 'Preparing...' })));

    try {
      updateAgent('researcher', { status: 'analyzing', log: `Scraping ${websiteUrl} for brand assets...` });
      await new Promise(r => setTimeout(r, 1200));
      updateAgent('researcher', { status: 'complete', log: 'Found: Brand colors, Company Name, USP.' });

      updateAgent('strategist', { status: 'analyzing', log: 'Identifying target audience pain points...' });
      await new Promise(r => setTimeout(r, 1200));
      updateAgent('strategist', { status: 'complete', log: 'Strategy: High-authority social proof focus.' });

      updateAgent('copywriter', { status: 'writing', log: 'Drafting human-centric persuasive narrative...' });
      await new Promise(r => setTimeout(r, 1500));
      updateAgent('copywriter', { status: 'complete', log: 'Copy finalized: Empathetic, punchy, and clear.' });

      updateAgent('designer', { status: 'analyzing', log: 'Applying card-based layouts and Z-pattern flow...' });
      await new Promise(r => setTimeout(r, 1500));
      updateAgent('designer', { status: 'complete', log: 'UI Polish: Applied block backgrounds and CTAs.' });

      updateAgent('architect', { status: 'writing', log: 'Synthesizing final React-HTML JSON structure...' });
      const crewResult = await runAgentCrew(websiteUrl, missionGoal);
      
      setEmailData(prev => ({
        ...prev,
        ...crewResult,
        branding: { ...prev.branding, ...crewResult.branding },
        contentBlocks: crewResult.contentBlocks.map((b, i) => ({ ...b, id: `crew-${i}-${Date.now()}` })) as ContentBlock[]
      }));
      updateAgent('architect', { status: 'complete', log: 'Email successfully deployed to live preview.' });
    } catch (err) {
      setCrewError(err instanceof Error ? err.message : 'Mission aborted: Crew error.');
      setAgents(prev => prev.map(a => a.status === 'analyzing' || a.status === 'writing' ? { ...a, status: 'error', log: 'Failed.' } : a));
    } finally {
      setIsCrewRunning(false);
    }
  };

  const handleSubjectChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmailData(prev => ({ ...prev, subject: e.target.value }));
  };

  const handleGenerateSubjects = async () => {
    if (!subjectPrompt) return;
    setIsGeneratingSubjects(true);
    try {
        const subjects = await generateSubjectLine(subjectPrompt, subjectUrl);
        setGeneratedSubjects(subjects);
    } catch (error) {
        console.error('Subject generation failed.');
    } finally {
        setIsGeneratingSubjects(false);
    }
  };

  const handleSelectSubject = (subject: string) => {
      setEmailData(prev => ({ ...prev, subject }));
      setGeneratedSubjects([]);
  };

  const handleGenerateBody = async () => {
      if (!bodyPrompt) return;
      if (!window.confirm("Overwrite content?")) return;
      setIsGeneratingBody(true);
      try {
          const newBlocks = await generateBodyContent(bodyPrompt, bodyUrl);
          setEmailData(prev => ({
              ...prev,
              contentBlocks: newBlocks.map((block, index) => ({
                  ...block,
                  id: `${block.type || 'block'}-${Date.now()}-${index}`
              })) as ContentBlock[]
          }));
      } catch (error) {
          console.error('Body generation failed.');
      } finally {
          setIsGeneratingBody(false);
      }
  };

  const handleBrandingChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = e.target as HTMLInputElement;
    const { name, type } = target;
    const finalValue = type === 'checkbox' ? (target as any).checked : type === 'number' ? parseInt(target.value, 10) : target.value;
    setEmailData(prev => ({ ...prev, branding: { ...prev.branding, [name]: finalValue } }));
  };

  const handleMenuItemChange = (index: number, field: keyof MenuItem, value: string) => {
    const newItems = [...emailData.branding.menuItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setEmailData(prev => ({ ...prev, branding: { ...prev.branding, menuItems: newItems } }));
  };

  const addMenuItem = () => {
    const newItem: MenuItem = { id: `menu-${Date.now()}`, text: 'New Link', url: '#' };
    setEmailData(prev => ({ ...prev, branding: { ...prev.branding, menuItems: [...prev.branding.menuItems, newItem] } }));
  };

  const removeMenuItem = (index: number) => {
    const newItems = emailData.branding.menuItems.filter((_, i) => i !== index);
    setEmailData(prev => ({ ...prev, branding: { ...prev.branding, menuItems: newItems } }));
  };

  const handleBlockChange = (id: string, field: keyof ContentBlock, value: string | number) => {
    setEmailData(prev => ({
      ...prev,
      contentBlocks: prev.contentBlocks.map(block =>
        block.id === id ? { ...block, [field]: value } : block
      )
    }));
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const newBlocks = [...emailData.contentBlocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newBlocks.length) return;
    [newBlocks[index], newBlocks[targetIndex]] = [newBlocks[targetIndex], newBlocks[index]];
    setEmailData(prev => ({ ...prev, contentBlocks: newBlocks }));
  };

  const addBlock = (type: ContentBlockType) => {
    const newBlock: ContentBlock = {
      id: Date.now().toString(),
      type,
      content: type === 'button' ? 'Click Me' : type === 'text' ? 'New text block' : '',
      url: type === 'image' ? 'https://picsum.photos/600/350' : '#',
      height: 20,
    };
    setEmailData(prev => ({ ...prev, contentBlocks: [...prev.contentBlocks, newBlock] }));
  };

  const { branding } = emailData;

  return (
    <div className="w-full lg:w-1/3 xl:w-1/4 bg-slate-100 shadow-lg overflow-y-auto p-2 space-y-2">
      <Accordion title="AI Agent Crew" icon="🚀" defaultOpen={true}>
        <div className="space-y-4">
          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 shadow-inner">
            <DarkInput 
              label="Target Website URL" 
              placeholder="https://client-website.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
            <div className="mt-3">
              <DarkTextArea 
                label="Mission Goal" 
                rows={10}
                value={missionGoal}
                onChange={(e) => setMissionGoal(e.target.value)}
              />
            </div>
            <button
              onClick={launchCrew}
              disabled={isCrewRunning}
              className="w-full mt-4 flex items-center justify-center font-bold p-3 bg-cyan-600 hover:bg-cyan-500 text-slate-950 rounded-md transition shadow-[0_0_20px_rgba(8,145,178,0.4)] disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {isCrewRunning ? (
                <span className="flex items-center">
                  <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  CREW ANALYZING...
                </span>
              ) : (
                <span className="flex items-center">
                   🚀 <span className="ml-2 group-hover:tracking-widest transition-all text-xs text-slate-950">LAUNCH MISSION</span>
                </span>
              )}
            </button>
            {crewError && <p className="text-xs text-red-400 mt-2 text-center font-mono">{crewError}</p>}
          </div>

          <div className="space-y-1">
            {agents.map(agent => (
              <div key={agent.id} className="flex flex-col p-1.5 bg-slate-900/80 border border-slate-800 rounded backdrop-blur-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase">{agent.name}</span>
                  <span className={`text-[8px] px-1 rounded-sm uppercase font-black transition-all ${
                    agent.status === 'complete' ? 'bg-green-500/10 text-green-400' : 
                    agent.status === 'analyzing' || agent.status === 'writing' ? 'bg-cyan-500/10 text-cyan-400 animate-pulse' : 
                    agent.status === 'error' ? 'bg-red-500/10 text-red-400' : 'bg-slate-800/50 text-slate-600'
                  }`}>
                    {agent.status}
                  </span>
                </div>
                <p className="text-[9px] text-slate-400 mt-1 italic font-mono truncate">{agent.log}</p>
              </div>
            ))}
          </div>
        </div>
      </Accordion>

      <Accordion title="AI Content Studio" icon="🤖">
        <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border">
                <h3 className="text-sm font-bold text-slate-600 mb-2">Subject Lines</h3>
                <TextArea value={subjectPrompt} onChange={(e) => setSubjectPrompt(e.target.value)} rows={2} placeholder="Subject instructions..." />
                <button onClick={handleGenerateSubjects} disabled={isGeneratingSubjects} className="w-full mt-2 p-1.5 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition">
                    Generate
                </button>
                {generatedSubjects.map((subject, i) => (
                    <button key={i} onClick={() => handleSelectSubject(subject)} className="w-full text-left p-1.5 mt-1 text-[11px] bg-white rounded border border-slate-200 hover:bg-purple-50 transition truncate">
                        {subject}
                    </button>
                ))}
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border">
                <h3 className="text-sm font-bold text-slate-600 mb-2">Body Generator</h3>
                <TextArea value={bodyPrompt} onChange={(e) => setBodyPrompt(e.target.value)} rows={2} placeholder="Body instructions..." />
                <button onClick={handleGenerateBody} disabled={isGeneratingBody} className="w-full mt-2 p-1.5 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition">
                    Generate Content
                </button>
            </div>
        </div>
      </Accordion>

      <Accordion title="Logo & Branding" icon="🎨">
        <div className="space-y-4">
          <Input label="Email Subject" name="subject" value={emailData.subject} onChange={handleSubjectChange} />
          <Input label="Company Name" name="companyName" value={branding.companyName} onChange={handleBrandingChange} />
          
          <div className="pt-2 border-t">
            <div className="grid grid-cols-2 gap-2">
                <Select label="Logo Type" name="logoType" value={branding.logoType} onChange={handleBrandingChange}>
                    <option value="text">Text Logo</option>
                    <option value="image">Image Logo</option>
                </Select>
                <Select label="Alignment" name="headerAlignment" value={branding.headerAlignment} onChange={handleBrandingChange}>
                    <option value="left">Left Column</option>
                    <option value="center">Centered</option>
                </Select>
            </div>
            {branding.logoType === 'image' ? (
              <div className="mt-2 space-y-2">
                <Input label="Logo URL" name="logoUrl" value={branding.logoUrl} onChange={handleBrandingChange} />
                <Input label="Logo Width (px)" name="logoImageWidth" type="number" value={branding.logoImageWidth} onChange={handleBrandingChange} />
              </div>
            ) : (
              <div className="mt-2 space-y-2">
                <Input label="Logo Text" name="logoText" value={branding.logoText} onChange={handleBrandingChange} />
                <div className="grid grid-cols-2 gap-2">
                  <Input label="Font Size" name="logoFontSize" type="number" value={branding.logoFontSize} onChange={handleBrandingChange} />
                  <Select label="Weight" name="logoFontWeight" value={branding.logoFontWeight} onChange={handleBrandingChange}>
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                  </Select>
                </div>
                <ColorInput label="Logo Color" name="logoColor" value={branding.logoColor} onChange={handleBrandingChange} />
              </div>
            )}
          </div>

          <div className="pt-2 border-t">
            <label className="block text-sm font-medium text-slate-700 mb-2">Navigation Menu</label>
            <div className="space-y-2">
                {branding.menuItems.map((item, idx) => (
                    <div key={item.id} className="flex items-center space-x-2 bg-slate-50 p-2 rounded border">
                        <div className="flex-1 space-y-1">
                            <input 
                                className="w-full text-[10px] p-1 border rounded"
                                placeholder="Label"
                                value={item.text}
                                onChange={(e) => handleMenuItemChange(idx, 'text', e.target.value)}
                            />
                            <input 
                                className="w-full text-[10px] p-1 border rounded"
                                placeholder="URL"
                                value={item.url}
                                onChange={(e) => handleMenuItemChange(idx, 'url', e.target.value)}
                            />
                        </div>
                        <button onClick={() => removeMenuItem(idx)} className="text-slate-300 hover:text-red-500 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                ))}
                <button 
                    onClick={addMenuItem}
                    className="w-full py-1 text-[10px] font-bold text-indigo-600 border border-dashed border-indigo-200 rounded hover:bg-indigo-50 transition"
                >
                    + ADD MENU LINK
                </button>
            </div>
          </div>

          <div className="pt-2 border-t space-y-2">
            <ColorInput label="Primary Accent" name="primaryColor" value={branding.primaryColor} onChange={handleBrandingChange} />
            <ColorInput label="Menu Text" name="menuTextColor" value={branding.menuTextColor} onChange={handleBrandingChange} />
            <ColorInput label="Main Background" name="backgroundColor" value={branding.backgroundColor} onChange={handleBrandingChange} />
            <ColorInput label="Header Background" name="headerBackgroundColor" value={branding.headerBackgroundColor} onChange={handleBrandingChange} />
          </div>

          <div className="pt-2 border-t flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">Design Bar</label>
            <input type="checkbox" name="designBarEnabled" checked={branding.designBarEnabled} onChange={handleBrandingChange} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded" />
          </div>
          {branding.designBarEnabled && (
            <div className="space-y-2 pl-4 border-l-2 border-slate-200">
               <ColorInput label="Color 1" name="designBarColor1" value={branding.designBarColor1} onChange={handleBrandingChange} />
               <ColorInput label="Color 2" name="designBarColor2" value={branding.designBarColor2} onChange={handleBrandingChange} />
               <ColorInput label="Color 3" name="designBarColor3" value={branding.designBarColor3} onChange={handleBrandingChange} />
               <Input label="Height" name="designBarHeight" type="number" value={branding.designBarHeight} onChange={handleBrandingChange} />
            </div>
          )}
        </div>
      </Accordion>

      <Accordion title="Hero & Promo" icon="🖼️">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">Enable Banner</label>
            <input type="checkbox" name="bannerEnabled" checked={branding.bannerEnabled} onChange={handleBrandingChange} className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded" />
          </div>
          
          {branding.bannerEnabled && (
            <div className="space-y-3 pl-4 border-l-2 border-slate-200">
              <Input label="Banner Image URL" name="bannerUrl" value={branding.bannerUrl} onChange={handleBrandingChange} />
              <Input label="Banner Alt Text" name="bannerAltText" value={branding.bannerAltText} onChange={handleBrandingChange} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Height (px)" name="bannerHeight" type="number" value={branding.bannerHeight} onChange={handleBrandingChange} />
                <Input label="Banner Link" name="bannerLink" value={branding.bannerLink} onChange={handleBrandingChange} />
              </div>

              <div className="pt-2 border-t">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Left Overlay</label>
                  <input type="checkbox" name="bannerOverlayEnabled" checked={branding.bannerOverlayEnabled} onChange={handleBrandingChange} />
                </div>
                {branding.bannerOverlayEnabled && (
                  <div className="space-y-2">
                    <Input label="Title" name="bannerOverlayTitle" value={branding.bannerOverlayTitle} onChange={handleBrandingChange} />
                    <TextArea label="Description" name="bannerOverlayDescription" value={branding.bannerOverlayDescription} onChange={handleBrandingChange} rows={2} />
                    <Input label="Button Text" name="bannerOverlayButtonText" value={branding.bannerOverlayButtonText} onChange={handleBrandingChange} />
                  </div>
                )}
              </div>

              <div className="pt-2 border-t">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Right Overlay</label>
                  <input type="checkbox" name="bannerOverlayRightEnabled" checked={branding.bannerOverlayRightEnabled} onChange={handleBrandingChange} />
                </div>
                {branding.bannerOverlayRightEnabled && (
                  <div className="space-y-2">
                    <Input label="Title" name="bannerOverlayRightTitle" value={branding.bannerOverlayRightTitle} onChange={handleBrandingChange} />
                    <TextArea label="Description" name="bannerOverlayRightDescription" value={branding.bannerOverlayRightDescription} onChange={handleBrandingChange} rows={2} />
                    <Input label="Button Text" name="bannerOverlayRightButtonText" value={branding.bannerOverlayRightButtonText} onChange={handleBrandingChange} />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 border-t">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700">Promo Strip</label>
              <input type="checkbox" name="promoStripEnabled" checked={branding.promoStripEnabled} onChange={handleBrandingChange} />
            </div>
            {branding.promoStripEnabled && (
              <div className="space-y-2 pl-4 border-l-2 border-slate-200">
                <Input label="Title" name="promoStripTitle" value={branding.promoStripTitle} onChange={handleBrandingChange} />
                <TextArea label="Description" name="promoStripDescription" value={branding.promoStripDescription} onChange={handleBrandingChange} rows={1} />
                <ColorInput label="Background" name="promoStripBackgroundColor" value={branding.promoStripBackgroundColor} onChange={handleBrandingChange} />
                <ColorInput label="Text Color" name="promoStripTextColor" value={branding.promoStripTextColor} onChange={handleBrandingChange} />
                <div className="grid grid-cols-2 gap-2">
                  <Input label="Button Text" name="promoStripButtonText" value={branding.promoStripButtonText} onChange={handleBrandingChange} />
                  <Input label="Button URL" name="promoStripButtonUrl" value={branding.promoStripButtonUrl} onChange={handleBrandingChange} />
                </div>
              </div>
            )}
          </div>
        </div>
      </Accordion>

      <Accordion title="Content Blocks" icon="🧱">
        <div className="space-y-4">
          {emailData.contentBlocks.map((block, index) => (
            <div key={block.id} className="bg-slate-50 p-4 rounded-lg border">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-slate-700 capitalize">{block.type} Block</h3>
                <div className="flex items-center space-x-1">
                  <IconButton onClick={() => moveBlock(index, 'up')} disabled={index === 0}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                  </IconButton>
                  <IconButton onClick={() => moveBlock(index, 'down')} disabled={index === emailData.contentBlocks.length - 1}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </IconButton>
                </div>
              </div>
              {block.type === 'text' && (
                <>
                  <TextArea value={block.content} onChange={(e) => handleBlockChange(block.id, 'content', e.target.value)} rows={4} />
                  <ColorInput label="Block Background" value={block.backgroundColor} onChange={(e) => handleBlockChange(block.id, 'backgroundColor', e.target.value)} />
                   <div className="grid grid-cols-2 gap-2 mt-2">
                    <Input label="CTA Text" value={block.ctaText || ''} onChange={(e) => handleBlockChange(block.id, 'ctaText', e.target.value)} />
                    <Input label="CTA URL" value={block.ctaUrl || ''} onChange={(e) => handleBlockChange(block.id, 'ctaUrl', e.target.value)} />
                  </div>
                </>
              )}
              {block.type === 'button' && (
                <div className="space-y-2">
                  <Input label="Text" value={block.content} onChange={(e) => handleBlockChange(block.id, 'content', e.target.value)} />
                  <Input label="URL" value={block.url || ''} onChange={(e) => handleBlockChange(block.id, 'url', e.target.value)} />
                  <ColorInput label="Button Color" value={block.color} onChange={(e) => handleBlockChange(block.id, 'color', e.target.value)} />
                </div>
              )}
              {block.type === 'spacer' && (
                  <Input label="Height (px)" type="number" value={block.height} onChange={(e) => handleBlockChange(block.id, 'height', parseInt(e.target.value))} />
              )}
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => addBlock('text')} className="p-2 border-2 border-dashed rounded text-sm font-bold text-slate-400 hover:border-indigo-400 hover:text-indigo-400">+ Text</button>
            <button onClick={() => addBlock('button')} className="p-2 border-2 border-dashed rounded text-sm font-bold text-slate-400 hover:border-indigo-400 hover:text-indigo-400">+ Button</button>
            <button onClick={() => addBlock('spacer')} className="p-2 border-2 border-dashed rounded text-sm font-bold text-slate-400 hover:border-indigo-400 hover:text-indigo-400">+ Spacer</button>
          </div>
        </div>
      </Accordion>
    </div>
  );
};

export default Editor;
