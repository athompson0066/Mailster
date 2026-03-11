
import { useCallback } from 'react';
import type { EmailData, ContentBlock, Recipient } from '../types';

const FONT_FAMILY_SANS = 'Arial, \'Helvetica Neue\', Helvetica, sans-serif';

const SOCIAL_ICON_URLS: { [key: string]: string } = {
    Facebook: 'https://cdn-icons-png.flaticon.com/128/5968/5968764.png',
    Twitter: 'https://cdn-icons-png.flaticon.com/128/5969/5969020.png',
    Instagram: 'https://cdn-icons-png.flaticon.com/128/2111/2111463.png',
    LinkedIn: 'https://cdn-icons-png.flaticon.com/128/4494/4494497.png',
    YouTube: 'https://cdn-icons-png.flaticon.com/128/1384/1384060.png',
    TikTok: 'https://cdn-icons-png.flaticon.com/512/4782/4782345.png',
    Website: 'https://cdn-icons-png.flaticon.com/128/10453/10453141.png',
    Email: 'https://cdn-icons-png.flaticon.com/128/15781/15781923.png',
};

const replacePersonalizationTags = (text: string, recipient?: Recipient): string => {
  if (!recipient) return text;
  let result = text;
  result = result.replace(/\{\{first_name\}\}/gi, recipient.firstName || 'there');
  result = result.replace(/\{\{last_name\}\}/gi, recipient.lastName || '');
  result = result.replace(/\{\{email\}\}/gi, recipient.email);
  result = result.replace(/\{\{name\}\}/gi, recipient.firstName ? `${recipient.firstName} ${recipient.lastName || ''}`.trim() : 'there');
  
  // Custom metadata tags
  if (recipient.metadata) {
    Object.entries(recipient.metadata).forEach(([key, val]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
      result = result.replace(regex, val);
    });
  }
  return result;
};

const parseInlineFormatting = (text: string): string => {
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: inherit; text-decoration: underline;">$1</a>');
    return formatted;
};

const parseTextWithLists = (text: string, recipient?: Recipient): string => {
    const personalizedText = replacePersonalizationTags(text, recipient);
    const lines = personalizedText.split('\n');
    let html = '';
    let inList = false;
    let paragraphBuffer: string[] = [];

    const flushParagraph = () => {
        if (paragraphBuffer.length > 0) {
            html += `<p style="margin: 0 0 1em 0;">${parseInlineFormatting(paragraphBuffer.join('<br />'))}</p>`;
            paragraphBuffer = [];
        }
    };

    lines.forEach((line) => {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
            flushParagraph();
            if (!inList) {
                html += `<ul style="margin: 1em 0; padding-left: 25px; text-align: left;">`;
                inList = true;
            }
            html += `<li style="margin-bottom: 0.5em; padding-left: 5px;">${parseInlineFormatting(trimmedLine.substring(2))}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            paragraphBuffer.push(line);
        }
    });

    flushParagraph();
    if (inList) html += '</ul>';
    
    const lastTagMatch = html.match(/<\/(p|ul)>$/);
    if (lastTagMatch) {
        const lastTag = lastTagMatch[1];
        const lastIndex = html.lastIndexOf(`<${lastTag} style="`);
        if (lastIndex > -1) {
            if (lastTag === 'p') {
                html = html.substring(0, lastIndex) + html.substring(lastIndex).replace('margin: 0 0 1em 0;', 'margin: 0;');
            } else {
                html = html.substring(0, lastIndex) + html.substring(lastIndex).replace('margin: 1em 0;', 'margin: 0;');
            }
        }
    }
    return html;
};

const generateBlockHtml = (block: ContentBlock, branding: EmailData['branding'], recipient?: Recipient): string => {
  const { primaryColor, textColor } = branding;
  const bgColorStyle = block.backgroundColor ? `background-color: ${block.backgroundColor};` : '';
  const bgColorAttr = block.backgroundColor ? `bgcolor="${block.backgroundColor}"` : '';
  const paddingStyle = block.backgroundColor ? 'padding: 20px 25px;' : 'padding: 10px 25px;';

  switch (block.type) {
    case 'text':
      const ctaButtonColorForText = block.ctaColor || primaryColor;
      const buttonHtml = block.ctaText ? `
        <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 20px auto 0 auto;">
          <tr>
            <td align="center" bgcolor="${ctaButtonColorForText}" role="presentation" style="border:none;border-radius:5px;cursor:auto;mso-padding-alt:15px 25px;background:${ctaButtonColorForText};" valign="middle">
              <a href="${replacePersonalizationTags(block.ctaUrl || '#', recipient)}" style="display:inline-block;background:${ctaButtonColorForText};color:#ffffff;font-family:${FONT_FAMILY_SANS};font-size:16px;line-height:120%;margin:0;text-decoration:none;text-transform:none;padding:15px 25px;mso-padding-alt:0px;border-radius:5px;" target="_blank">
                ${replacePersonalizationTags(block.ctaText, recipient)}
              </a>
            </td>
          </tr>
        </table>
      ` : '';
      const contentHtml = parseTextWithLists(block.content, recipient);
      return `<tr><td ${bgColorAttr} style="${paddingStyle} font-family: ${FONT_FAMILY_SANS}; font-size: 16px; line-height: 1.5; color: ${textColor}; ${bgColorStyle}">${contentHtml}${buttonHtml}</td></tr>`;
    case 'image':
      return `<tr><td style="padding: 0;"><img src="${block.url || 'https://picsum.photos/600/350'}" alt="${block.content}" width="600" style="width: 100%; max-width: 600px; height: auto; display: block;" class="responsive-image"></td></tr>`;
    case 'button':
      const buttonColor = block.color || primaryColor;
      return `<tr><td align="center" ${bgColorAttr} style="padding: 20px 25px; ${bgColorStyle}"><table border="0" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:separate;line-height:100%;"><tr><td align="center" bgcolor="${buttonColor}" role="presentation" style="border:none;border-radius:5px;cursor:auto;mso-padding-alt:15px 25px;background:${buttonColor};" valign="middle"><a href="${replacePersonalizationTags(block.url || '#', recipient)}" style="display:inline-block;background:${buttonColor};color:#ffffff;font-family:${FONT_FAMILY_SANS};font-size:16px;line-height:120%;margin:0;text-decoration:none;text-transform:none;padding:15px 25px;mso-padding-alt:0px;border-radius:5px;" target="_blank">${replacePersonalizationTags(block.content, recipient)}</a></td></tr></table></td></tr>`;
    case 'spacer':
        return `<tr><td ${bgColorAttr} style="height: ${block.height || 20}px; line-height: ${block.height || 20}px; font-size: ${block.height || 20}px; ${bgColorStyle}">&nbsp;</td></tr>`;
    default:
      return '';
  }
};

const generateHeaderHtml = (branding: EmailData['branding'], menuItemsHtml: string): string => {
    const { logoType, logoUrl, logoText, logoFontFamily, logoFontSize, logoFontWeight, logoColor, companyName, headerAlignment, headerBackgroundColor, logoImageWidth } = branding;
    let logoHtml: string;
    if (logoType === 'text') {
        logoHtml = `<div class="header-logo-text" style="font-family: ${logoFontFamily}; font-size: ${logoFontSize}px; font-weight: ${logoFontWeight}; color: ${logoColor}; line-height: 1.2;">${logoText}</div>`;
    } else {
        const width = logoImageWidth || 140;
        const imageStyle = headerAlignment === 'center' ? `display: block; max-width: ${width}px; margin: 0 auto;` : `display: block; max-width: ${width}px;`;
        logoHtml = `<img src="${logoUrl}" alt="${companyName} Logo" width="${width}" style="${imageStyle}" class="header-logo">`;
    }
    const logoContent = `<div class="header-logo-wrapper">${logoHtml}</div>`;
    const menuContent = `<div class="header-menu-wrapper">${menuItemsHtml}</div>`;
    if (headerAlignment === 'center') {
        return `<tr><td align="center" class="header-container-td" style="padding: 30px 25px; background-color: ${headerBackgroundColor}; border-bottom: 1px solid #E5E7EB;"><table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 0 auto; width: 100%; max-width: 600px;"><tr><td align="center" class="header-column header-logo-container" style="padding-bottom: 15px;">${logoContent}</td></tr><tr><td align="center" class="header-column header-menu-container" style="padding-top: 5px; font-family: ${FONT_FAMILY_SANS}; font-size: 14px;">${menuContent}</td></tr></table></td></tr>`;
    }
    return `<tr><td class="header-container-td" style="padding: 30px 25px; background-color: ${headerBackgroundColor}; border-bottom: 1px solid #E5E7EB;"><table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation"><tr><td align="left" valign="middle" class="header-column header-logo-container">${logoContent}</td><td align="right" valign="middle" class="header-column header-menu-container" style="font-family: ${FONT_FAMILY_SANS}; font-size: 14px;">${menuContent}</td></tr></table></td></tr>`;
};

const generateDesignBarHtml = (branding: EmailData['branding']): string => {
    if (!branding.designBarEnabled || !branding.designBarHeight) return '';
    const { designBarColor1, designBarColor2, designBarColor3, designBarHeight } = branding;
    const color3 = designBarColor3 || '#E5E7EB';
    return `<tr><td width="100%" style="padding: 0; line-height: 0; font-size: 0; width: 100%;"><table class="design-bar-table" border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation" style="width: 100%; min-width: 100%; table-layout: fixed;"><tr><td width="50%" bgcolor="${designBarColor1}" style="width: 50%; background-color: ${designBarColor1}; height: ${designBarHeight}px; line-height: ${designBarHeight}px; font-size: 1px;">&nbsp;</td><td width="30%" bgcolor="${designBarColor2}" style="width: 30%; background-color: ${designBarColor2}; height: ${designBarHeight}px; line-height: ${designBarHeight}px; font-size: 1px;">&nbsp;</td><td width="20%" bgcolor="${color3}" style="width: 20%; background-color: ${color3}; height: ${designBarHeight}px; line-height: ${designBarHeight}px; font-size: 1px;">&nbsp;</td></tr></table></td></tr>`;
};

const generateBannerHtml = (branding: EmailData['branding'], recipient?: Recipient): string => {
    if (!branding.bannerEnabled || !branding.bannerUrl) return '';
    const height = branding.bannerHeight || 350;
    const { bannerOverlayEnabled, bannerOverlayTitle, bannerOverlayDescription, bannerOverlayTitleFont, bannerOverlayTitleColor, bannerOverlayDescriptionFont, bannerOverlayDescriptionColor, bannerOverlayButtonColor, bannerOverlayButtonTextColor, bannerOverlayButtonText, bannerOverlayRightEnabled, bannerOverlayRightTitle, bannerOverlayRightDescription, bannerOverlayRightTitleFont, bannerOverlayRightTitleColor, bannerOverlayRightDescriptionFont, bannerOverlayRightDescriptionColor, bannerOverlayRightButtonColor, bannerOverlayRightButtonTextColor, bannerOverlayRightButtonText, bannerOverlayRightButtonUrl } = branding;
    const overlayWidth = branding.bannerOverlayWidth || 280;
    const rightOverlayWidth = branding.bannerOverlayRightWidth || 280;
    const leftBtnUrl = replacePersonalizationTags(branding.bannerLink || '#', recipient);

    if (!bannerOverlayEnabled && !bannerOverlayRightEnabled) {
        const imageHtml = `<img src="${branding.bannerUrl}" alt="${branding.bannerAltText}" width="600" style="width: 100%; max-width: 600px; height: ${height}px; object-fit: cover; display: block;" class="responsive-image">`;
        const bannerContent = branding.bannerLink ? `<a href="${leftBtnUrl}" target="_blank" style="text-decoration: none; display: block;">${imageHtml}</a>` : imageHtml;
        return `<tr><td style="padding: 0; line-height: 0; font-size: 0;">${bannerContent}</td></tr>`;
    }

    const createOverlayHtml = (title: string | undefined, desc: string | undefined, width: number, align: 'left' | 'right', titleFont: string, titleColor: string, descFont: string, descColor: string, btnText: string | undefined, btnUrl: string | undefined, btnBg: string, btnTextColor: string) => {
        const borderRadius = align === 'left' ? '0 4px 4px 0' : '4px 0 0 4px';
        const pTitle = replacePersonalizationTags(title || '', recipient);
        const pDesc = replacePersonalizationTags(desc || '', recipient);
        const pBtnText = replacePersonalizationTags(btnText || '', recipient);
        const pBtnUrl = replacePersonalizationTags(btnUrl || '', recipient);
        return `<table border="0" cellpadding="0" cellspacing="0" width="${width}" style="width: ${width}px; max-width: 100%; background-color: rgba(0,0,0,0.75); border-radius: ${borderRadius}; border-collapse: separate; margin-${align === 'left' ? 'right' : 'left'}: auto;"><tr><td align="left" style="padding: 25px; color: #ffffff;">${pTitle ? `<h2 style="margin: 0 0 10px 0; color: ${titleColor}; font-family: ${titleFont}; font-size: 24px; font-weight: bold; line-height: 1.2;">${pTitle}</h2>` : ''}${pDesc ? `<p style="margin: 0; color: ${descColor}; font-family: ${descFont}; font-size: 14px; line-height: 1.5;">${pDesc}</p>` : ''}${pBtnText ? `<table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin-top: 15px;"><tr><td align="left" bgcolor="${btnBg}" style="border-radius: 4px;"><a href="${pBtnUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; color: ${btnTextColor}; text-decoration: none; font-family: ${FONT_FAMILY_SANS}; font-size: 14px; font-weight: bold; border-radius: 4px; background-color: ${btnBg};">${pBtnText}</a></td></tr></table>` : ''}</td></tr></table>`;
    };

    const leftOverlayHtml = bannerOverlayEnabled ? createOverlayHtml(bannerOverlayTitle, bannerOverlayDescription, overlayWidth, 'left', bannerOverlayTitleFont || FONT_FAMILY_SANS, bannerOverlayTitleColor || '#FFFFFF', bannerOverlayDescriptionFont || FONT_FAMILY_SANS, bannerOverlayDescriptionColor || '#EEEEEE', bannerOverlayButtonText, branding.bannerLink || '#', bannerOverlayButtonColor || branding.primaryColor, bannerOverlayButtonTextColor || '#FFFFFF') : '';
    const rightOverlayHtml = bannerOverlayRightEnabled ? createOverlayHtml(bannerOverlayRightTitle, bannerOverlayRightDescription, rightOverlayWidth, 'right', bannerOverlayRightTitleFont || FONT_FAMILY_SANS, bannerOverlayRightTitleColor || '#FFFFFF', bannerOverlayRightDescriptionFont || FONT_FAMILY_SANS, bannerOverlayRightDescriptionColor || '#EEEEEE', bannerOverlayRightButtonText, bannerOverlayRightButtonUrl, bannerOverlayRightButtonColor || branding.primaryColor, bannerOverlayRightButtonTextColor || '#FFFFFF') : '';

    return `<tr><td background="${branding.bannerUrl}" bgcolor="#333333" width="600" height="${height}" valign="middle" style="background: url('${branding.bannerUrl}') center center / cover no-repeat #333333; height: ${height}px;"><!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="width:600px;height:${height}px;"><v:fill type="frame" src="${branding.bannerUrl}" color="#333333" /><v:textbox inset="0,0,0,0"><![endif]--><table border="0" cellpadding="0" cellspacing="0" width="100%" height="100%" style="width: 100%; height: 100%; border-collapse: collapse; max-width: 100%;"><tr><td align="left" valign="middle" width="50%" style="padding: 0; vertical-align: middle;">${leftOverlayHtml}</td><td align="right" valign="middle" width="50%" style="padding: 0; vertical-align: middle;">${rightOverlayHtml}</td></tr></table><!--[if gte mso 9]></v:textbox></v:rect><![endif]--></td></tr>`;
};

const generatePromoStripHtml = (branding: EmailData['branding'], recipient?: Recipient): string => {
    if (!branding.promoStripEnabled) return '';
    const height = branding.promoStripHeight || 100;
    const bgColor = branding.promoStripBackgroundColor || '#f3f4f6';
    const textColor = branding.promoStripTextColor || '#333333';
    const title = replacePersonalizationTags(branding.promoStripTitle || '', recipient);
    const description = replacePersonalizationTags(branding.promoStripDescription || '', recipient);
    const font = branding.promoStripFontFamily || FONT_FAMILY_SANS;
    const align = branding.promoStripAlignment || 'center';
    const btnText = replacePersonalizationTags(branding.promoStripButtonText || '', recipient);
    const btnUrl = replacePersonalizationTags(branding.promoStripButtonUrl || '#', recipient);
    const btnColor = branding.promoStripButtonColor || branding.primaryColor;
    const btnTextColor = branding.promoStripButtonTextColor || '#FFFFFF';
    const buttonHtml = btnText ? `<table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin-top: 10px; display: inline-block;"><tr><td align="center" bgcolor="${btnColor}" style="border-radius: 4px;"><a href="${btnUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; color: ${btnTextColor}; text-decoration: none; font-family: ${font}; font-size: 14px; font-weight: bold; border-radius: 4px; background-color: ${btnColor};">${btnText}</a></td></tr></table>` : '';
    return `<tr><td width="100%" style="padding: 0; background-color: ${bgColor}; border-bottom: 1px solid #E5E7EB;"><table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation" style="height: ${height}px; border-collapse: collapse;"><tr><td align="${align}" valign="middle" style="padding: 15px 20px; font-family: ${font}; color: ${textColor}; text-align: ${align};">${title ? `<h3 style="margin: 0 0 5px 0; font-size: 20px; font-weight: bold; color: ${textColor}; font-family: ${font};">${title}</h3>` : ''}${description ? `<p style="margin: 0; font-size: 14px; line-height: 1.4; color: ${textColor}; font-family: ${font};">${description}</p>` : ''}${buttonHtml}</td></tr></table></td></tr>`;
};

export const useEmailGenerator = () => {
  const generateEmailHtml = useCallback((emailData: EmailData, recipient?: Recipient): string => {
    const { branding, contentBlocks, subject } = emailData;
    const blocksHtml = contentBlocks.map(block => generateBlockHtml(block, branding, recipient)).join('');
    const menuItemsHtml = branding.menuItems.map(item => `<a href="${replacePersonalizationTags(item.url || '#', recipient)}" class="menu-item" target="_blank" style="color: ${branding.menuTextColor}; text-decoration: none; display: inline-block;">${item.text}</a>`).join(`<span class="menu-separator" style="color: ${branding.menuTextColor};">&nbsp;|&nbsp;</span>`);
    const headerHtml = generateHeaderHtml(branding, menuItemsHtml);
    const bannerHtml = generateBannerHtml(branding, recipient);
    const promoStripHtml = generatePromoStripHtml(branding, recipient);
    const socialsHtml = branding.socialMediaLinks && branding.socialMediaLinks.length > 0 ? `<table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 0 auto;"><tr>${branding.socialMediaLinks.map(link => `<td style="padding: 0 5px;"><table border="0" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:separate;line-height:100%;"><tr><td align="center" bgcolor="${link.color}" role="presentation" style="border:none;border-radius:50%;cursor:auto;height:32px;width:32px;background:${link.color};" valign="middle"><a href="${replacePersonalizationTags(link.url, recipient)}" target="_blank" style="display:inline-block;text-decoration:none;"><img src="${SOCIAL_ICON_URLS[link.platform] || ''}" alt="${link.platform}" width="20" height="20" style="display: block; border: 0; width: 20px; height: 20px; font-size: 1px; color: rgba(0,0,0,0);"></a></td></tr></table></td>`).join('')}</tr></table>` : '';
    const designBarHtml = generateDesignBarHtml(branding);
    const pSubject = replacePersonalizationTags(subject || `${branding.companyName} Email`, recipient);

    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${pSubject}</title><style>body { margin: 0; padding: 0; background-color: ${branding.secondaryColor}; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; mso-line-height-rule: exactly; word-break: break-word; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; } img { max-width: 100%; } @media screen and (max-width: 600px) { * { box-sizing: border-box; } .responsive-table { width: 100% !important; max-width: 100% !important; } .responsive-image { width: 100% !important; height: auto !important; } .design-bar-table { width: 100% !important; min-width: 100% !important; table-layout: fixed !important; } .shadow-td { padding: 0 !important; background-color: transparent !important; } .header-container-td { padding: 20px 15px !important; } .header-column { width: 100% !important; max-width: 100% !important; display: block !important; text-align: center !important; height: auto !important; padding-left: 0 !important; padding-right: 0 !important; } .header-logo-container { padding-bottom: 15px !important; padding-top: 0px !important; } .header-menu-container { padding-bottom: 5px !important; } .header-logo-wrapper { width: 100% !important; text-align: center !important; margin: 0 auto !important; } .header-logo { margin: 0 auto !important; display: block !important; max-width: 100% !important; height: auto !important; } .header-logo-text { text-align: center !important; display: block !important; margin: 0 auto !important; } .header-menu-wrapper { width: 100% !important; text-align: center !important; margin: 0 auto !important; } .menu-separator { display: none !important; } .menu-item { display: inline-block !important; padding: 5px 10px !important; border: 1px solid #eeeeee; margin: 3px; border-radius: 4px; } .footer-column { width: 100% !important; display: block !important; text-align: center !important; padding-right: 0 !important; padding-bottom: 20px !important; } }</style></head><body style="margin: 0; padding: 0; background-color: ${branding.secondaryColor}; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;"><table border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="padding: 20px 0;"><table align="center" border="0" cellpadding="0" cellspacing="0" width="600" class="responsive-table" style="width:600px; max-width:600px;"><tr><td class="shadow-td" style="padding: 0px 4px 4px 0px; background-color: #cccccc;"><table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; background-color: ${branding.backgroundColor}; border-left: 1px solid #E5E7EB; border-top: 1px solid #E5E7EB;">${designBarHtml}${headerHtml}${bannerHtml}${promoStripHtml}${blocksHtml}<tr><td align="center" style="padding: 20px 25px; font-family: ${FONT_FAMILY_SANS}; font-size: 12px; color: ${branding.footerTextColor || '#888888'}; background-color: ${branding.footerBackgroundColor};"><div style="margin-bottom: ${socialsHtml ? '15px' : '0'};">${replacePersonalizationTags(branding.footerText, recipient).replace(/\n/g, '<br />')}</div>${socialsHtml}</td></tr>${designBarHtml}</table></td></tr></table></td></tr></table></body></html>`;
  }, []);

  return { generateEmailHtml };
};
