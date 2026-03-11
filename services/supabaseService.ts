
import { supabase } from './supabaseClient';
import type { EmailData, Template, Campaign } from '../types';

const groupTemplatesByCategory = (templates: Template[]): Record<string, Template[]> => {
    return templates.reduce((acc, template) => {
        const { category } = template;
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(template);
        return acc;
    }, {} as Record<string, Template[]>);
};

export const fetchTemplates = async (): Promise<Record<string, Template[]>> => {
    if (!supabase) return {};
    
    const { data, error } = await supabase
        .from('templates')
        .select('id, name, category, data')
        .order('category', { ascending: true })
        .order('name', { ascending: true });

    if (error) {
        console.error('Error fetching templates:', error);
        throw error;
    }
    
    return groupTemplatesByCategory(data as Template[]);
};

export const saveTemplate = async (details: { name: string, category: string, data: EmailData }): Promise<void> => {
    if (!supabase) {
        console.warn("Supabase not configured. Cannot save template.");
        return;
    }

    const { name, category, data } = details;
    const { error } = await supabase
        .from('templates')
        .upsert({ name, category, data }, { onConflict: 'name,category' });

    if (error) {
        console.error('Error saving template:', error);
        throw error;
    }
};

export const deleteTemplate = async (id: number): Promise<void> => {
     if (!supabase) {
        console.warn("Supabase not configured. Cannot delete template.");
        return;
    }
    
    const { error } = await supabase
        .from('templates')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting template:', error);
        throw error;
    }
};

// Campaign Persistence
export const fetchCampaigns = async (): Promise<Campaign[]> => {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching campaigns:', error);
    return [];
  }
  return data as Campaign[];
};

export const saveCampaign = async (campaign: Campaign): Promise<void> => {
  if (!supabase) return;
  const { error } = await supabase
    .from('campaigns')
    .upsert(campaign);

  if (error) {
    console.error('Error saving campaign:', error);
    throw error;
  }
};
