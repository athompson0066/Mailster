
export interface MenuItem {
  id: string;
  text: string;
  url: string;
}

export interface SocialMediaLink {
  id: string;
  platform: 'Facebook' | 'Twitter' | 'Instagram' | 'LinkedIn' | 'YouTube' | 'Website' | 'Email' | 'TikTok';
  url: string;
  color: string;
}

export interface Branding {
  logoType: 'image' | 'text';
  logoUrl: string;
  logoImageWidth: number;
  logoText: string;
  logoFontFamily: string;
  logoFontSize: number;
  logoFontWeight: 'normal' | 'bold';
  logoColor: string;
  companyName: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  headerBackgroundColor: string;
  menuTextColor: string;
  headerAlignment: 'left' | 'center';
  footerText: string;
  footerBackgroundColor: string;
  footerTextColor: string;
  menuItems: MenuItem[];
  socialMediaLinks: SocialMediaLink[];
  designBarEnabled: boolean;
  designBarColor1: string;
  designBarColor2: string;
  designBarColor3?: string;
  designBarHeight: number;
  bannerEnabled: boolean;
  bannerUrl: string;
  bannerAltText: string;
  bannerLink?: string;
  bannerHeight?: number;
  bannerOverlayEnabled?: boolean;
  bannerOverlayTitle?: string;
  bannerOverlayDescription?: string;
  bannerOverlayWidth?: number;
  bannerOverlayTitleFont?: string;
  bannerOverlayTitleColor?: string;
  bannerOverlayDescriptionFont?: string;
  bannerOverlayDescriptionColor?: string;
  bannerOverlayButtonText?: string; 
  bannerOverlayButtonColor?: string;
  bannerOverlayButtonTextColor?: string;
  bannerOverlayRightEnabled?: boolean;
  bannerOverlayRightTitle?: string;
  bannerOverlayRightDescription?: string;
  bannerOverlayRightWidth?: number;
  bannerOverlayRightTitleFont?: string;
  bannerOverlayRightTitleColor?: string;
  bannerOverlayRightDescriptionFont?: string;
  bannerOverlayRightDescriptionColor?: string;
  bannerOverlayRightButtonText?: string;
  bannerOverlayRightButtonUrl?: string;
  bannerOverlayRightButtonColor?: string;
  bannerOverlayRightButtonTextColor?: string;
  promoStripEnabled?: boolean;
  promoStripTitle?: string;
  promoStripDescription?: string;
  promoStripBackgroundColor?: string;
  promoStripTextColor?: string;
  promoStripHeight?: number;
  promoStripFontFamily?: string;
  promoStripAlignment?: 'left' | 'center';
  promoStripButtonText?: string;
  promoStripButtonUrl?: string;
  promoStripButtonColor?: string;
  promoStripButtonTextColor?: string;
}

export type ContentBlockType = 'text' | 'image' | 'button' | 'spacer';

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  content: string; 
  url?: string; 
  height?: number; 
  color?: string; 
  backgroundColor?: string; 
  ctaText?: string;
  ctaUrl?: string;
  ctaColor?: string;
}

export interface EmailData {
  subject: string;
  branding: Branding;
  contentBlocks: ContentBlock[];
}

export interface Template {
  id: number;
  name: string;
  category: string;
  data: EmailData;
}

export interface AgentStatus {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'analyzing' | 'writing' | 'complete' | 'error';
  log: string;
}

// Campaign Management Types
export interface Recipient {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  tags?: string[];
  timezone?: string;
  metadata?: Record<string, string>;
  lastActivity?: string;
}

export interface Segment {
  id: string;
  name: string;
  tags: string[];
  criteria?: string;
}

export interface Automation {
  id: string;
  name: string;
  trigger: 'welcome' | 'birthday' | 'tag_added' | 'abandoned_cart';
  status: 'active' | 'paused' | 'draft';
  templateId?: number;
  templateData: EmailData;
  delayDays?: number;
}

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  fromName: string;
  fromEmail: string;
  templateData: EmailData;
  recipients: Recipient[];
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
  sentAt?: string;
  scheduledAt?: string;
  timezoneSending?: boolean; 
  tags?: string[];
  stats: CampaignStats;
  automationType?: 'one-off' | 'welcome' | 'drip';
}

export interface CampaignStats {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  failed: number;
}

export interface EmailQualityReport {
  score: number;
  issues: string[];
  recommendations: string[];
}
